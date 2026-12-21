// With no arguments, exercise the form against local fixtures. With an HTTPS
// origin, check the real page and widget without sending a report.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { chromium } from 'playwright';
import { feedbackFiles } from '../feedback/build.js';
import { categories, validateReport } from '../feedback/model.js';
import pkg from '../package.json' with { type: 'json' };

const reports = [], errors = [];
const challenge = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let available = true;
async function serve() {
  const files = await feedbackFiles();
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
  const headers = Object.fromEntries(files.get('_headers').trim().split('\n').slice(1).map((line) => line.trim().split(': ')));
  const server = createServer(async (req, res) => {
    function reply(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    }
    if (req.url === '/api/config')
      return available ? reply(200, { sitekey: 'fixture' }) : reply(503, { error: 'unavailable' });
    if (req.method === 'POST' && req.url === '/api/feedback') {
      if (req.headers.origin !== origin || req.headers['sec-fetch-site'] !== 'same-origin') errors.push('Wrong origin');
      let data = '';
      for await (const chunk of req) data += chunk;
      const body = JSON.parse(data);
      if (!validateReport(body)) errors.push('Unexpected payload');
      reports.push(body);
      // Give two rapid clicks a chance to race and simulate a lost receipt.
      setTimeout(() => reports.length === 1 ?
        reply(503, { error: 'unavailable' }) : reply(200, { reference: body.reference }), 160);
      return;
    }
    const file = req.url === '/' ? 'index.html' : req.url.slice(1);
    if (!files.has(file) || !types[extname(file)]) return reply(404, {});
    res.writeHead(200, { ...headers, 'Content-Type': types[extname(file)] });
    res.end(files.get(file));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

const server = process.argv[2] ? null : await serve();
const origin = server ? 'http://127.0.0.1:' + server.address().port : new URL(process.argv[2]).origin;
if (!server) assert.ok(origin.startsWith('https://'));
const path = 'artifacts/qa/feedback';
mkdirSync(path, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 940 } });
page.setDefaultTimeout(12000);
page.on('pageerror', (err) => errors.push(err.message));
page.on('console', (event) => {
  if (/Content Security Policy|Content-Security-Policy/i.test(event.text())) errors.push(event.text().slice(0, 200));
});
const ready = () => page.locator('#send:enabled').waitFor();
const choose = (name) => page.locator('.option').filter({ hasText: categories[name].title }).click();
const photo = (name) => page.screenshot({ path: path + '/' + name + '.png', fullPage: true });
const open = async (hash) => {
  const response = await page.goto(origin + '/#' + hash);
  assert.equal(response.status(), 200);
  assert.match(response.headers()['content-security-policy'], /frame-ancestors 'none'/);
  assert.equal(response.headers()['cache-control'], 'no-store');
  await page.locator('#report').waitFor();
  assert.equal(await page.isChecked('#setup'), false);
  assert.equal(await page.isChecked('#reply'), false);
  assert.equal(await page.isVisible('#email'), false);
  assert.equal(await page.locator('#choices input').count(), 5);
};
try {
  if (server) {
    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (new URL(url).origin === origin) return route.continue();
      if (url === challenge) return route.fulfill({ contentType: 'text/javascript', body: `
        let options, turn = 0;
        window.turnstile = {
          render(selector, opts) {
            if (opts.action !== 'feedback' || opts.sitekey !== 'fixture') throw Error('Wrong options');
            options = opts;
            const sample = document.createElement('div');
            sample.textContent = 'Spam check · test fixture';
            document.querySelector(selector).append(sample);
            this.reset();
            return 'local';
          },
          reset() { setTimeout(() => options.callback('fixture-' + (++turn)), 30); },
          remove() { document.getElementById('challenge').replaceChildren(); },
          expire() { options['expired-callback'](); },
        };
      ` });
      errors.push('Unexpected external request');
      return route.abort();
    });
  }
  await open('web/' + pkg.version);
  assert.ok((await page.textContent('#setupText')).startsWith('Web editor · Motif ' + pkg.version + ' · '));
  if (!server) {
    // The iframe can be inside a closed shadow root. Inspect browser frame
    // origins without interacting with the challenge or reading its token.
    const loaded = () => page.frames().some((f) => f.url().startsWith('https://challenges.cloudflare.com/'));
    for (let i = 0; i < 40 && !loaded() && !await page.isVisible('#retry'); i++) await page.waitForTimeout(250);
    for (let i = 0; i < 32 && await page.isDisabled('#send') && !await page.isVisible('#retry'); i++)
      await page.waitForTimeout(250);
    await photo('live');
    console.log('Widget loaded:', loaded(), 'Send enabled:', await page.isEnabled('#send'));
    assert.ok(await page.evaluate(() => !!window.turnstile));
    assert.ok(loaded());
    await choose('bug');
    assert.equal(await page.isVisible('#retry'), false);
    console.log('Loaded the live form and Turnstile iframe over HTTPS. No report sent.');
  } else {
    await ready();
    for (const key of Object.keys(categories)) {
      await choose(key);
      assert.equal(await page.textContent('#prompt'), categories[key].prompt);
      assert.equal(await page.textContent('#hint'), categories[key].hint);
    }
    await choose('bug');
    await photo('desktop');
    await page.fill('#message', 'A');
    await page.click('#send');
    assert.equal(reports.length, 0);
    await page.check('#reply');
    await page.fill('#email', 'omit@example.org');
    await page.uncheck('#reply');
    assert.equal(await page.isDisabled('#email'), true);
    const example = 'The example label appears twice in the preview.';
    await page.fill('#message', example);
    await page.evaluate(() => window.turnstile.expire());
    assert.equal(await page.isDisabled('#send'), true);
    await page.click('#retry');
    await ready();
    await page.evaluate(() => {
      document.getElementById('send').click();
      document.getElementById('send').click();
    });
    await page.locator('#error').waitFor();
    assert.equal(reports.length, 1);
    assert.equal(await page.inputValue('#message'), example);
    assert.deepEqual(Object.keys(reports[0]).sort(), ['category', 'message', 'reference', 'verification', 'website']);
    assert.equal(reports[0].category, 'bug');
    assert.ok((await page.textContent('#error')).includes(reports[0].reference));
    await ready();
    await page.click('#send');
    await page.locator('#sent').waitFor();
    assert.equal(await page.textContent('#reference'), reports[0].reference);
    assert.equal(reports[1].reference, reports[0].reference);
    assert.notEqual(reports[1].verification, reports[0].verification);
    assert.equal(await page.inputValue('#message'), '');
    await photo('receipt');
    await page.click('#another');
    await ready();
    assert.equal(await page.inputValue('#email'), '');
    assert.equal(await page.isVisible('#email'), false);
    assert.equal(await page.isChecked('input[value="general"]'), true);
    assert.equal(await page.textContent('#count'), '0 / 3000');
    await choose('science');
    await page.check('#setup');
    await page.check('#reply');
    await page.fill('#email', 'reply@example.org');
    await page.fill('#message', 'Please check the legend on the public example.');
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await photo('phone-' + width);
    }
    await page.click('#send');
    await page.locator('#sent').waitFor();
    assert.equal(reports.length, 3);
    assert.equal(reports[2].category, 'science');
    assert.equal(reports[2].email, 'reply@example.org');
    assert.notEqual(reports[2].reference, reports[0].reference);
    assert.deepEqual(Object.keys(reports[2].setup).sort(), ['browser', 'edition', 'version']);
    assert.equal(reports[2].setup.edition, 'web');
    assert.equal(reports[2].setup.version, pkg.version);
    assert.ok(await page.evaluate(() => !localStorage.length && !sessionStorage.length));
    available = false;
    await page.goto('about:blank');
    await open('invalid/context');
    await page.locator('#retry').waitFor();
    assert.ok(await page.isDisabled('#send'));
    assert.ok(!(await page.textContent('#setupText')).includes('invalid'));
    await page.fill('#message', example);
    available = true;
    await page.click('#retry');
    await ready();
    assert.equal(await page.inputValue('#message'), example);
    console.log('Verified five prompts, opt-ins, errors, retries, receipts and mobile layout using local fixtures.');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server?.close();
}
