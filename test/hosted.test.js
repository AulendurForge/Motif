import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { hostedFiles } from '../hosted/build.js';
import { downloads, query, renderReport } from '../hosted/report.js';
import { maxBytes, maxProjects, validDomain } from '../hosted/shared.js';
import worker from '../hosted/worker.js';
import { webStart } from '../src/web-start.js';

const origin = 'https://motif.test';
const good = { limit: async () => ({ success: true }) };
const hash = (value) => createHash('sha256').update(value).digest('hex');
const session = (n) => '__Host-motif=' + String(n).repeat(64);
const figure = webStart('#cell/ijms');
const schema = readFileSync('hosted/migrations/0001_accounts.sql', 'utf8');

function sandbox(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(schema);
  // Exercise the exact D1 statements against an isolated in-memory SQLite DB.
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async first() { return stmt.get(...values) ?? null; },
        async all() { return { results: stmt.all(...values) }; },
        async run() { return { meta: stmt.run(...values) }; },
      };
    },
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const results = [];
        for (const s of statements) results.push(await s.run());
        db.exec('COMMIT');
        return results;
      } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  };
  const env = { DB, APP_ORIGIN: origin, AUTH_LIMIT: good, STORAGE_LIMIT: good, COUNT_LIMIT: good };
  const post = async (action, data = {}, user = 0, extra = {}) => {
    const req = new Request(origin + '/api/' + action, {
      method: 'POST', body: JSON.stringify(data),
      headers: { origin, 'content-type': 'application/json', ...(user && { cookie: session(user) }), ...extra },
    });
    const response = await worker.fetch(req, env);
    assert.match(response.headers.get('cache-control'), /no-store/);
    return { status: response.status, data: response.status === 204 ? null : await response.json(), headers: response.headers };
  };
  for (const n of [1, 2]) {
    db.prepare("INSERT INTO users VALUES(?, 'example.edu', unixepoch())").run('user' + n);
    db.prepare('INSERT INTO sessions VALUES(?,?,unixepoch()+3600)').run(hash(String(n).repeat(64)), 'user' + n);
  }
  return { db, env, post };
}

test('Only the account build enables same-origin API access, passkeys and counts', async () => {
  const files = await hostedFiles();
  assert.equal(files.size, 21);
  const { vars } = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'));
  assert.ok(files.get('index.html').includes('rel="canonical" href="' + vars.APP_ORIGIN + '/"'));
  assert.ok(files.get('index.html').includes('property="og:url" content="' + vars.APP_ORIGIN + '/"'));
  assert.ok(files.get('index.html').includes('content="' + vars.APP_ORIGIN + '/motif-share.png"'));
  assert.ok(renderReport([]).includes(vars.APP_ORIGIN + '/?via=bmb'));
  if (vars.LEGACY_ORIGIN)
    assert.ok(files.get('privacy/index.html').includes(vars.LEGACY_ORIGIN + '/editor/?recover=local'));
  assert.match(files.get('index.html'), /property="og:image" content="https:.*motif-share.png"/);
  const preview = files.get('motif-share.png');
  assert.deepEqual([preview.readUInt32BE(16), preview.readUInt32BE(20)], [1200, 630]);
  for (const name of files.keys()) assert.doesNotMatch(name, /(?:report|worker|migration|sqlite|usage|\.sql)/);
  const editor = files.get('editor/index.html');
  assert.match(editor, /connect-src 'self'/);
  const digest = createHash('sha256').update(editor.match(/<script>([\s\S]*?)<\/script>/)[1]).digest('base64');
  assert.ok(files.get('_headers').includes(digest));
  assert.ok(editor.includes('Save online') && editor.includes('/api/count'));
  assert.doesNotMatch(readFileSync('Motif.html', 'utf8'), /My figures|Save online|\/api\/count|motif-disable-counts/);
  assert.match(files.get('index.html'), /account\/#login/);
  assert.match(files.get('privacy/index.html'), /id="usage-toggle"/);
  assert.doesNotMatch(files.get('privacy/index.html'), /no analytics|no sign-in or cloud/);
  for (const html of ['index.html', 'editor/index.html', 'account/index.html', 'privacy/index.html']) {
    assert.doesNotMatch(files.get(html), /<script[^>]*src="https?:|<iframe|api\.trello\.com|TURNSTILE_SECRET/i);
  }
});

test('Origin, content type, request size, session expiry, signout and rate limits are enforced', async (t) => {
  const { db, post, env } = sandbox(t);
  assert.equal((await post('me', {}, 1)).data.user.school, 'example.edu');
  assert.equal((await post('me', {}, 1, { origin: 'https://other.test' })).status, 403);
  assert.equal((await post('me', {}, 1, { 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await post('me', {}, 1, { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await post('me', { text: 'a'.repeat(513) }, 1)).status, 413);
  assert.equal((await post('save', { project: figure })).status, 401);
  assert.equal((await post('logout', {}, 1)).status, 200);
  assert.equal((await post('me', {}, 1)).data.user, null);
  db.exec('UPDATE sessions SET expires=0');
  assert.equal((await post('save', {}, 2)).status, 401);
  env.AUTH_LIMIT = { limit: async () => ({ success: false }) };
  assert.equal((await post('begin', { kind: 'register', school: 'unmc.edu' })).status, 429);
});

test('Passkey challenges are time-bounded, single use, cookie bound and have no email', async (t) => {
  const { db, post } = sandbox(t);
  for (const school of ['unmc.edu', 'medicine.ac.uk', 'example.edu.au']) assert.ok(validDomain(school));
  for (const school of ['x@example.edu', 'x.test/a', 'test', '.edu', 'a..edu', 'x.edu.', 3])
    assert.equal((await post('begin', { kind: 'register', school })).status, 400);
  const start = await post('begin', { kind: 'register', school: 'unmc.edu' });
  assert.equal(start.status, 200);
  const header = start.headers.get('set-cookie');
  assert.match(header, /__Host-motif-flow=.*Secure; HttpOnly; Path=\/; SameSite=Strict; Max-Age=300/);
  assert.equal(start.data.authenticatorSelection.residentKey, 'required');
  assert.equal(start.data.authenticatorSelection.userVerification, 'required');
  assert.equal(start.data.rp.id, 'motif.test');
  const cookie = header.split(';')[0];
  assert.equal((await post('finish', { kind: 'register' })).status, 401);
  assert.equal(db.prepare('SELECT count(*) AS n FROM challenges').get().n, 1);
  assert.equal((await post('finish', { kind: 'register', response: { id: 'unavailable' } }, 0, { cookie })).status, 401);
  assert.equal(db.prepare('SELECT count(*) AS n FROM challenges').get().n, 0);
  assert.equal((await post('finish', { kind: 'register' }, 0, { cookie })).status, 401);
  assert.equal((await post('begin', { kind: 'close' })).status, 401);
  assert.equal((await post('begin', { kind: 'login' }, 2)).status, 409);
});

test('Owners control reads, writes and deletes, with revision and capacity checks', async (t) => {
  const { post, db } = sandbox(t);
  const body = { owner: 'user1', project: figure };
  const saved = await post('save', body, 1);
  assert.equal(saved.status, 200);
  const { id, revision } = saved.data;
  assert.equal(revision, 1);
  assert.equal((await post('open', { id: [id] }, 1)).status, 404);
  assert.equal((await post('save', { ...body, id: [id], revision }, 1)).status, 409);
  assert.equal((await post('open', { id }, 2)).status, 404);
  assert.equal((await post('open', { id }, 1)).data.project.title, figure.title);
  assert.equal((await post('me', {}, 2)).data.projects.length, 0);
  assert.equal((await post('save', { ...body, id, revision }, 2)).status, 409);
  assert.equal((await post('remove', { id, revision, owner: 'user2' }, 2)).status, 409);
  assert.equal((await post('save', { ...body, id, revision }, 1)).data.revision, 2);
  assert.equal((await post('save', { ...body, id, revision }, 1)).status, 409);
  assert.equal((await post('remove', { id, revision, owner: 'user1' }, 1)).status, 409);
  const oversized = { ...figure, images: { example: 'x'.repeat(maxBytes) } };
  assert.equal((await post('save', { ...body, project: oversized }, 1)).status, 413);
  for (let n = 1; n < maxProjects; n++) assert.equal((await post('save', body, 1)).status, 200);
  assert.equal((await post('save', body, 1)).status, 409);
  assert.equal((await post('remove', { id, revision: 2, owner: 'user1' }, 1)).status, 200);
  assert.equal((await post('open', { id }, 1)).status, 404);
  assert.equal((await post('save', body, 1)).status, 200);
  db.exec("DELETE FROM users WHERE id='user1'");
  assert.equal(db.prepare('SELECT count(*) AS n FROM projects').get().n, 0);
  assert.equal((await post('me', {}, 1)).data.user, null);
  assert.equal((await post('me', {}, 2)).data.user.id, 'user2');
});

test('Counting accepts only a fixed event and keeps no connection to accounts or project contents', async (t) => {
  const { db, post } = sandbox(t);
  db.exec("INSERT INTO usage VALUES(date('now','-90 days'),'visit',99)");
  for (const [name, status] of [['me', 200], ['open', 404], ['save', 409], ['remove', 409]])
    assert.equal((await post(name, {}, 1)).status, status);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM usage').get().n, 1);
  for (const data of [{ event: 'unapproved' }, { event: 'visit', title: 'private' }, { event: 'visitor@example.edu' }])
    assert.equal((await post('count', data)).status, 400);
  for (const extra of [{ dnt: '1' }, { 'sec-gpc': '1' }, { cookie: session(1) }])
    assert.equal((await post('count', { event: 'visit' }, 0, extra)).status, 204);
  for (const event of ['visit', 'visit', 'bmb']) assert.equal((await post('count', { event })).status, 204);
  const records = db.prepare('SELECT * FROM usage ORDER BY event').all();
  assert.deepEqual(records.map((r) => [r.event, r.total]), [['bmb', 1], ['visit', 2]]);
  assert.deepEqual(Object.keys(records[0]), ['day', 'event', 'total']);
  await post('save', { owner: 'user1', project: { ...figure, title: 'Confidential title' } }, 1);
  const aggregates = db.prepare(query).all();
  const report = renderReport(aggregates, downloads([{ tag_name: '<tag>', assets: [{ id: 1, name: 'Motif.html', download_count: 17 }] }]));
  assert.match(report, /example\.edu/);
  assert.match(report, /&lt;tag&gt;/);
  assert.match(report, /Total<\/th><td>17<\/td>/);
  assert.match(report, /1 account has saved projects/);
  assert.doesNotMatch(report, /Confidential title|user1|<script>|<tag>/);
});

test('New releases retain past download totals and show changes since the first private report', () => {
  const file = (id, download_count, name = 'Motif.html') => ({ id, name, download_count });
  const versions = downloads([
    { tag_name: 'draft', draft: true, assets: [file(7, 91)] },
    { tag_name: 'preview', prerelease: true, assets: [file(6, 200)] },
    { tag_name: 'new', assets: [file(5, 3), file(4, 5, 'Motif.zip')] },
    { tag_name: 'prior', assets: [file(3, 8), file(2, 9, 'Motif.zip'), file(1, 77, 'mapk.pdf')] },
  ]);
  assert.deepEqual(versions.map((v) => v.tag), ['new', 'prior']);
  const report = renderReport([], versions, new Date(), { at: 'launch', counts: { 3: 7, 2: 7 } });
  assert.match(report, /Total<\/th><td>11<\/td><td>14<\/td>/);
  assert.match(report, /Since first report<\/th><td>4<\/td><td>7<\/td>/);
  assert.match(renderReport([]), /Download totals unavailable/);
});
