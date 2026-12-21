import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { download, proof } from './browser-actions.js';
import { webStart } from '../src/web-start.js';
import { serve } from '../site/serve.js';
import { pitchFiles, savePitch } from '../site/preview.js';

import { printTargets } from '../src/print-targets.js';
import { render } from '../src/render.js';
import { publicationSize } from '../src/publication.js';
import { tiffSize } from '../src/tiff.js';

function verifyFile(file, key, before) {
  const { name, data, text } = file;
  const { format: preset, mm, dpi } = printTargets.get(key);
  const format = preset === 'pdf' ? 'svg' : preset;
  const svg = render(webStart('#cell/' + key + (before ? '/before' : '')));
  const { px, py, height } = publicationSize(svg, mm, dpi);
  assert.equal(name, 'Motif-ERK-' + key + (before ? '-before.' : '.') + format);
  if (format === 'png') {
    assert.equal(data.readUInt32BE(0), 0x89504e47);
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [px, py]);
    assert.equal(data.readUInt32BE(41), Math.round(dpi / 0.0254));
    assert.ok(data.length > 30000);
  } else if (format === 'svg') {
    assert.ok(text.includes(`width="${mm}mm" height="${height}mm"`));
    assert.ok(text.includes(svg.match(/viewBox="[^"]+"/)[0]));
    assert.equal((text.match(/<text /g) || []).length, preset === 'pdf' ? 27 : 26);
    assert.doesNotMatch(text, /data-warning|fff1c9|data-node|data-panel|data-caption|proofHighlight/);
  } else {
    assert.equal(data.readUInt32LE(0), 0x002a4949);
    assert.equal(data.readUInt32LE(18), px);
    assert.equal(data.readUInt32LE(30), py);
    assert.equal(data.readUInt32LE(data.readUInt32LE(126)), dpi);
    assert.equal(data.length, tiffSize(px, py));
    if (key === 'plos') assert.ok(data.length < 10000000);
    assert.ok(data.subarray(20000).includes(Buffer.from([239, 248, 249])), 'Cytoplasm fill in RGB export');
  }
}

export async function checkFormats(page, origin, path) {
  for (const [key, before, count] of [
    ['ijms', false, 0], ['ijms', true, 16], ['cancer', false, 0], ['cancer', true, 24],
    ['nature', false, 0], ['nature', true, 16], ['plos', true, 16], ['plos', false, 0],
    ['slide', false, 0], ['poster', false, 0], ['aacr', false, 0],
  ]) {
    const target = printTargets.get(key);
    await page.goto(origin + '/');
    await page.setViewportSize({ width: 1440, height: 920 });
    const pick = page.locator('[data-format="' + (target.layout ?? key) + '"]');
    await pick.press('Enter');
    assert.equal(await pick.getAttribute('aria-pressed'), 'true');
    if (before || key === 'aacr') await page.press('#before', 'Space');
    const hash = '#cell/' + key + (before ? '/before' : '');
    assert.equal(await page.locator('#edit-format').evaluate((a) => a.hash), hash);
    assert.equal(await page.locator('#formats [data-warning]').count(), count);
    assert.equal(await page.locator('[data-state]:visible li').count(), 3);
    assert.equal(await page.locator('[data-state]:visible li.needs-work').count(), before ? key === 'nature' ? 2 : 1 : 0);
    if (before) assert.match(await page.textContent('#warning-list'), /Growth factor.*Simulated data/);
    else assert.equal(await page.textContent('#warning-list'), '');
    const card = page.locator('#formats');
    await card.screenshot({ path: path + '/format-' + key + (before ? '-before' : '') + '.png' });
    await page.click('#expand-figure');
    assert.equal(await page.locator('#figure-view svg text').count(), target.format === 'pdf' ? 27 : 26);
    assert.equal(await page.locator('#figure-view [data-warning]').count(), count);
    await page.keyboard.press('Escape');
    await page.locator('.specimen svg:visible').waitFor();
    const pages = key === 'aacr' ? ['/MediaBox [0 0 2592 1944]'] : ['/MediaBox [0 0 3456 2592]'];
    if (target.format === 'pdf') {
      await page.evaluate(() => { window.print = () => { window.printClicked = true; }; });
      await page.click('#print-poster');
      assert.ok(await page.evaluate(() => window.printClicked));
      const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, path: path + '/' + key + '.pdf' });
      assert.deepEqual(pdf.toString('latin1').match(/\/MediaBox ?\[[^\]]+\]/g), pages);
      assert.ok(pdf.length > 50000 && pdf.length < 50000000);
    }
    await page.context().setOffline(true);
    try {
      const file = await download(page, page.locator('#export-format'));
      verifyFile(file, key, before);
    } finally {
      await page.context().setOffline(false);
    }
    await page.click('#edit-format');
    await page.locator('#sheet [data-node="mek"]').waitFor();
    const pending = page.waitForEvent('download');
    await page.click('#save');
    assert.deepEqual(JSON.parse(readFileSync(await (await pending).path(), 'utf8')), webStart(hash));
    await proof(page);
    assert.equal(await page.inputValue('#proof [name=journal]'), key);
    assert.equal(await page.inputValue('#proof [name=mm]'), String(target.mm));
    assert.equal(await page.inputValue('#proof [name=format]'), target.format);
    assert.equal(await page.inputValue('#proof [name=dpi]'), String(target.dpi));
    assert.ok(await page.isEnabled('#modal .primary'), await page.textContent('#modal .error'));
    assert.equal(await page.locator('[data-issue=size]').count(), count);
    const issues = await page.locator('.proofIssue').allTextContents();
    await page.screenshot({ path: path + '/proof-' + key + (before ? '-before' : '') + '.png' });
    assert.equal(issues.length, count, issues.join(', '));
    if (before) {
      const item = page.locator('[data-issue=size] .proofTarget').first();
      await item.hover();
      assert.equal(await page.locator('#proofHighlight').getAttribute('visibility'), 'visible');
    }
    if (key === 'nature' && before) {
      await page.selectOption('[name=journal]', 'plos');
      assert.equal(await page.locator('[data-issue=size]').count(), 16);
      await page.selectOption('#proof [name=dpi]', '600');
      assert.equal(await page.locator('[data-issue=file]').count(), 1);
      await page.click('[data-mm="183"]');
      assert.equal(await page.inputValue('#proof [name=journal]'), '');
      assert.ok(await page.isHidden('#proofGuide'));
    }
    if (target.format === 'pdf') {
      await page.evaluate(() => { window.print = () => {}; });
      await page.click('#modal .primary');
      await page.locator('#printPage svg').waitFor({ state: 'attached' });
      const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, path: path + '/' + key + '-editor.pdf' });
      assert.deepEqual(pdf.toString('latin1').match(/\/MediaBox ?\[[^\]]+\]/g), pages);
      await proof(page);
      assert.equal(await page.inputValue('#proof [name=journal]'), key);
      await page.selectOption('#proof [name=format]', 'png');
      assert.ok(await page.isDisabled('#modal .primary'));
      await page.selectOption('#proof [name=journal]', 'slide');
      assert.equal(await page.locator('[data-issue=ratio]').count(), 1);
    }
    await page.click('#cancel');
  }
  await page.goto(origin + '/');
  await page.click('.editor-view');
  await page.locator('#proofGraphic svg').first().waitFor();
  assert.equal(await page.locator('[data-issue=size]').count(), 16);
  await page.locator('.proofTarget').first().hover();
  await page.locator('#dialog').screenshot({ path: path + '/checks.png' });
  await page.click('#proofStyles');
  assert.equal(await page.inputValue('#modal [name=points]'), '5');
  await page.click('#modal .primary');
  await page.locator('#proofGraphic svg').first().waitFor();
  assert.equal(await page.inputValue('#proof [name=journal]'), 'nature');
  assert.equal(await page.locator('.proofIssue').count(), 0);
  await page.click('#cancel');
  await page.click('#undo');
  await proof(page);
  assert.equal(await page.locator('[data-issue=size]').count(), 16);
  await page.click('#cancel');
  console.log('Verified eleven downloads, six layouts, both poster sizes, matching publication warnings, enlargement and undo.');
}

export async function checkPitches(browser, path) {
  const files = await pitchFiles();
  const server = await serve(files);
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const review = await browser.newPage();
  const errors = [];
  review.on('pageerror', (error) => errors.push(error.message));
  try {
    await review.goto(url + '?format=poster');
    assert.ok(await review.isHidden('.review'));
    assert.equal(await review.getAttribute('[data-format=poster]', 'aria-pressed'), 'true');
    assert.match(await review.textContent('#intro'), /Free to draw/);
    await review.goto(url + '?pitch=column');
    await review.locator('.review [aria-pressed=true]').waitFor();
    assert.match(await review.textContent('#intro'), /89 mm/);
    const headings = new Set();
    for (const width of [1440, 920, 670, 390, 320]) {
      await review.setViewportSize({ width, height: width < 800 ? 900 : 960 });
      for (const pitch of ['familiar', 'column', 'cost', 'workflow']) {
        await review.click('[data-pitch=' + pitch + ']');
        assert.equal(new URL(review.url()).searchParams.get('pitch'), pitch);
        headings.add(await review.innerText('h1'));
        assert.ok(await review.evaluate(() => document.documentElement.scrollWidth <= innerWidth), pitch + ' at ' + width);
        if ([1440, 390].includes(width)) await review.screenshot({ path: path + '/pitch-' + pitch + '-' + width + '.png' });
      }
      for (const key of ['slide', 'poster', 'ijms', 'cancer', 'nature', 'plos']) {
        await review.click('[data-format=' + key + ']');
        if (key === 'poster') {
          await review.click('#before');
          assert.match(await review.textContent('#width-label'), /36 × 27 in/);
          if (width === 320) await review.locator('#formats').screenshot({ path: path + '/small-aacr.png' });
          await review.click('#before');
          assert.match(await review.textContent('#width-label'), /48 × 36 in/);
        }
        if (!printTargets.get(key).ratio) await review.click('#before');
        assert.ok(await review.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (width === 320) await review.locator('#formats').screenshot({ path: path + '/small-' + key + '.png' });
      }
      await review.click('[data-pitch=familiar]');
      assert.equal(await review.locator('[data-warning]').count(), 16);
      await review.click('[data-format=nature]');
      await review.evaluate(() => window.scrollTo(0, 0));
    }
    assert.equal(headings.size, 4);
    await review.goto(url + '?pitch=__proto__&format=__proto__');
    assert.match(await review.textContent('#intro'), /Free to draw/);
    assert.equal(await review.getAttribute('[data-format=ijms]', 'aria-pressed'), 'true');
    const directory = 'artifacts/pitch-preview';
    savePitch(files, directory);
    await review.context().setOffline(true);
    await review.setViewportSize({ width: 1366, height: 768 });
    await review.goto(pathToFileURL(resolve(directory, 'index.html')).href + '?pitch=cost');
    await review.click('[data-pitch=column]');
    assert.match(await review.textContent('#intro'), /89 mm/);
    await review.click('[data-format=plos]');
    await review.click('#before');
    assert.equal(await review.locator('[data-warning]').count(), 16);
    verifyFile(await download(review, review.locator('#export-format')), 'plos', true);
    await review.click('.editor-view');
    await review.locator('#proofGraphic svg').first().waitFor();
    assert.equal(await review.locator('[data-issue=size]').count(), 16);
    assert.deepEqual(errors, []);
    console.log('Verified four pitches at five widths and the offline review copy including TIFF and editor warnings.');
  } finally {
    await review.close();
    server.close();
  }
}
