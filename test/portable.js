import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import pkg from '../package.json' with { type: 'json' };

export async function checkPortable(browser) {
  const base = resolve(process.argv[2] || '.');
  const html = join(base, 'Motif.html');
  const staticFile = readFileSync('dist/index.html');
  assert.ok(staticFile.equals(readFileSync(html)), 'Standalone HTML differs from static build');
  const received = [],
    errors = [];
  const site = createServer((req, res) => {
    received.push(req.url);
    if (req.url !== '/') {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(staticFile);
  });
  site.listen(0, '127.0.0.1');
  await once(site, 'listening');
  const url = 'http://127.0.0.1:' + site.address().port + '/';
  const page = await browser.newPage({ viewport: { width: 1240, height: 780 } });
  page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (request) => {
    if (!/^(file|data|blob):/.test(request.url()) && request.url() !== url)
      errors.push(request.url().slice(0, 160));
  });
  try {
    await page.goto(url);
    await page.waitForFunction(() => document.querySelector('#sync').textContent.includes('Offline'));
    await page.click('#about');
    assert.ok((await page.locator('#modal').innerText()).includes('Motif ' + pkg.version));
    await page.click('#cancel');
    await page.waitForTimeout(850);
    assert.deepEqual(received, ['/']);
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(html).href);
    const projects = ['animal-cell', 'gene-expression', 'mapk', 'membrane', 'sketch'];
    let rev = 1;
    for (const id of projects) {
      const file = join(base, 'examples', id + '.motif.json');
      const data = JSON.parse(readFileSync(file, 'utf8'));
      await page.setInputFiles('#file', file);
      await page.waitForFunction(
        (r) => document.querySelector('#revision').textContent === 'Revision ' + r,
        ++rev,
      );
      assert.equal(await page.locator('#title').innerText(), data.title);
      assert.equal(await page.locator('#sheet [data-node]').count(), data.panels[0].nodes.length);
    }
    await page.click('[data-menu=file]');
    await page.locator('#popover button').filter({ hasText: 'Artwork sources' }).click();
    const download = page.waitForEvent('download');
    await page.click('#modal .primary');
    const credits = readFileSync(await (await download).path(), 'utf8');
    assert.match(credits, /CC0 1.0/);
    assert.ok(credits.includes(pkg.version));
    const save = page.waitForEvent('download');
    await page.click('#save');
    const file = await save;
    assert.ok(file.suggestedFilename().endsWith('.motif.json'));
    assert.deepEqual(
      JSON.parse(readFileSync(await file.path(), 'utf8')),
      JSON.parse(readFileSync(join(base, 'examples', 'sketch.motif.json'), 'utf8')),
    );
    assert.deepEqual(errors, []);
    console.log(
      'Verified static isolation, offline opening of all five example projects, and artwork credit downloads.',
    );
  } finally {
    await page.close();
    site.close();
  }
}
