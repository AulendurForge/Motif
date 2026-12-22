import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import gateway from '../hosted/domain/public/_worker.js';
import worker from '../hosted/worker.js';

const APP_ORIGIN = 'https://motif.example';
const LEGACY_ORIGIN = 'https://previous.example';
const origins = { APP_ORIGIN, LEGACY_ORIGIN };
const alias = 'https://preview.pages.dev';

test('The Pages project forwards the canonical hostname to the existing app', () => {
  const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'));
  const pages = JSON.parse(readFileSync('hosted/domain/wrangler.jsonc', 'utf8'));
  assert.equal(pages.vars.APP_ORIGIN, config.vars.APP_ORIGIN);
  assert.equal(new URL(config.vars.APP_ORIGIN).origin, config.vars.APP_ORIGIN);
  assert.deepEqual(pages.services, [{ binding: 'MOTIF', service: config.name }]);
  if (config.vars.LEGACY_ORIGIN) {
    assert.notEqual(config.vars.LEGACY_ORIGIN, config.vars.APP_ORIGIN);
    assert.equal(config.assets.run_worker_first, true);
  }
});

test('A same-origin request and its response cross the binding without rewriting', async () => {
  const request = new Request(APP_ORIGIN + '/api/me', {
    method: 'POST', headers: { origin: APP_ORIGIN, cookie: '__Host-motif=test' }, body: '{}',
  });
  const response = new Response('{}', { headers: { 'set-cookie': 'test=1; Secure; HttpOnly' } });
  const env = { APP_ORIGIN, MOTIF: { fetch(req) { assert.equal(req, request); return response; } } };
  assert.equal(await gateway.fetch(request, env), response);
});

test('Old links and preview aliases keep paths and search parameters on the intended host', async () => {
  for (const [service, host] of [[worker, LEGACY_ORIGIN], [gateway, alias]]) {
    for (const method of ['GET', 'HEAD']) {
      for (const path of ['/?via=unmc&format=poster', '/editor/', '/account/', '//other.example/?key=a%2Fb']) {
        const response = await service.fetch(new Request(host + path, { method }), origins);
        assert.equal(response.status, 302);
        assert.equal(response.headers.get('location'), APP_ORIGIN + path);
        assert.equal(response.headers.get('cache-control'), 'no-store');
        assert.equal(response.headers.has('set-cookie'), false);
      }
    }
  }
});

test('The old site and Pages previews never forward API calls or POST bodies', async () => {
  for (const [service, host, status] of [[worker, LEGACY_ORIGIN, 403], [gateway, alias, 404]]) {
    for (const [path, method] of [['/api/me', 'GET'], ['/api/save', 'POST'], ['/editor/', 'POST']]) {
      const request = new Request(host + path, { method, body: method === 'POST' ? '{}' : undefined });
      const response = await service.fetch(request, origins);
      assert.equal(response.status, status);
      assert.equal(response.headers.has('location'), false);
      assert.equal(request.bodyUsed, false);
    }
  }
});

test('Local recovery stays on the original editor path and cannot enable an alternate API origin', async () => {
  const env = { ...origins, ASSETS: { fetch(req) { return new Response(req.url); } } };
  for (const url of [APP_ORIGIN + '/editor/', LEGACY_ORIGIN + '/editor/?recover=local']) {
    const response = await worker.fetch(new Request(url), env);
    assert.equal(await response.text(), url);
  }
  for (const path of ['/?recover=local', '/account/?recover=local', '/editor/?recover=local&extra=1'])
    assert.equal((await worker.fetch(new Request(LEGACY_ORIGIN + path), env)).status, 302);
  const response = await worker.fetch(new Request(APP_ORIGIN + '/api/me', {
    method: 'POST', headers: { origin: LEGACY_ORIGIN },
  }), env);
  assert.equal(response.status, 403);
});
