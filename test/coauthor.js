// Synthetic two-profile regression. Independent scientific review and
// observation of actual researchers remain separate release activities.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { practiceFiles, practiceImage } from '../scripts/practice.js';
import { chooseMenu, download, exported, html, proof } from './browser-actions.js';

const save = async (page) => JSON.parse((await download(page, page.locator('#save'))).text);
const setField = async (page, key, value) => {
  const field = page.locator('#properties [name=' + key + ']');
  await field.fill(value);
  await field.press('Tab');
};
const node = (page, panel, id) => page.locator('#sheet [data-panel=' + panel + '] [data-node=' + id + ']');
const privateData = /OldName|Draft comment|Working copy/;
const ready = async (page) => page.locator('#proofTotal').filter({ hasText: /warnings?/ }).waitFor();

async function author(page) {
  await page.click('#startBlank');
  await page.click('#title');
  await page.fill('#modal [name=title]', 'Working copy');
  await page.click('#modal .primary');
  await setField(page, 'title', 'Condition A');
  await chooseMenu(page, 'insert', 'Sketch a pathway');
  assert.equal(await page.inputValue('#modal [name=where]'), 'here');
  await page.fill('#sketchLines', 'OldName -> Relay -> Output');
  await page.click('#modal .primary');
  await page.click('#layers');
  await page.click('[data-layer=link]');
  await page.click('#inspect');
  await setField(page, 'note', 'Draft comment');
  const pixels = practiceImage();
  await page.setInputFiles('#photo', { name: 'sample.png', mimeType: 'image/png', buffer: pixels });
  await page.locator('#imageInfo').waitFor();
  await page.click('#panel');
  await page.fill('#modal [name=title]', 'Condition B');
  await page.click('#modal .primary');
  await page.click('#overview');
  const before = await save(page);
  assert.equal(before.panels[1].edges[0].note, 'Draft comment');
  await node(page, 'B', 'Relay').click();
  await page.check('#properties [name=phosphorylated]');
  const local = await save(page);
  assert.deepEqual(local.panels[0], before.panels[0]);
  assert.deepEqual(local.entities, before.entities);
  assert.equal(local.panels[1].nodes.find((n) => n.id === 'Relay').phosphorylated, true);
  await node(page, 'B', 'OldName').click();
  await setField(page, 'label', 'Signal');
  for (const p of ['A', 'B']) assert.equal(await node(page, p, 'OldName').textContent(), 'Signal');
  await chooseMenu(page, 'arrange', 'Panel layout');
  await page.selectOption('#modal [name=columns]', '1');
  for (const p of ['A', 'B']) await page.check('#modal [name=heading_' + p + ']');
  await page.click('#modal .primary');
  await chooseMenu(page, 'arrange', 'Figure legend');
  await page.check('#modal [name=visible]');
  await page.fill('#modal [name=legend_activates]', 'Stimulates');
  await page.click('#modal .primary');
  await proof(page);
  await page.click('[data-mm="89"]');
  await ready(page);
  assert.ok(await page.locator('[data-issue=size]').count() > 0);
  await page.click('#proofStyles');
  await page.click('#modal .primary');
  await ready(page);
  const covered = page.locator('[data-issue=labels]').filter({ hasText: 'May cover mark “P”' });
  assert.equal(await covered.count(), 1);
  await page.screenshot({ path: 'artifacts/qa/covered-badge.png' });
  await covered.locator('.proofTarget').click();
  await page.locator('#imageInfo').waitFor();
  await page.click('#back');
  await proof(page);
  await ready(page);
  assert.equal(await covered.count(), 0, 'An annotation on top of a plot should be allowed');
  await page.click('#cancel');
  await page.click('#undo');
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowUp');
  await proof(page);
  await ready(page);
  await page.screenshot({ path: 'artifacts/qa/author-proof.png' });
  assert.equal(await page.innerText('#proofTotal'), '0 warnings');
  assert.match(await page.innerText('#paperSize'), /323\.1 effective ppi/);
  const svg = await download(page, page.locator('#modal .primary'));
  assert.match(svg.text, /width="89mm"/);
  assert.equal((svg.text.match(/>Stimulates<\/text>/g) || []).length, 1);
  assert.equal((svg.text.match(/<image /g) || []).length, 2);
  assert.doesNotMatch(svg.text, /OldName|Draft comment|data-node/);
  writeFileSync('artifacts/qa/author-89.svg', svg.data);
  const original = await save(page);
  await (await exported(page, 'Share a clean copy')).click();
  await page.fill('#modal [name=title]', 'Two conditions');
  await page.check('#modal [name=includeImages]');
  const file = await download(page, page.locator('#modal .primary'));
  assert.doesNotMatch(file.text, privateData);
  assert.equal(Object.keys(JSON.parse(file.text).images).length, 1);
  assert.deepEqual(await save(page), original);
  return file;
}

async function recipient(page, file) {
  // Transfer the exact downloaded bytes. The recipient cannot depend on the
  // sender's storage, selection, clipboard, browser history or media cache.
  await page.setInputFiles('#file', { name: file.name, mimeType: 'application/json', buffer: file.data });
  await page.locator('#title').filter({ hasText: 'Two conditions' }).waitFor();
  assert.equal(await page.locator('#sheet image').count(), 2);
  const base = await save(page);
  const [a, b] = base.panels;
  const relay = base.entities.find((e) => e.label === 'Relay').id;
  const target = (p) => p.nodes.find((n) => n.entity === relay);
  assert.equal(target(a).phosphorylated, false);
  assert.equal(target(b).phosphorylated, true);
  const connection = b.edges.find((edge) => edge.to === target(b).id);
  const arrow = page.locator('#sheet [data-panel=B] [data-edge=' + connection.id + '] path').first();
  const d = await arrow.getAttribute('d');
  await node(page, 'B', target(b).id).click();
  await page.keyboard.press('Shift+ArrowDown');
  assert.notEqual(await arrow.getAttribute('d'), d);
  await setField(page, 'label', 'Relay 2');
  const revised = await save(page);
  assert.deepEqual(revised.panels[0], a);
  assert.equal(target(revised.panels[1]).y, target(b).y + 10);
  for (const p of [a, b]) assert.match(await node(page, p.id, target(p).id).textContent(), /Relay 2/);
  assert.doesNotMatch(JSON.stringify(revised), privateData);
  await page.screenshot({ path: 'artifacts/qa/recipient.png' });
}

export async function checkCoauthor(browser) {
  const errors = [];
  async function offline(run) {
    const page = await browser.newPage({ viewport: { width: 1360, height: 850 }, offline: true });
    page.setDefaultTimeout(5000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (req) => {
      if (!/^(file|data|blob):/.test(req.url())) errors.push(req.url().slice(0, 100));
    });
    try {
      await page.goto(html);
      assert.equal(await page.evaluate(() => localStorage.length), 0);
      return await run(page);
    } catch (error) {
      console.error('Coauthor workflow', errors, await page.textContent('#toast'));
      await page.screenshot({ path: 'artifacts/qa/coauthor-error.png' });
      throw error;
    } finally {
      await page.close();
    }
  }
  const file = await offline(author);
  await offline((page) => recipient(page, file));
  await offline(async (page) => {
    const kit = practiceFiles();
    const sample = new URL('./practice/two-conditions.motif.json', html);
    const packaged = process.argv[2] && existsSync(sample);
    if (packaged) {
      assert.equal(readFileSync(sample, 'utf8'), kit.project);
      assert.equal(readFileSync(new URL('trace.png', sample), 'base64'), kit.png);
      assert.equal(readFileSync(new URL('proof-89mm.svg', sample), 'utf8'), kit.proof);
    }
    await page.setInputFiles('#file', {
      name: 'two-conditions.motif.json', mimeType: 'application/json',
      buffer: packaged ? readFileSync(sample) : Buffer.from(kit.project),
    });
    await page.locator('#title').filter({ hasText: 'Two conditions' }).waitFor();
    await proof(page);
    await page.click('[data-mm="89"]');
    await ready(page);
    assert.equal(await page.innerText('#proofTotal'), '0 warnings');
    const svg = await download(page, page.locator('#modal .primary'));
    assert.equal(svg.text.trim(), kit.proof.trim());
  });
  assert.deepEqual(errors, []);
  console.log('Verified two fresh offline profiles, 89 mm handoff, linked edits, independent state and clean image round trip.');
}
