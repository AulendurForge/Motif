import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import pkg from '../package.json' with { type: 'json' };
import { blank } from '../src/templates.js';
import { cellBiology } from '../src/illustrations/catalog.js';
import { publicationExamples } from '../scripts/practice.js';
import { printTargets } from '../src/print-targets.js';
import { proof } from './browser-actions.js';

async function checkPublicationExamples(page, base, revision) {
  const examples = publicationExamples();
  for (const [key, target] of printTargets) {
    const layout = target.layout || key;
    const name = layout + '.motif.json';
    const buffer = process.argv[2] ? readFileSync(join(base, 'practice', 'ERK', name)) :
      Buffer.from(JSON.stringify(examples[layout]));
    assert.deepEqual(JSON.parse(buffer), examples[layout]);
    if (!target.layout) {
      await page.setInputFiles('#file', { name, mimeType: 'application/json', buffer });
      await page.waitForFunction((r) => document.querySelector('#revision').textContent === 'Revision ' + r, ++revision);
    }
    await proof(page);
    const field = '#proof [name=journal]';
    await page.selectOption(field, key);
    assert.equal(await page.inputValue('#proof [name=mm]'), String(target.mm));
    assert.equal(await page.locator('.proofIssue').count(), 0, key);
    if (key === 'slide') {
      await page.selectOption(field, 'nature');
      assert.equal(await page.locator('[data-issue=size]').count(), 16);
      await page.click('#proofStyles');
      await page.click('#modal .primary');
      await page.locator('#proofGraphic svg').first().waitFor();
      assert.equal(await page.locator('.proofIssue').count(), 0);
      await page.click('#cancel');
      await page.click('#undo');
      revision += 2;
      await proof(page);
      assert.equal(await page.locator('[data-issue=size]').count(), 16);
    }
    await page.click('#cancel');
  }
  console.log('Opened all six ERK layouts offline and verified seven presets, 16 label warnings and one-step undo.');
}

async function checkCollection(page) {
  await page.setInputFiles('#file', {
    name: 'empty.motif.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(blank('Icon test'))),
  });
  await page.waitForFunction(() => document.getElementById('title').innerText === 'Icon test');
  await page.click('#showCollection');
  const tiles = page.locator('#assets [data-asset]');
  assert.deepEqual(
    await tiles.evaluateAll((items) => items.map((el) => el.dataset.asset)),
    cellBiology.map((a) => a.id),
  );
  for (const width of [1060, 1360]) {
    await page.setViewportSize({ width, height: 790 });
    const clipped = await page
      .locator('.illustrated span')
      .evaluateAll((items) =>
        items.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
      );
    assert.deepEqual(clipped, []);
  }
  for (let i = 0; i < 50; i += 6) {
    await tiles.nth(i).scrollIntoViewIfNeeded();
    await page.waitForFunction(
      (index) => document.querySelectorAll('#assets [data-asset] img')[index].naturalWidth > 0,
      i,
    );
  }
  await page.waitForFunction(() =>
    [...document.querySelectorAll('#assets [data-asset] img')].every((img) => img.naturalWidth > 0),
  );
  await page.fill('#search', 'MICALL1');
  await page.click('[data-asset="mical-l1"]');
  const protein = page.locator('[data-node="mical-l1"]');
  const label = page.locator('#properties [name=label]');
  await label.fill('MICAL-L1 copy');
  await label.press('Tab');
  assert.ok((await protein.textContent()).includes('MICAL-L1 copy'));
  await page.locator('input[data-key="#ffdb8e"]').evaluate((el) => {
    el.value = '#fa1177';
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await protein.locator('[fill="#fa1177"]').first().waitFor();
  await page.click('#showCollection');
  await page.fill('#search', 'phosphate');
  await page.locator('[data-asset="phosphate"]').dragTo(protein);
  await protein.locator('text').filter({ hasText: /^P$/ }).waitFor();
  await page.fill('#search', 'autophagosomes');
  await page.click('[data-asset="autophagosome"]');
  await page.fill('#search', 'F actin');
  await page.click('[data-asset="f-actin"]');
  await page.fill('#search', 'scissors');
  await page.click('[data-asset="cut-site"]');
  await page.click('[data-asset="scissors"]');
  const save = page.waitForEvent('download');
  await page.click('#save');
  const file = await (await save).path();
  const copy = JSON.parse(readFileSync(file, 'utf8'));
  assert.deepEqual(
    copy.entities.map((e) => e.shape),
    ['mical-l1', 'autophagosome', 'f-actin', 'cut-site', 'scissors'],
  );
  await page.click('#undo');
  await page.setInputFiles('#file', file);
  await page.locator('#replaceWarning').waitFor();
  await page.click('#modal .primary');
  await page.locator('[data-node=scissors]').waitFor();
  assert.equal(await page.locator('#sheet [data-node]').count(), 5);
  assert.ok((await protein.textContent()).includes('MICAL-L1 copy'));
  assert.ok((await protein.locator('[fill="#fa1177"]').count()) > 0);
  assert.equal(await protein.locator('text').filter({ hasText: /^P$/ }).count(), 1);
  await page.click('[data-tab=templates]');
  await page.click('#quickSketch');
  await page.fill('#sketchLines', 'EHD1 -- MICAL-L1 -- Syndapin 2');
  await page.check('#modal [name=illustrations]');
  await page.click('#modal .primary');
  await page.locator('[data-node="MICAL-L1"] [fill="#ffdb8e"]').first().waitFor();
  assert.equal(await page.locator('[data-panel=B] [data-node]').count(), 3);
  console.log('Loaded all 50 offline thumbnails and reopened an edited, recolored and marked figure.');
}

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
    const projects = ['animal-cell', 'cell-biology', 'gene-expression', 'mapk', 'membrane', 'sketch'];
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
    await checkPublicationExamples(page, base, rev);
    await checkCollection(page);
    assert.deepEqual(errors, []);
    console.log(
      'Verified static isolation, offline opening of all six example projects, and artwork credit downloads.',
    );
  } catch (e) {
    console.error('Offline editor', errors, await page.textContent('#toast'));
    await page.screenshot({ path: 'artifacts/qa/offline-error.png' });
    throw e;
  } finally {
    await page.close();
    site.close();
  }
}
