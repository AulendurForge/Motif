import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { motifFigure, motifs } from '../src/motifs.js';
import { practiceFiles } from '../scripts/practice.js';
import { chooseMenu, exported, openProject } from './browser-actions.js';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  if (process.argv.includes('--record')) await (await import('./record.js')).recordDemo(browser);
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('request', (req) => {
    if (/^(https?|wss?):/.test(req.url())) errors.push(req.url());
  });
  await page.goto(new URL('../Motif.html', import.meta.url).href);
  const screen = async (name) => {
    await page.mouse.move(6, 6);
    await page.waitForTimeout(220);
    await page.screenshot({ path: 'docs/media/' + name + '.png' });
  };
  await screen('editor');
  await page.click('#startSketch');
  await screen('sketch');
  await page.fill('#sketchLines', 'EHD1 -- MICAL-L1 -- Syndapin 2');
  await page.check('#modal [name=illustrations]');
  await screen('illustrated-sketch');
  await page.click('#cancel');
  await page.locator('[data-node=mek]').click();
  await screen('editing');
  await page.click('#export');
  await page.locator('#popover button').filter({ hasText: 'Publication export' }).click();
  await page.selectOption('#modal [name=format]', 'png');
  await page.selectOption('#modal [name=dpi]', '600');
  await page.click('[data-mm="89"]');
  assert.equal(await page.locator('[data-issue="size"]').count(), 18);
  await screen('publication');
  await page.click('[data-mm="180"]');
  await page.selectOption('#modal [name=format]', 'pdf');
  await page.evaluate(() => {
    window.print = () => {};
  });
  await page.click('#modal .primary');
  await page.pdf({ path: 'examples/mapk.pdf', preferCSSPageSize: true, printBackground: true });
  await page.evaluate(() => {
    delete window.print;
  });
  await page.selectOption('#category', 'Cells & organelles');
  await page.click('#layers');
  await screen('library');
  await page.click('[data-tab=templates]');
  await page.click('#inspect');
  await screen('assemblies');
  await page.click('[data-tab=assets]');
  await page.selectOption('#category', '');
  await page.click('#assistant');
  await page.click('[data-preset="0"]');
  await screen('review');
  await page.goto(new URL('../Motif.html', import.meta.url).href);
  const fusion = motifFigure(motifs.find((m) => m.id === 'autophagy'));
  await page.setInputFiles('#file', {
    name: 'autophagy.motif.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(fusion)),
  });
  await page.click('#showCollection');
  await page.locator('[data-node=autophagosome]').click({ modifiers: ['Alt'] });
  await screen('cell-biology');
  await page.setInputFiles('#file', 'examples/cell-biology.motif.json');
  await page.waitForSelector('[data-node="mical-l1"]');
  await page.click('#export');
  await page.locator('#popover button').filter({ hasText: 'Publication export' }).click();
  await page.selectOption('#modal [name=format]', 'pdf');
  await page.fill('#modal [name=mm]', '210');
  await page.evaluate(() => {
    window.print = () => {};
  });
  await page.click('#modal .primary');
  await page.pdf({ path: 'examples/cell-biology.pdf', preferCSSPageSize: true, printBackground: true });
  await openProject(page, JSON.parse(practiceFiles().project));
  await page.locator('#sheet [data-panel=A] [data-node=Relay]').click();
  await screen('conditions');
  await chooseMenu(page, 'view', 'Compare panels');
  assert.equal(await page.locator('[data-difference]').count(), 1);
  await screen('compare');
  await page.click('#cancel');
  await (await exported(page, 'Share a clean copy')).click();
  await page.check('#modal [name=includeImages]');
  await screen('handoff');
  assert.deepEqual(errors, []);
  console.log('Verified standalone screenshots offline in Chrome.');
} finally {
  await browser.close();
}
