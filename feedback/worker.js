import { categories, setupLabel, validateReport } from './model.js';

const maxBytes = 16 * 1024;
const idPattern = /^[a-f0-9]{24}$/;
const reply = (status, result, headers = {}) => Response.json(result, {
  status, headers: {
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'no-referrer', ...headers,
  },
});
const unavailable = () => reply(503, { error: 'unavailable' });

function configuration(env) {
  const config = JSON.parse(env.MOTIF_TRELLO);
  if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY || !env.INTAKE_LIMIT ||
      ![config.board, config.list, ...Object.keys(categories).map((id) => config.labels[id])]
        .every((id) => typeof id === 'string' && idPattern.test(id)) ||
      ![config.key, config.token].every((v) => typeof v === 'string' && /^[\w./+=-]+$/.test(v)))
    throw Error('Incomplete feedback configuration');
  return config;
}

async function readReport(request) {
  if (!request.body || Number(request.headers.get('content-length')) > maxBytes) return;
  const reader = request.body.getReader();
  let length = 0;
  const parts = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > maxBytes) {
      await reader.cancel();
      return;
    }
    parts.push(value);
  }
  try {
    return validateReport(JSON.parse(await new Blob(parts).text()));
  } catch {
    return null;
  }
}

async function verify(token, hostname, env, send) {
  const res = await send('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    // Workers with this compatibility date support manual redirects. Treat
    // every 3xx as an error before any credential can be sent to a new URL.
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(7000),
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
  });
  if (!res.ok) throw Error('Verification unavailable');
  const result = await res.json();
  return result.success === true && result.hostname === hostname && result.action === 'feedback';
}

// Quotations keep submitted content separate from staff notes. Avoid mentions
// and formatting in the card title. Never send diagnostic headers or anti-spam tokens.
export function cardFields(report, config) {
  const { category, reference, message, email, setup } = report;
  const title = categories[category].title;
  const headline = message.split(/[\r\n]/)[0].replace(/\S*@\S*/g, '').replace(/https?:\/\/\S+/gi, '')
    .replace(/[^\p{Letter}\p{Number} ,.'!?()+-]/gu, ' ').replace(/\s+/g, ' ').trim();
  const summary = [...headline].slice(0, 72).join('');
  const quote = message.replace(/\r\n?/g, '\n').replace(/@/g, '@\u200b').replace(/`/g, 'ˋ');
  const desc = [
    '**' + title + '** · ' + reference,
    '```\n' + quote + '\n```',
    setup && '**Reported setup**  \n' + setupLabel(setup),
    email && '**Optional reply address**  \n`' + email.replace(/`/g, '\\`') + '`',
  ].filter(Boolean).join('\n\n');
  return {
    idList: config.list, idLabels: [config.labels[category]], pos: 'top',
    name: '[' + title + '] ' + (summary ? summary + ' · ' : '') + reference, desc,
  };
}

async function deliver(report, cfg, send) {
  const request = async (path, body) => {
    const response = await send('https://api.trello.com/1/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `OAuth oauth_consumer_key="${cfg.key}", oauth_token="${cfg.token}"`,
        Accept: 'application/json', 'Content-Type': 'application/json',
      },
      redirect: 'manual', signal: AbortSignal.timeout(6000),
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw Error('Delivery unavailable');
    return response.json();
  };
  // Check the board and the actual list on every submission. Fail closed if
  // visibility changes or a maintainer moves or archives the inbox or label.
  const board = await request('boards/' + cfg.board +
    '?fields=prefs,closed&lists=open&list_fields=closed,idBoard&labels=all&label_fields=name');
  if (board.id !== cfg.board || board.closed !== false || board.prefs?.permissionLevel !== 'private' ||
      !board.lists?.some((l) => l.id === cfg.list && l.idBoard === cfg.board && l.closed === false) ||
      !board.labels?.some((l) => l.id === cfg.labels[report.category])) throw Error('Invalid destination');

  // A user retry after a dropped response can find its earlier receipt.
  // Never automatically retry a POST whose result is unknown.
  const cards = await request('lists/' + cfg.list + '/cards?fields=name');
  if (cards.some((card) => card.name.endsWith(' ' + report.reference))) return;
  const created = await request('cards', cardFields(report, cfg));
  if (!idPattern.test(created.id) || created.idList !== cfg.list || created.idBoard !== cfg.board)
    throw Error('Delivery not confirmed');
}

export async function respond(request, env, send = fetch) {
  const url = new URL(request.url);
  if (url.search || !['/api/config', '/api/feedback'].includes(url.pathname))
    return reply(404, { error: 'not-found' });
  const setup = url.pathname === '/api/config';
  const method = setup ? 'GET' : 'POST';
  if (request.method !== method) return reply(405, { error: 'method' }, { Allow: method });
  if (!setup) {
    const site = request.headers.get('Sec-Fetch-Site');
    if (request.headers.get('Origin') !== url.origin || (site && site !== 'same-origin'))
      return reply(403, { error: 'origin' });
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return reply(415, { error: 'format' });
  }
  try {
    const config = configuration(env);
    if (setup) return reply(200, { sitekey: env.TURNSTILE_SITE_KEY });
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    if (!(await env.INTAKE_LIMIT.limit({ key: ip })).success)
      return reply(429, { error: 'slow-down' }, { 'Retry-After': '60' });
    const report = await readReport(request);
    if (report === undefined) return reply(413, { error: 'size' });
    if (!report) return reply(400, { error: 'invalid' });
    if (!(await verify(report.verification, url.hostname, env, send)))
      return reply(403, { error: 'verification' });
    await deliver(report, config, send);
    return reply(200, { reference: report.reference });
  } catch {
    // No submitted text, response body, account details or credentials in logs.
    return unavailable();
  }
}

export default { fetch(request, env) { return respond(request, env); } };
