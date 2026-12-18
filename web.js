import http from 'node:http';
import fs from 'node:fs';
import { openStore } from './store.js';
import { explain } from './src/model.js';
const page = Buffer.from(
  fs
    .readFileSync(new URL('./Motif.html', import.meta.url), 'utf8')
    .replace('data-mode="standalone"', 'data-mode="workspace"')
    .replace("connect-src 'none';", "connect-src 'self';"),
);
const store = openStore();
export const server = http.createServer(async (req, res) => {
  const address = '127.0.0.1:' + server.address().port;
  const reply = (status, data, type = 'application/json') => {
    res.writeHead(status, {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy':
        "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src blob: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    });
    res.end(Buffer.isBuffer(data) ? data : JSON.stringify(data));
  };
  if (req.headers.host !== address || (req.headers.origin && req.headers.origin !== 'http://' + address))
    return reply(403, { error: 'Use the local workspace URL' });
  if (req.method === 'GET' && req.url === '/') return reply(200, page, 'text/html; charset=utf-8');
  if (req.url !== '/state' || req.headers['x-motif'] !== '1')
    return reply(404, { error: 'Unknown route' });
  const known = new Set(String(req.headers['x-local-images'] || '').split(','));
  try {
    if (req.method === 'GET') {
      const state = store.editor();
      if (
        String(state.revision) === req.headers['x-revision'] &&
        (state.suggestion?.id ?? '-') === req.headers['x-suggestion']
      )
        return reply(204, null);
      return reply(200, { ...state, images: store.images(state.figure, known) });
    }
    if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json')
      return reply(400, { error: 'Expected JSON' });
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 40000000) return reply(413, { error: 'Document too large' });
    }
    const request = JSON.parse(body);
    if (request.action === 'select') {
      store.select(request.target, request.baseRevision);
      return reply(204, null);
    }
    const next = store.commit(request, 'Editor');
    reply(200, { ...next, images: store.images(next.figure, known) });
  } catch (e) {
    reply(409, { error: explain(e) });
  }
});
server.on('error', (error) => {
  console.error(
    error.code === 'EADDRINUSE'
      ? 'Port in use. Check the running workspace or set PORT to another number.'
      : error.message,
  );
  process.exitCode = 1;
});
server.listen(Number(process.env.PORT ?? 43127), '127.0.0.1', () => {
  console.log('Motif running at http://127.0.0.1:' + server.address().port);
});
