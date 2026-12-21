// No credentials, accounts or workspace access. Use a new browser profile
// and only the public gallery and synthetic edits, including on a live URL.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { webFigures, webStart } from '../src/web-start.js';
import { siteFiles } from '../site/build.js';
import { feedbackOrigin, feedbackURL } from '../src/feedback-link.js';
import { download, proof } from './browser-actions.js';
import pkg from '../package.json' with { type: 'json' };

async function serve() {
  const files = await siteFiles();
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const headers = Object.fromEntries(files.get('_headers').trim().split('\n').slice(1).map((line) => {
    const [name, ...rest] = line.trim().split(': ');
    return [name, rest.join(': ')];
  }));
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname.slice(1);
    const name = path === '' || path.endsWith('/') ? path + 'index.html' : path;
    if (files.has(name) && types[extname(name)]) {
      res.writeHead(200, { ...headers, 'Content-Type': types[extname(name)] });
      return res.end(files.get(name));
    }
    res.writeHead(404, { ...headers, 'Content-Type': 'text/html' });
    res.end(files.get('404.html'));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

const server = process.argv[2] ? null : await serve();
const origin = new URL(process.argv[2] || 'http://127.0.0.1:' + server.address().port).origin;
const path = 'artifacts/qa/site';
mkdirSync(path, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
page.setDefaultTimeout(9000);
const errors = [], requests = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (event) => {
  if (/Content Security Policy|Content-Security-Policy/i.test(event.text())) errors.push(event.text().slice(0, 220));
});
page.on('request', (req) => {
  if (/^(data|blob):/.test(req.url())) return;
  requests.push(req.url());
  if (new URL(req.url()).origin !== origin || req.method() !== 'GET' || req.url().includes('/state'))
    errors.push('Unexpected site request ' + req.url());
});
const go = (address) => page.goto(origin + address, { waitUntil: 'load' });
const seam = (edge) => page.locator('[data-edge="' + edge + '"] path').first().getAttribute('d');
const save = async (selector = '#save') => {
  const pending = page.waitForEvent('download');
  await page.click(selector);
  const download = await pending;
  assert.match(download.suggestedFilename(), /\.motif\.json$/);
  return JSON.parse(readFileSync(await download.path(), 'utf8'));
};
try {
  // A browser can paint the header while the large inline bundle is arriving.
  const partial = await browser.newPage();
  await partial.setContent(readFileSync('artifacts/site/editor/index.html', 'utf8').split('<script>')[0]);
  assert.ok(await partial.isVisible('#boot'));
  assert.equal(await partial.isVisible('#sync'), false);
  assert.equal(await partial.isVisible('#save'), false);
  await partial.close();
  const response = await go('/');
  assert.equal(response.status(), 200);
  assert.match(response.headers()['content-security-policy'] || '', /connect-src 'none'/);
  await page.locator('#drag').waitFor();
  await page.evaluate(async () => {
    for (const img of document.images) img.loading = 'eager';
    await Promise.all([...document.images].map((img) => img.decode()));
  });
  assert.equal(await page.locator('.gallery a').count(), webFigures.size);
  assert.equal(await page.locator('header .feedback').getAttribute('href'), feedbackURL('site', pkg.version));
  assert.equal(await page.locator('header .feedback').getAttribute('rel'), 'noreferrer');
  assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1);
  assert.equal(await page.getByRole('table', { name: 'Motif or BioRender?' }).count(), 1);
  assert.equal(await page.getByRole('rowheader').count(), 4);
  for (const width of [1440, 1280, 1051, 1024, 920, 901, 768, 671, 670, 430, 390, 375, 360, 320]) {
    await page.setViewportSize({ width, height: width < 800 ? 844 : 960 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at ' + width);
    assert.ok(await page.isVisible('.compare-link') && await page.isVisible('#edit-demo'));
    assert.ok(await page.locator('#compare table').evaluate((table) => table.getBoundingClientRect().right <= innerWidth));
    if ([1440, 920, 390, 320].includes(width))
      await page.screenshot({ path: path + '/home-' + width + '.png', fullPage: width === 1440 });
    if (width === 1440) await page.screenshot({ path: path + '/hero.png' });
    if (width === 390) {
      assert.equal(await page.getByRole('rowheader').count(), 4);
      await page.click('.compare-link');
      assert.equal(new URL(page.url()).hash, '#compare');
      assert.ok(await page.locator('#compare').evaluate((section) => Math.abs(section.getBoundingClientRect().top) <= 1));
      await page.locator('#compare').screenshot({ path: path + '/mobile-compare.png' });
      await page.locator('#privacy').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path + '/mobile-storage.png' });
      await go('/');
      await page.evaluate(() => window.scrollTo(0, 0));
    }
  }
  assert.deepEqual(await save('#save-demo'), webStart('#mapk'));
  assert.ok(await page.isVisible('#file-help'));
  await page.setViewportSize({ width: 1360, height: 850 });
  const before = await seam('raf-mek');
  await page.click('#drag');
  assert.notEqual(await seam('raf-mek'), before);
  assert.equal(await page.isVisible('#file-help'), false);
  await page.press('#drag', 'Enter');
  assert.equal(await seam('raf-mek'), before);
  await page.press('#drag', 'ArrowLeft');
  assert.notEqual(await seam('raf-mek'), before);
  await page.click('#reset');
  assert.equal(await seam('raf-mek'), before);
  const box = await page.locator('#drag').boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 64, y + 10, { steps: 6 });
  await page.mouse.up();
  const moved = await seam('raf-mek'), downstream = await seam('mek-erk');
  assert.notEqual(moved, before);
  const hash = await page.locator('#edit-demo').evaluate((a) => a.hash);
  assert.match(hash, /^#mapk\/\d+\/\d+$/);
  const project = await save('#save-demo');
  assert.deepEqual(project, webStart(hash));
  const colleague = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  colleague.setDefaultTimeout(9000);
  await colleague.goto(origin + '/editor/#blank');
  await colleague.locator('#sheet svg').waitFor();
  await colleague.context().setOffline(true);
  const outbound = [];
  colleague.on('request', (req) => { if (/^https?:/.test(req.url())) outbound.push(req.url()); });
  await colleague.setInputFiles('#file', { name: 'MAPK-pathway.motif.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)) });
  await colleague.locator('#sheet [data-node="mek"]').waitFor();
  assert.equal(await colleague.locator('#title').textContent(), project.title);
  assert.equal(await colleague.locator('[data-edge="raf-mek"] path').first().getAttribute('d'), moved);
  assert.equal(await colleague.locator('[data-edge="mek-erk"] path').first().getAttribute('d'), downstream);
  await colleague.locator('#sheet [data-node="mek"]').click();
  const label = colleague.locator('#properties [name=label]');
  await label.fill('Revised');
  await label.press('Tab');
  assert.match(await colleague.locator('#sheet [data-node="mek"]').textContent(), /Revised/);
  await proof(colleague);
  await colleague.click('[data-mm="89"]');
  await colleague.selectOption('#modal [name=format]', 'tiff');
  await colleague.selectOption('#modal [name=dpi]', '600');
  const tiff = await download(colleague, colleague.locator('#modal .primary'));
  assert.match(tiff.name, /89mm-600dpi\.tiff$/);
  assert.equal(tiff.data.readUInt32LE(18), Math.round(89 * 600 / 25.4));
  assert.deepEqual(outbound, []);
  await colleague.close();
  console.log('Another profile opened the landing page file, edited a label and exported an 89 mm, 600 dpi TIFF offline.');
  requests.length = 0;
  await page.click('#edit-demo');
  await page.waitForSelector('#sheet [data-node="mek"]');
  assert.equal(await page.locator('#boot').count(), 0);
  assert.equal(await seam('raf-mek'), moved);
  assert.equal(await seam('mek-erk'), downstream);
  assert.equal(await page.isVisible('#welcome'), false);
  await page.screenshot({ path: path + '/editor.png' });
  assert.equal(await page.evaluate(() => document.documentElement.dataset.mode), 'web');
  assert.deepEqual(requests.map((url) => new URL(url).pathname), ['/editor/']);
  let opened;
  await page.context().route(feedbackOrigin + '/**', (route) => {
    opened = { referrer: route.request().headers().referer, url: route.request().url() };
    return route.fulfill({ contentType: 'text/html', body: '<title>Separate feedback form</title>' });
  });
  await page.click('[data-menu=help]');
  const popup = page.waitForEvent('popup');
  await page.locator('#popover button').filter({ hasText: 'Send feedback' }).click();
  const form = await popup;
  await form.waitForLoadState();
  assert.equal(form.url(), feedbackURL('web', pkg.version));
  assert.deepEqual(opened, { referrer: undefined, url: feedbackOrigin + '/' });
  assert.equal(await form.evaluate(() => window.opener === null), true);
  await form.close();
  assert.equal(await seam('raf-mek'), moved);
  console.log('Verified isolated feedback navigation without project, opener or referrer.');
  requests.length = 0;
  await page.context().setOffline(true);
  await page.click('#title');
  await page.fill('#modal input[name="title"]', 'Synthetic web test');
  await page.click('#modal .primary');
  await page.waitForFunction(() => document.getElementById('title').textContent === 'Synthetic web test');
  await page.evaluate(() => { location.hash = 'animal-cell'; });
  const saved = await save();
  assert.equal(saved.title, 'Synthetic web test');
  const mek = saved.panels[0].nodes.find((n) => n.id === 'mek');
  assert.equal(hash, '#mapk/' + mek.x + '/' + mek.y);
  const svg = page.waitForEvent('download');
  await page.click('#export');
  await page.locator('#popover button').filter({ hasText: 'Editable SVG' }).click();
  assert.match(readFileSync(await (await svg).path(), 'utf8'), /<svg[ >]/);
  assert.deepEqual(requests, []);
  await page.context().setOffline(false);
  console.log('Matched both preview connectors, edited offline and downloaded project and SVG without requests.');
  await go('/');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('.editor-view');
  await page.locator('#sheet [data-panel="B"] [data-node="mek"]').click();
  assert.equal(await page.inputValue('#linkedGroup textarea[name=label]'), 'MEK');
  await page.mouse.move(5, 5);
  await page.screenshot({ path: path + '/comparison.png' });
  for (const [name, create] of webFigures) {
    await go('/');
    await page.click('.gallery a[href="./editor/#' + name + '"]');
    await page.waitForSelector('#sheet svg');
    assert.equal(await page.locator('#title').innerText(), create().title);
    assert.equal(await page.isVisible('#welcome'), false);
    assert.deepEqual(await save(), create());
  }
  await go('/');
  await page.click('a[href="./editor/#blank"]');
  await page.waitForSelector('#sheet svg');
  assert.equal(await page.locator('#sheet [data-node]').count(), 0);
  await page.setInputFiles('#file', { name: 'example.motif.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
  await page.waitForFunction(() => document.getElementById('title').textContent === 'Synthetic web test');
  assert.deepEqual(await save(), saved);
  await go('/privacy/');
  assert.match(await page.locator('h1').innerText(), /Privacy/);
  await page.click('.compact');
  await page.locator('#welcome').waitFor();
  assert.match(await page.locator('#sync').innerText(), /Session only/);
  assert.deepEqual(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name)), []);
  await page.click('#sync');
  await page.click('#enableRecovery');
  await page.locator('#checkpoint').waitFor();
  await page.click('#cancel');
  await page.click('#title');
  await page.fill('#modal input[name="title"]', 'Local revision');
  await page.click('#modal .primary');
  await page.waitForFunction(() => document.getElementById('sync').innerText.includes('Draft saved'));
  page.once('dialog', (dialog) => dialog.accept());
  await go('/');
  await page.click('a[href="./editor/#animal-cell"]');
  await page.click('#sync');
  const draft = page.locator('.recentCopy[data-kind=draft]');
  await draft.waitFor();
  assert.match(await draft.innerText(), /Local revision/);
  assert.equal(await draft.count(), 1);
  await draft.locator('.restore').click();
  await page.waitForFunction(() => document.getElementById('title').textContent === 'Local revision');
  assert.equal((await save()).title, 'Local revision');
  const fresh = await browser.newPage();
  await fresh.goto(origin + '/editor/#mapk');
  assert.match(await fresh.locator('#sync').innerText(), /Session only/);
  await fresh.close();
  console.log('Verified draft recovery across gallery links and isolation from a second profile.');
  const missing = await go('/missing-page');
  assert.equal(missing.status(), 404);
  assert.match(await page.locator('h1').innerText(), /Page not found/);
  assert.deepEqual(errors, []);
  console.log('Verified all six editable gallery links, blank canvas, project reopen, session-only default, privacy and 404.');
} catch (error) {
  console.error('Motif site check', page.url(), errors.slice(0, 4));
  await page.screenshot({ path: path + '/error.png' });
  throw error;
} finally {
  await browser.close();
  server?.close();
}
