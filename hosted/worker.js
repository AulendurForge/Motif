import { account, begin, finish, logout } from './auth.js';
import { list, project } from './projects.js';
import { Problem, readBody, reply } from './http.js';
import { events, maxBytes } from './shared.js';

const routes = ['begin', 'finish', 'logout', 'me', 'open', 'save', 'remove', 'count'];

async function usage(req, db) {
  const { headers } = req;
  if (headers.get('dnt') === '1' || headers.get('sec-gpc') === '1' || headers.has('cookie'))
    return reply(null, 204);
  const data = await readBody(req, 64);
  if (!events.includes(data.event) || Object.keys(data).length !== 1)
    throw new Problem(400, 'Invalid event.');
  await db.batch([
    db.prepare(`INSERT INTO usage(day,event) VALUES(date('now'),?)
      ON CONFLICT(day,event) DO UPDATE SET total=total+1`).bind(data.event),
    db.prepare("DELETE FROM usage WHERE day < date('now','-89 days')"),
  ]);
  return reply(null, 204);
}

async function route(req, env) {
  const { pathname, origin, search } = new URL(req.url);
  const action = pathname.slice(5);
  if (req.method !== 'POST' || !pathname.startsWith('/api/') || !routes.includes(action) || search)
    throw new Problem(404, 'Unknown request.');
  if (origin !== env.APP_ORIGIN || req.headers.get('origin') !== origin ||
      (req.headers.has('sec-fetch-site') && req.headers.get('sec-fetch-site') !== 'same-origin'))
    throw new Problem(403, 'Open this page directly on Motif.');
  const auth = action === 'begin' || action === 'finish';
  const limit = action === 'count' ? env.COUNT_LIMIT : auth ? env.AUTH_LIMIT : env.STORAGE_LIMIT;
  if (!(await limit.limit({ key: req.headers.get('cf-connecting-ip') || 'local' })).success)
    throw new Problem(429, 'Too many attempts. Try again in a minute.');
  const db = env.DB;
  if (action === 'count') return usage(req, db);
  const data = await readBody(req, action === 'save' ? maxBytes + 1024 : auth ? 24576 : 512);
  if (action === 'begin') return begin(req, db, origin, data);
  if (action === 'finish') return finish(req, db, origin, data);
  if (action === 'logout') return logout(req, db);
  if (action === 'me') return list(db, await account(req, db, false));
  return project(action, db, await account(req, db), data);
}

export default {
  async fetch(req, env) {
    const { origin, pathname, search } = new URL(req.url);
    if (origin === env.LEGACY_ORIGIN && origin !== env.APP_ORIGIN) {
      // Do not replay account actions or figure uploads across origins.
      if (!['GET', 'HEAD'].includes(req.method) || pathname === '/api' || pathname.startsWith('/api/'))
        return reply({ error: 'Motif moved. Save a local copy before opening ' + env.APP_ORIGIN + '.' }, 403);
      // IndexedDB drafts are scoped to both the old origin and /editor/.
      if (pathname === '/editor/' && search === '?recover=local') return env.ASSETS.fetch(req);
      return new Response(null, { status: 302, headers: {
        Location: env.APP_ORIGIN + pathname + search,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      } });
    }
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try { return await route(req, env); }
    catch (e) {
      // Never return or log credentials, user data or D1 diagnostics.
      return e instanceof Problem ? reply({ error: e.message }, e.status) :
        reply({ error: 'Motif accounts are temporarily unavailable. Keep a local copy and try again.' }, 503);
    }
  },
};
