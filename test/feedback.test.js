import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browserFamily, categories, validSetup, validateReport } from '../feedback/model.js';
import { respond } from '../feedback/worker.js';
import { feedbackFiles } from '../feedback/build.js';
import { feedbackURL, feedbackContext, editions } from '../src/feedback-link.js';

const host = 'feedback.example.org';
const origin = 'https://' + host;
const url = origin + '/api/feedback';
const config = {
  board: '1'.repeat(24), list: '2'.repeat(24), key: 'fixture-key', token: 'fixture-token',
  labels: Object.fromEntries(Object.keys(categories).map((name, i) => [name, String(i + 3).repeat(24)])),
};
const env = {
  MOTIF_TRELLO: JSON.stringify(config), TURNSTILE_SECRET_KEY: 'secret-check',
  TURNSTILE_SITE_KEY: 'public-check', INTAKE_LIMIT: { limit: async () => ({ success: true }) },
};
const body = {
  category: 'bug', message: 'The legend overlaps the bottom label.', website: '', reference: 'MF-89ABCDEF01234567',
  verification: 'fixture-challenge',
};
const request = (data = body, headers = {}) => new Request(url, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, ...headers },
  body: typeof data === 'string' ? data : JSON.stringify(data),
});

function mock({ proof = {}, board = {}, create = {}, failure, redirect, existing = [] } = {}) {
  const calls = [], cards = [];
  async function send(target, init) {
    const { origin: dest, pathname } = new URL(target);
    const index = calls.push({ dest, pathname, init });
    if (redirect === index) return Response.redirect('https://elsewhere.example/', 307);
    if (failure === index) return new Response('private server diagnostics', { status: 502 });
    if (index === 1) return Response.json({ success: true, action: 'feedback', hostname: host, ...proof });
    if (index === 2) return Response.json({
      id: config.board, closed: false, prefs: { permissionLevel: 'private' },
      lists: [{ id: config.list, idBoard: config.board, closed: false }],
      labels: Object.values(config.labels).map((id) => ({ id })), ...board,
    });
    if (index === 3) return Response.json(existing);
    if (index === 4) {
      const card = JSON.parse(init.body);
      cards.push(card);
      return Response.json({ id: '9'.repeat(24), idList: card.idList, idBoard: config.board, ...create });
    }
    throw Error('Unexpected network request');
  }
  return { calls, cards, send };
}

test('Form build contains no secrets or editor data and isolates third-party scripts', async () => {
  const files = await feedbackFiles();
  assert.deepEqual([...files.keys()].sort(), ['_headers', 'form.css', 'form.js', 'index.html', 'mark.svg']);
  const client = Buffer.from(files.get('form.js')).toString();
  assert.doesNotMatch(client, /MOTIF_TRELLO|oauth_token|api\.trello\.com|TURNSTILE_SECRET|localStorage|indexedDB|document\.cookie|document\.referrer/);
  const html = files.get('index.html');
  assert.doesNotMatch(html, /type="file"|action="http|\{\{/);
  for (const name of Object.keys(categories)) assert.ok(html.includes('value="' + name + '"'));
  assert.match(files.get('_headers'), /form-action 'none'/);
  assert.match(files.get('_headers'), /frame-ancestors 'none'/);
  const response = await respond(new Request(origin + '/api/config'), env);
  assert.deepEqual(await response.json(), { sitekey: env.TURNSTILE_SITE_KEY });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal((await respond(new Request(origin + '/api/config'), {})).status, 503);
});

test('Context is limited to the edition, release and coarse browser version', () => {
  for (const edition of Object.keys(editions)) {
    const link = new URL(feedbackURL(edition, '0.5.0'));
    assert.equal(link.search, '');
    assert.deepEqual(feedbackContext(link.hash), { edition, version: '0.5.0' });
  }
  assert.equal(feedbackContext('#web/0.5.0/private'), null);
  assert.equal(browserFamily('Mozilla (private) Chrome/132.2.4 Safari/123 Edg/131.0.2'), 'Edge 131');
  assert.equal(browserFamily('Version/18.1 Safari/605'), 'Safari 18');
  assert.equal(browserFamily('Unrecognized (phone)'), 'Other browser');
  assert.ok(validSetup({ browser: 'Other browser' }));
  assert.ok(!validSetup({ browser: 'Chrome 121', location: 'Private' }));
});

test('Submission accepts only explicit fields, bounded input and known categories', async () => {
  for (const change of [
    { message: 'short' }, { message: '          ' }, { message: 'a'.repeat(3001) },
    { message: 'hidden\u0000data' }, { website: 'filled' }, { website: undefined },
    { category: '__proto__' }, { category: 'constructor' }, { verification: '' },
    { email: 'wrong' }, { email: 'test@example.org\nother' }, { idList: config.list },
    { reference: 'random' }, { setup: null }, { setup: { browser: 'Full UA goes here' } },
    { setup: { edition: 'web', version: 'unknown', browser: 'Firefox 98' } },
  ]) {
    assert.equal(validateReport({ ...body, ...change }), null);
  }
  assert.ok(validateReport({ ...body, message: 'A Greek label α fits correctly.' }));
  const io = mock();
  for (const [req, status] of [
    [request(null), 400], [request('{malformed'), 400], [request({ ...body, website: 'robot' }), 400],
    [request('x'.repeat(16500)), 413], [request(body, { 'Content-Length': '50000' }), 413],
    [request(body, { Origin: 'https://elsewhere.example' }), 403],
    [request(body, { 'Sec-Fetch-Site': 'cross-site' }), 403],
    [request(body, { 'Content-Type': 'text/plain' }), 415],
    [new Request(url), 405], [new Request(origin + '/api/other'), 404],
  ]) {
    const response = await respond(req, env, io.send);
    assert.equal(response.status, status);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  }
  const limited = { ...env, INTAKE_LIMIT: { limit: async () => ({ success: false }) } };
  assert.equal((await respond(request(), limited, io.send)).status, 429);
  assert.equal((await respond(request(), { ...env, MOTIF_TRELLO: '{}' }, io.send)).status, 503);
  assert.equal(io.calls.length, 0);
});

test('No private card can be written for failed verification, wrong hostname or wrong action', async () => {
  for (const proof of [{ success: false }, { hostname: 'wrong.test' }, { action: 'unrelated' }]) {
    const io = mock({ proof });
    const res = await respond(request(), env, io.send);
    assert.equal(res.status, 403);
    assert.equal(io.calls.length, 1);
  }
});

test('Unavailable or non-private board, moved list and removed label stop delivery before writing', async () => {
  for (const board of [
    { closed: true }, { id: 'wrong' }, { prefs: { permissionLevel: 'public' } },
    { prefs: { permissionLevel: 'org' } }, { lists: [] }, { labels: [] },
    { lists: [{ id: config.list, idBoard: 'other', closed: false }] },
  ]) {
    const io = mock({ board });
    assert.equal((await respond(request(), env, io.send)).status, 503);
    assert.equal(io.calls.length, 2);
    assert.equal(io.cards.length, 0);
  }
});

test('One private card uses the selected category, with no token, IP, or receipt URL passed through', async () => {
  for (const category of Object.keys(categories)) {
    const io = mock();
    const req = request({ ...body, category }, { 'CF-Connecting-IP': '192.0.2.1' });
    const result = await respond(req, env, io.send);
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), { reference: body.reference });
    assert.deepEqual(io.calls.map(({ dest, pathname, init }) => [dest, pathname, init.method]), [
      ['https://challenges.cloudflare.com', '/turnstile/v0/siteverify', 'POST'],
      ['https://api.trello.com', '/1/boards/' + config.board, 'GET'],
      ['https://api.trello.com', '/1/lists/' + config.list + '/cards', 'GET'],
      ['https://api.trello.com', '/1/cards', 'POST'],
    ]);
    assert.deepEqual([...io.calls[0].init.body.keys()], ['secret', 'response']);
    assert.ok(io.calls.slice(1).every((call) => call.init.headers.Authorization.includes(config.token)));
    assert.ok(io.calls.every((call) => call.init.redirect === 'manual'));
    assert.equal(io.cards.length, 1);
    const [card] = io.cards;
    assert.deepEqual(card.idLabels, [config.labels[category]]);
    assert.equal(card.idList, config.list);
    assert.ok(card.desc.includes(body.message));
    assert.ok(card.name.endsWith(body.reference));
    assert.doesNotMatch(JSON.stringify(card), /192\.0\.2\.1|fixture-|setup|reply address/i);
  }
});

test('Credentials stay at the configured endpoints if either service redirects', async () => {
  for (const redirect of [1, 2, 3, 4]) {
    const io = mock({ redirect });
    const result = await respond(request(), env, io.send);
    assert.equal(result.status, 503);
    assert.equal(io.calls.length, redirect);
    assert.ok(io.calls.every((call) => call.init.redirect === 'manual'));
  }
});

test('A report can include opt-in setup details and a reply address without mentions in the card', async () => {
  const io = mock();
  const data = {
    ...body, message: '@board please fix this label\n```\n@all', email: 'test+motif@example.org',
    setup: { edition: 'web', version: '0.5.0', browser: 'Safari 18' },
  };
  assert.equal((await respond(request(data), env, io.send)).status, 200);
  const [card] = io.cards;
  assert.ok(card.desc.includes(data.email));
  assert.ok(card.desc.includes('Web editor · Motif 0.5.0 · Safari 18'));
  assert.doesNotMatch(card.name, /@|example.org/);
  assert.doesNotMatch(card.desc, /@board|@all/);
});

test('Retries find existing receipts and outage responses never echo downstream details', async () => {
  const duplicate = mock({ existing: [{ name: '[Bug report] Example · ' + body.reference }] });
  const response = await respond(request(), env, duplicate.send);
  assert.deepEqual(await response.json(), { reference: body.reference });
  assert.equal(duplicate.cards.length, 0);
  for (const options of [{ failure: 1 }, { failure: 2 }, { failure: 3 }, { failure: 4 }, { create: { idList: 'other' } }]) {
    const io = mock(options);
    const error = await respond(request(), env, io.send);
    assert.equal(error.status, 503);
    assert.deepEqual(await error.json(), { error: 'unavailable' });
    assert.ok(io.calls.length <= 4);
  }
});
