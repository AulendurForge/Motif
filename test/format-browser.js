import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { download, proof } from './browser-actions.js';
import { webStart } from '../src/web-start.js';
import { serve } from '../site/serve.js';
import { pitchFiles, savePitch } from '../site/preview.js';

function verifyFile(file, key, before) {
  const { name, data, text } = file;
  assert.ok(name.startsWith('Motif-cell-' + key + (before ? '-before.' : '.')));
  if (key === 'slide') {
    assert.ok(name.endsWith('.png'));
    assert.equal(data.readUInt32BE(0), 0x89504e47);
    assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [1920, 1080]);
    assert.ok(data.length > 30000);
  } else if (key === 'nature') {
    assert.ok(name.endsWith('.svg'));
    assert.match(text, /width="89mm"/);
    assert.ok(text.includes(before ? 'viewBox="0 0 960 540"' : 'viewBox="0 0 820 564"'));
    assert.equal((text.match(/<text /g) || []).length, 6);
    assert.doesNotMatch(text, /data-warning|fff1c9|data-node|data-panel|data-caption|proofHighlight/);
  } else {
    assert.ok(name.endsWith('.tiff'));
    assert.equal(data.readUInt32LE(0), 0x002a4949);
    assert.equal(data.readUInt32LE(18), 1559);
    assert.equal(data.readUInt32LE(30), before ? 877 : 901);
    assert.equal(data.readUInt32LE(data.readUInt32LE(126)), 300);
    assert.ok(data.length < 10000000 && data.length > 4000000);
    assert.ok(data.subarray(20000).includes(Buffer.from([230, 247, 245])), 'Cytoplasm fill in RGB export');
  }
}

export async function checkFormats(page, origin, path) {
  for (const [key, before, count] of [
    ['slide', false, 0], ['nature', false, 0], ['nature', true, 3],
    ['plos', true, 4], ['plos', false, 0],
  ]) {
    await page.goto(origin + '/');
    await page.setViewportSize({ width: 1440, height: 920 });
    const pick = page.locator('[data-format="' + key + '"]');
    await pick.press('Enter');
    assert.equal(await pick.getAttribute('aria-pressed'), 'true');
    if (before) await page.press('#before', 'Space');
    const hash = '#cell/' + key + (before ? '/before' : '');
    assert.equal(await page.locator('#edit-format').evaluate((a) => a.hash), hash);
    assert.equal(await page.locator('#formats [data-warning]').count(), count);
    if (before) assert.match(await page.textContent('#warning-list'), /Mitochondrion.*Lysosome.*Vesicle/);
    else assert.equal(await page.textContent('#warning-list'), '');
    const card = page.locator('#formats');
    await card.screenshot({ path: path + '/format-' + key + (before ? '-before' : '') + '.png' });
    await page.context().setOffline(true);
    try {
      const file = await download(page, page.locator('#export-format'));
      verifyFile(file, key, before);
    } finally {
      await page.context().setOffline(false);
    }
    await page.click('#edit-format');
    await page.locator('#sheet [data-node="nucleus"]').waitFor();
    const pending = page.waitForEvent('download');
    await page.click('#save');
    assert.deepEqual(JSON.parse(readFileSync(await (await pending).path(), 'utf8')), webStart(hash));
    if (key === 'slide') continue;
    await proof(page);
    assert.equal(await page.inputValue('#proof [name=journal]'), key);
    assert.equal(await page.inputValue('#proof [name=mm]'), key === 'nature' ? '89' : '132');
    assert.equal(await page.inputValue('#proof [name=format]'), key === 'nature' ? 'svg' : 'tiff');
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
      assert.equal(await page.locator('[data-issue=size]').count(), 4);
      await page.selectOption('#proof [name=dpi]', '600');
      assert.equal(await page.locator('[data-issue=file]').count(), 1);
      await page.click('[data-mm="183"]');
      assert.equal(await page.inputValue('#proof [name=journal]'), '');
      assert.ok(await page.isHidden('#proofGuide'));
    }
    await page.click('#cancel');
  }
  await page.goto(origin + '/');
  await page.click('.editor-view');
  await page.locator('#proofGraphic svg').first().waitFor();
  assert.equal(await page.locator('[data-issue=size]').count(), 3);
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
  assert.equal(await page.locator('[data-issue=size]').count(), 3);
  await page.click('#cancel');
  console.log('Verified five downloads, three layouts, matching publication warnings, enlargement and undo.');
}

export async function checkPitches(browser, path) {
  const files = await pitchFiles();
  const server = await serve(files);
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const review = await browser.newPage();
  const errors = [];
  review.on('pageerror', (error) => errors.push(error.message));
  try {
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
      for (const key of ['slide', 'nature', 'plos']) {
        await review.click('[data-format=' + key + ']');
        if (key !== 'slide') await review.click('#before');
        assert.ok(await review.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (width === 320) await review.locator('#formats').screenshot({ path: path + '/small-' + key + '.png' });
      }
      await review.click('[data-pitch=familiar]');
      assert.equal(await review.locator('[data-warning]').count(), 4);
      await review.click('[data-format=nature]');
      await review.evaluate(() => window.scrollTo(0, 0));
    }
    assert.equal(headings.size, 4);
    await review.goto(url + '?pitch=__proto__');
    assert.match(await review.textContent('#intro'), /Draw it like a slide/);
    const directory = 'artifacts/pitch-preview';
    savePitch(files, directory);
    await review.context().setOffline(true);
    await review.setViewportSize({ width: 1366, height: 768 });
    await review.goto(pathToFileURL(resolve(directory, 'index.html')).href);
    await review.click('[data-pitch=column]');
    assert.match(await review.textContent('#intro'), /89 mm/);
    await review.click('[data-format=plos]');
    await review.click('#before');
    assert.equal(await review.locator('[data-warning]').count(), 4);
    verifyFile(await download(review, review.locator('#export-format')), 'plos', true);
    await review.click('.editor-view');
    await review.locator('#proofGraphic svg').first().waitFor();
    assert.equal(await review.locator('[data-issue=size]').count(), 3);
    assert.deepEqual(errors, []);
    console.log('Verified four pitches at five widths and the offline review copy including TIFF and editor warnings.');
  } finally {
    await review.close();
    server.close();
  }
}
