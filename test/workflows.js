import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { blank } from '../src/templates.js';
import { apply } from '../src/model.js';
import { planSketch } from '../src/sketch.js';

const html = pathToFileURL(resolve(process.argv[2] || '.', 'Motif.html')).href;

async function openProject(page, project) {
  await page.setInputFiles('#file', {
    name: 'project.motif.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(project)),
  });
  await page.waitForFunction((title) => document.getElementById('title').innerText === title, project.title);
}

async function download(page, button) {
  const received = page.waitForEvent('download');
  await button.click();
  const file = await received;
  const data = readFileSync(await file.path());
  return { name: file.suggestedFilename(), data, text: data.toString('utf8') };
}

async function exported(page, name) {
  await page.click('#export');
  return page.locator('#popover button').filter({ hasText: name });
}

function withImage() {
  const raw = blank('Working title');
  const sketch = planSketch(raw, { panel: 'A', source: 'InternalDraft42 -> B' });
  const key = 'a'.repeat(32);
  const image = new Resvg(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><circle cx="60" cy="40" r="30" fill="tomato"/></svg>',
  ).render().asPng();
  const f = apply(raw, [
    ...sketch.operations,
    { op: 'editEntity', id: 'InternalDraft42', changes: { label: 'Public label' } },
    { op: 'editEdge', panel: 'A', id: 'link', changes: { note: 'Private note' } },
    { op: 'addEntity', entity: { id: 'DeletedDraft', label: 'Unused title', shape: 'protein', color: 'teal' } },
    { op: 'addEntity', entity: { id: 'Photo', label: 'Hidden title', shape: 'image', color: 'teal', media: key } },
    { op: 'addNode', panel: 'A', node: { id: 'Photo', entity: 'Photo', x: 140, y: 100, w: 180, h: 120 } },
    { op: 'duplicatePanel', panel: 'A', id: 'HiddenPanel', title: 'Private comparison' },
  ]);
  return { ...f, images: { [key]: 'data:image/png;base64,' + image.toString('base64') } };
}

async function checkSharing(page) {
  const work = withImage();
  await openProject(page, work);
  for (const name of ['Editable SVG', 'Current panel SVG', 'Publication export']) {
    let button = await exported(page, name);
    if (name === 'Publication export') {
      await button.click();
      button = page.locator('#modal .primary');
    }
    const { text } = await download(page, button);
    assert.match(text, />Public label<\/text>/);
    assert.doesNotMatch(text, /InternalDraft42|Private note|HiddenPanel|data-node=|data-edge=/);
    assert.equal((text.match(/<image /g) || []).length, name === 'Current panel SVG' ? 1 : 2);
  }
  await (await exported(page, 'Share a clean copy')).click();
  await page.fill('#modal [name=title]', 'For coauthor');
  assert.equal(await page.textContent('#shareName'), 'For-coauthor-shared.motif.json');
  assert.equal(await page.locator('#shareImages img').count(), 1);
  await page.waitForFunction(() => document.querySelector('#sharePreview').naturalWidth > 0);
  await page.screenshot({ path: 'artifacts/qa/sharing.png' });
  const copy = await download(page, page.locator('#modal .primary'));
  assert.equal(copy.name, 'For-coauthor-shared.motif.json');
  assert.doesNotMatch(copy.text, /InternalDraft42|Private|Working title|DeletedDraft|Unused title|Hidden|base64/);
  assert.match(copy.text, /Image omitted/);
  await (await exported(page, 'Share a clean copy')).click();
  await page.check('#modal [name=includeNotes]');
  await page.check('#modal [name=includeImages]');
  assert.match(await page.textContent('#imageMessage'), /metadata/);
  const full = JSON.parse((await download(page, page.locator('#modal .primary'))).text);
  assert.equal(full.panels[1].edges[0].note, 'Private note');
  assert.deepEqual(Object.values(full.images), Object.values(work.images));
  assert.deepEqual(JSON.parse((await download(page, page.locator('#save'))).text), work);
  assert.equal(await page.innerText('#revision'), 'Revision 2');

  await openProject(page, JSON.parse(copy.text));
  const molecule = page.locator('#sheet [data-panel=A] [data-node=object1]');
  const arrow = page.locator('#sheet [data-panel=A] [data-edge=link1] path').first();
  const oldPath = await arrow.getAttribute('d');
  await molecule.click();
  await page.keyboard.press('ArrowDown');
  assert.notEqual(await arrow.getAttribute('d'), oldPath);
  const label = page.locator('#properties [name=label]');
  await label.fill('Coauthor label');
  await label.press('Tab');
  assert.equal(await page.locator('#sheet [data-node=object1] text').filter({ hasText: 'Coauthor label' }).count(), 2);
  console.log('Verified clean SVG downloads and reopened both linked panels from a clean project.');
}

export async function checkWorkflows(browser) {
  const page = await browser.newPage({ viewport: { width: 1300, height: 816 } });
  const errors = [];
  page.setDefaultTimeout(4500);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (req) => {
    if (!/^(file|data|blob):/.test(req.url())) errors.push(req.url().slice(0, 100));
  });
  try {
    await page.context().setOffline(true);
    await page.goto(html);
    await checkSharing(page);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
