import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { blank, signaling } from '../src/templates.js';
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

async function proof(page) {
  await (await exported(page, 'Publication export')).click();
  await page.locator('#proofGraphic svg').first().waitFor();
}

async function checkRecovery(page) {
  const work = withImage();
  work.title = 'Two-panel recovery';
  const status = page.locator('#sync');
  const renameInput = page.locator('#properties [name=label]');
  const editLabel = async (label) => {
    await page.locator('#sheet [data-panel=A] [data-node=InternalDraft42]').click();
    await renameInput.fill(label);
    await renameInput.press('Tab');
    await page.waitForFunction((label) => [...document.querySelectorAll('#sheet [data-node=InternalDraft42] text')]
      .every((t) => t.textContent === label), label);
  };
  const save = async () => JSON.parse((await download(page, page.locator('#save'))).text);
  const waitDraft = () => page.waitForFunction(() => document.getElementById('sync').innerText.startsWith('Draft saved'));
  const draft = page.locator('.recentCopy[data-kind=draft]');
  const point = page.locator('.recentCopy[data-kind=checkpoint]');
  const storageCount = () => page.evaluate(async () => {
    const db = (await indexedDB.databases()).find((d) => d.name.startsWith('motif-recovery-v1:'));
    if (!db) return [0, 0];
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(db.name);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const tx = req.result.transaction(['recent', 'projects']);
        const sizes = ['recent', 'projects'].map((n) => tx.objectStore(n).count());
        tx.oncomplete = () => {
          resolve(sizes.map((count) => count.result));
          req.result.close();
        };
      };
    });
  });
  await openProject(page, work);
  assert.match(await status.innerText(), /Session only/);
  await editLabel('Temporary change');
  assert.match(await status.innerText(), /Unsaved changes/);
  assert.deepEqual(await storageCount(), [0, 0]);
  await page.setInputFiles('#file', resolve(process.argv[2] || '.', 'examples', 'mapk.motif.json'));
  await page.locator('#replaceWarning').waitFor();
  await page.click('#cancel');
  assert.equal(await renameInput.inputValue(), 'Temporary change');
  await page.click('#undo');
  assert.doesNotMatch(await status.innerText(), /Unsaved changes/);
  assert.deepEqual(await save(), work);
  await status.click();
  assert.match(await page.textContent('#lastDownload'), /Last download requested/);
  await page.click('#enableRecovery');
  await draft.waitFor();
  await page.fill('#checkpoint', 'Before revision');
  await page.click('#checkpointSave');
  await point.waitFor();
  await page.click('#cancel');
  await editLabel('Latest revision');
  await waitDraft();
  assert.match(await status.innerText(), /File unsaved/);
  assert.deepEqual(await storageCount(), [2, 2]);
  page.once('dialog', (dialog) => dialog.accept());
  await page.reload();
  await page.waitForFunction(() => document.getElementById('sync').innerText.includes('Recovery on'));
  await page.locator('#startRecent').click();
  await point.waitFor();
  assert.match(await point.textContent(), /Before revision/);
  assert.match(await draft.textContent(), /File requested/);
  await page.waitForFunction(() => {
    const all = document.querySelectorAll('.recentCopy img');
    return all.length === 2 && [...all].every((img) => img.naturalWidth);
  });
  await page.screenshot({ path: 'artifacts/qa/recovery.png' });
  await draft.locator('.restore').click();
  await page.locator('#sheet [data-panel=HiddenPanel] image').waitFor();
  assert.equal(await page.locator('#sheet [data-node=InternalDraft42] text').first().textContent(), 'Latest revision');
  const expected = apply((({ images, ...f }) => f)(work), [
    { op: 'editEntity', id: 'InternalDraft42', changes: { label: 'Latest revision' } },
  ]);
  assert.deepEqual(await save(), { ...expected, images: work.images });
  await waitDraft();
  await editLabel('After the checkpoint');
  await waitDraft();
  await status.click();
  await point.locator('.restore').click();
  await page.locator('#replaceWarning').waitFor();
  await page.click('#modal .primary');
  assert.deepEqual(await save(), work);
  await waitDraft();
  assert.deepEqual(await storageCount(), [3, 3]);
  await status.click();
  page.once('dialog', (dialog) => dialog.accept());
  await point.locator('.forget').click();
  await point.waitFor({ state: 'detached' });
  assert.deepEqual(await storageCount(), [2, 2]);
  await page.click('#cancel');

  // Simulate an interrupted storage transaction. The open project and the
  // previous draft must both remain usable, with a direct download fallback.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const req = put.apply(this, args);
      if (this.name === 'projects') this.transaction.abort();
      return req;
    };
  });
  await editLabel('Keep this even on failure');
  await page.waitForFunction(() => document.getElementById('sync').innerText.includes('Draft failed'));
  await status.click();
  assert.match(await page.textContent('#recoveryMessage'), /Save copy/);
  const fallback = JSON.parse((await download(page, page.locator('#saveNow'))).text);
  assert.equal(fallback.entities[0].label, 'Keep this even on failure');
  assert.deepEqual(fallback.images, work.images);
  await page.locator('#disableRecovery').waitFor();
  page.once('dialog', (dialog) => dialog.accept());
  await page.click('#disableRecovery');
  await page.locator('#enableRecovery').waitFor();
  assert.deepEqual(await storageCount(), [0, 0]);
  await page.click('#cancel');
  await page.reload();
  assert.match(await status.innerText(), /Session only/);
  await page.evaluate(() => Object.defineProperty(window, 'indexedDB', {
    get() { throw new DOMException('Storage denied', 'SecurityError'); },
  }));
  await status.click();
  await page.click('#enableRecovery');
  await page.waitForFunction(() => document.getElementById('recoveryMessage').textContent.includes('Save copy'));
  await page.click('#cancel');
  assert.ok((await save()).entities.length > 1);
  await page.reload();
  console.log('Verified session-only privacy, reload and checkpoint recovery, image and note parity, forget, unsaved warnings, and blocked storage.');
}

async function checkWelcome(page) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.screenshot({ path: 'artifacts/qa/welcome.png' });
  for (const id of ['startSketch', 'startBlank', 'startTemplates', 'startOpen', 'explore'])
    assert.ok(await page.isVisible('#' + id));
  await page.click('#startSketch');
  assert.equal(await page.inputValue('#modal [name=where]'), 'figure');
  await page.fill('#sketchLines', 'RAS -> RAF -> MEK -> ERK\nInhibitor -| MEK');
  assert.match(await page.textContent('#sketchPreview'), /Pathway-sketch\.motif\.json/);
  assert.ok(await page.locator('#dialog').evaluate((d) => d.scrollHeight <= d.clientHeight + 1));
  await page.screenshot({ path: 'artifacts/qa/fresh-sketch.png' });
  await page.click('#modal .primary');
  assert.equal(await page.innerText('#title'), 'Pathway sketch');
  assert.equal(await page.locator('#pages [data-page]').count(), 1);
  assert.equal(await page.locator('#sheet [data-node]').count(), 5);
  assert.equal(await page.locator('#sheet [data-edge]').count(), 4);
  await proof(page);
  assert.equal(await page.textContent('#proofLabel'), 'Pathway sketch   /   A · Pathway');
  await page.click('#cancel');
  await page.click('[data-menu=file]');
  await page.locator('#popover button').filter({ hasText: 'New figure' }).click();
  await page.locator('#replaceWarning').waitFor();
  await page.click('#cancel');
  const saved = await download(page, page.locator('#save'));
  assert.equal(saved.name, 'Pathway-sketch.motif.json');
  assert.doesNotMatch(saved.text, /Reactome|MAPK signaling|Cytosol|rtk/);
  await page.click('#undo');
  assert.equal(await page.locator('#sheet [data-node=rtk]').count(), 1);
  await page.click('#startBlank');
  assert.equal(await page.locator('#sheet [data-node]').count(), 0);
  assert.equal(await page.textContent('#title'), 'Untitled figure');
  await page.click('#undo');
  await page.click('#startTemplates');
  await page.locator('#quickSketch').waitFor();
  await page.click('#explore');
  assert.equal(await page.isVisible('#welcome'), false);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: 'artifacts/qa/welcome-mobile.png' });
  await page.setViewportSize({ width: 1300, height: 816 });
  console.log('Verified laptop first sketch, standalone title, no demo material, protected new project and one-step undo.');
}

async function checkProof(page) {
  await proof(page);
  await page.click('[data-mm="89"]');
  const summary = page.locator('#paperSize');
  const warnings = (kind) => page.locator('[data-issue="' + kind + '"]');
  await page.screenshot({ path: 'artifacts/qa/publication.png' });
  assert.match(await summary.innerText(), /19 text elements · smallest 3.27 pt/);
  assert.equal(await warnings('size').count(), 18);
  assert.equal(await warnings('size').filter({ hasText: 'Mark · P' }).count(), 3);
  assert.equal(await warnings('size').filter({ hasText: 'Mark · GTP' }).count(), 1);
  await page.fill('#modal [name=size]', '3');
  assert.equal(await warnings('size').count(), 0);
  await page.fill('#modal [name=size]', '5');
  await page.selectOption('#proofVision', 'green');
  await page.screenshot({ path: 'artifacts/qa/green.png' });
  await page.selectOption('#proofVision', 'gray');
  await page.selectOption('#proofZoom', '1');
  const bounds = await page.locator('#proofGraphic').boundingBox();
  assert.ok(Math.abs(bounds.width - 89 * 96 / 25.4) < 0.1);
  await page.screenshot({ path: 'artifacts/qa/gray.png' });
  const colorSVG = (await download(page, page.locator('#modal .primary'))).text;
  assert.doesNotMatch(colorSVG, /proofContent|proofVision|proofHighlight|feColorMatrix/);
  assert.match(colorSVG, /width="89mm"/);
  await proof(page);
  assert.equal(await page.inputValue('#modal [name=mm]'), '89');
  await page.click('#proofStyles');
  await page.selectOption('#modal [name=font]', 'Georgia');
  assert.match(await page.textContent('#unitHint'), /22 drawing units/);
  await page.screenshot({ path: 'artifacts/qa/typography.png' });
  await page.click('#modal .primary');
  await page.locator('#proofGraphic svg').first().waitFor();
  await page.screenshot({ path: 'artifacts/qa/updated-text.png' });
  assert.equal(await warnings('size').count(), 0);
  await page.click('#cancel');
  assert.equal(await page.locator('#sheet [data-node=erk] [data-caption]').getAttribute('font-family'), 'Georgia');
  await page.click('#undo');
  await proof(page);
  assert.equal(await warnings('size').count(), 18);
  await page.selectOption('#modal [name=format]', 'png');
  await page.selectOption('#modal [name=dpi]', '1200');
  await page.fill('#modal [name=mm]', '600');
  assert.ok(await page.isDisabled('#modal .primary'));
  await page.click('#cancel');
  await proof(page);
  assert.equal(await page.inputValue('#modal [name=format]'), 'png');
  assert.equal(await page.inputValue('#modal [name=dpi]'), '1200');
  assert.ok(await page.isDisabled('#modal .primary'));
  await page.click('#cancel');

  const start = blank('Long captions');
  const plan = planSketch(start, { source: 'RAS → RAF → MEK → ERK\nInhibitor ⊣ MEK' });
  const long = apply(start, [
    ...plan.operations, { op: 'removePanel', panel: 'A' },
    { op: 'editEntity', id: 'ERK', changes: { label: 'ERK1/2 (dual phosphorylation)' } },
  ]);
  await openProject(page, long);
  assert.match(await page.innerText('#check'), /warning/);
  await page.click('#check');
  await page.locator('[data-clip]').filter({ hasText: 'ERK1/2' }).waitFor();
  await page.click('#layoutProof');
  assert.equal(await page.inputValue('#modal [name=format]'), 'svg');
  await page.click('[data-mm="89"]');
  const clipped = warnings('clip').filter({ hasText: 'ERK1/2' });
  await clipped.locator('.proofTarget').hover();
  await page.screenshot({ path: 'artifacts/qa/clipping.png' });
  assert.equal(await warnings('arrow').filter({ hasText: 'ERK1/2' }).count(), 1);
  await clipped.locator('.proofTarget').click();
  await page.locator('#sheet [data-controls=ERK]').waitFor();
  await proof(page);
  await clipped.locator('.proofFix').click();
  assert.equal(await clipped.count(), 0);
  await page.click('#cancel');
  const updated = JSON.parse((await download(page, page.locator('#save'))).text);
  const erk = (f) => f.panels[0].nodes.find((n) => n.id === 'ERK');
  assert.ok(erk(updated).labelX < 0);
  assert.deepEqual({ ...erk(updated), labelX: 0 }, erk(long));
  await page.click('#undo');
  assert.deepEqual(JSON.parse((await download(page, page.locator('#save'))).text), long);
  await proof(page);
  assert.equal(await clipped.count(), 1);
  await page.click('#cancel');
  console.log('Verified 18 small labels and marks, clip warning, arrow collision, undo and export limits.');
}

async function checkSearch(page) {
  await openProject(page, { ...signaling(), title: 'Find objects' });
  const query = page.locator('#search');
  const assets = () => page.locator('#assets [data-asset]').evaluateAll((rows) => rows.map((b) => b.dataset.asset));
  await query.fill('RAS');
  assert.deepEqual(await assets(), ['protein']);
  await page.locator('#projectHits button').filter({ hasText: 'RAS' }).first().click();
  await page.locator('#sheet [data-controls=ras]').waitFor();
  await query.fill('ERK1/2');
  await page.click('#namedProtein');
  assert.equal(await page.locator('#sheet [data-node=protein] [data-caption]').textContent(), 'ERK1/2');
  await page.click('#recentAssets');
  assert.equal((await assets())[0], 'protein');
  await page.hover('[data-asset=protein]');
  await page.click('[data-fav=protein]');
  await page.click('#starred');
  assert.ok((await assets()).includes('protein'));
  await page.click('#starred');
  await query.fill('RAF');
  assert.deepEqual(await assets(), ['kinase']);
  await page.click('#layers');
  const layers = () => page.locator('#layerRows [data-layer]:visible').evaluateAll((rows) => rows.map((b) => b.dataset.layer));
  const before = await layers();
  await page.fill('#layerSearch', 'activates');
  assert.equal((await layers()).length, 5);
  await page.click('#layerRows [data-layer=raf-mek]');
  await page.fill('#layerSearch', '');
  assert.deepEqual(await layers(), before);
  assert.equal(await page.locator('#layerRows [data-layer=raf-mek].active').count(), 1);
  await page.fill('#layerSearch', 'MEK');
  assert.deepEqual(await layers(), ['mek', 'raf-mek', 'mek-erk']);
  await page.hover('#sheet [data-node=mek]');
  assert.equal(await page.locator('#sheet [data-edge=raf-mek].upstream').count(), 1);
  assert.equal(await page.locator('#sheet [data-edge=mek-erk].downstream').count(), 1);
  assert.equal(await page.locator('#sheet .endpoint').count(), 2);
  await page.screenshot({ path: 'artifacts/qa/search.png' });
  // Activate export without moving the pointer off the highlighted molecule.
  const received = page.waitForEvent('download');
  await page.evaluate(() => {
    document.getElementById('export').click();
    [...document.querySelectorAll('#popover button')].find((b) => b.textContent.includes('Editable SVG')).click();
  });
  const svg = readFileSync(await (await received).path(), 'utf8');
  assert.doesNotMatch(svg, /class="[^"]*(?:upstream|downstream|endpoint)|drop-shadow/);
  await page.mouse.move(5, 5);
  assert.equal(await page.locator('#sheet :is(.endpoint,.upstream,.downstream)').count(), 0);
  await page.click('#layerRows [data-layer=mek]');
  await page.locator('#sheet [data-controls=mek]').waitFor();
  await page.click('#inspect');
  await query.fill('');
  const saved = await download(page, page.locator('#save'));
  assert.doesNotMatch(saved.text, /"(upstream|downstream|endpoint)":/);
  assert.equal(JSON.parse(saved.text).entities.find((a) => a.id === 'protein').label, 'ERK1/2');
  console.log('Verified project and asset search, labeled protein, favorites, recent, filtered layers and temporary link highlights.');
}

async function checkPlacement(page) {
  const save = async () => JSON.parse((await download(page, page.locator('#save'))).text);
  const count = async (n) => assert.equal(await page.locator('#sheet [data-node]').count(), n);
  await openProject(page, blank('Composing assemblies'));
  await page.click('[data-tab=templates]');
  await page.click('[data-assembly=autophagy]');
  const a = await save();
  await page.click('[data-assembly=cascade]');
  await count(7);
  assert.equal(await page.locator('#check.warn').count(), 0);
  assert.deepEqual((await save()).panels[0].nodes.slice(0, 4), a.panels[0].nodes);
  await page.screenshot({ path: 'artifacts/qa/assemblies.png' });
  await page.click('#undo');
  assert.deepEqual(await save(), a);
  await page.click('#pages button');
  await page.click('#fitContents');
  const fitted = await save();
  assert.ok(fitted.panels[0].width < 500 && fitted.panels[0].height < 360);
  await page.click('[data-assembly=cascade]');
  await page.locator('#assemblyPreview').waitFor();
  assert.equal(await page.inputValue('[name=destination]'), 'grow');
  await page.screenshot({ path: 'artifacts/qa/placement-preview.png' });
  await page.selectOption('[name=destination]', 'new');
  await page.click('#modal .primary');
  const next = await save();
  assert.deepEqual(next.panels[0], fitted.panels[0]);
  assert.equal(next.panels[1].nodes.length, 3);
  await page.click('#undo');
  assert.deepEqual(await save(), fitted);
  await page.click('#undo');
  assert.deepEqual(await save(), a);

  const start = blank('Continuation');
  const base = apply(start, planSketch(start, { source: 'A -> B', panel: 'A' }).operations);
  base.panels[0].nodes[1].locked = true;
  await openProject(page, base);
  await page.click('[data-tab=templates]');
  for (const reuse of [true, false]) {
    await page.click('#quickSketch');
    await page.fill('#sketchLines', 'B -> C');
    await page.selectOption('#modal [name=where]', 'here');
    assert.equal(await page.inputValue('#modal [name=continueFrom]'), '');
    if (reuse) await page.selectOption('#modal [name=continueFrom]', 'B');
    assert.match(await page.innerText('#continueLabel'), /Starting object/);
    if (reuse) await page.screenshot({ path: 'artifacts/qa/continuation.png' });
    await page.click('#modal .primary');
    await count(reuse ? 3 : 4);
    const result = (await save()).panels[0];
    assert.equal(result.edges.length, 2);
    assert.deepEqual(result.nodes.slice(0, 2), base.panels[0].nodes);
    assert.equal(result.edges.at(-1).from, reuse ? 'B' : 'B_2');
    await page.click('#undo');
    assert.deepEqual(await save(), base);
  }
  await page.click('[data-tab=assets]');
  const overlap = apply(base, [
    { op: 'setTitle', title: 'Overlapping labels' },
    { op: 'editNode', panel: 'A', id: 'A', changes: { labelX: 209 } },
  ]);
  await openProject(page, overlap);
  await page.click('#check');
  assert.equal(await page.locator('[data-overlap]').count(), 1);
  await page.click('#layoutProof');
  await page.locator('[data-issue=labels]').first().waitFor();
  await page.click('#cancel');
  console.log('Verified free placement, crowded panel previews, fit, locked continuation, separate copies, overlap warnings and Undo.');
}

async function checkPanels(page) {
  await openProject(page, { ...signaling(), title: 'Compare conditions' });
  await page.click('#panel');
  await page.fill('#modal [name=title]', 'Condition B');
  await page.click('#modal .primary');
  await page.click('#overview');
  const target = (id) => page.locator('#sheet [data-panel=' + id + '] [data-node=erk]');
  const edit = async (name, value) => {
    const input = page.locator('#properties [name=' + name + ']');
    await input.fill(value);
    await input.press('Tab');
  };
  const save = async () => JSON.parse((await download(page, page.locator('#save'))).text);
  const menu = async (name, item) => {
    await page.click('[data-menu=' + name + ']');
    await page.locator('#popover button').filter({ hasText: item }).click();
  };
  await target('B').click();
  await page.hover('#linkedGroup');
  assert.equal(await page.locator('#sheet .relatedCopy').count(), 2);
  await page.screenshot({ path: 'artifacts/qa/linked.png' });
  await edit('label', 'ERK1/2');
  await page.click('#linkedGroup [data-color=coral]');
  await page.uncheck('#properties [name=phosphorylated]');
  assert.equal(await target('A').locator('[data-caption]').textContent(), 'ERK1/2');
  assert.match(await target('A').textContent(), /P/);
  assert.doesNotMatch(await target('B').textContent(), /P/);
  await edit('labelOverride', 'Temporary');
  await page.click('#resetCopy');
  assert.equal(await target('B').textContent(), 'ERK1/2');
  await edit('labelOverride', 'ERK unmarked');
  await page.click('#syncCopies');
  await page.check('#modal [name=syncPosition0]');
  await page.check('#modal [name=syncStyle0]');
  await page.click('#modal .primary');
  await edit('x', '462');
  await page.locator('#properties [name=fill]').evaluate((i) => {
    i.value = '#f499a4'; i.dispatchEvent(new Event('change', { bubbles: true }));
  });
  const doc = await save();
  for (const p of doc.panels) {
    const n = p.nodes.find((a) => a.id === 'erk');
    assert.equal(n.x, 462);
    assert.equal(n.fill, '#f499a4');
  }
  await menu('view', 'Compare panels');
  assert.equal(await page.textContent('#differenceCount'), '2 differences');
  await page.screenshot({ path: 'artifacts/qa/comparison.png' });
  await page.locator('[data-difference]').filter({ hasText: 'State' }).click();
  assert.ok(await target('B').isVisible());
  await page.click('#unlinkCopy');
  await page.click('#modal .primary');
  assert.equal(await page.locator('#linkedGroup').count(), 0);
  await page.click('#undo');
  await page.locator('#pages [data-page=B]').dragTo(page.locator('#pages [data-page=A]'));
  assert.equal(await page.locator('#pages [data-page]').first().getAttribute('data-page'), 'B');
  await menu('arrange', 'Panel layout');
  await page.selectOption('#modal [name=columns]', '1');
  await page.fill('#modal [name=gap]', '42');
  await page.selectOption('#modal [name=letters]', 'lower');
  await page.check('#modal [name=heading_A]');
  await page.check('#modal [name=heading_B]');
  await page.screenshot({ path: 'artifacts/qa/panel-layout.png' });
  await page.click('#modal .primary');
  assert.equal(await page.locator('#sheet [data-title=B] text').first().textContent(), 'a');
  await menu('arrange', 'Figure legend');
  await page.check('#modal [name=visible]');
  await page.fill('#modal [name=legend_activates]', 'Stimulates');
  await page.click('#modal .primary');
  const svg = await download(page, await exported(page, 'Editable SVG'));
  assert.equal((svg.text.match(/>Stimulates<\/text>/g) || []).length, 1);
  assert.doesNotMatch(svg.text, />Activation<\/text>/);
  assert.match(svg.text, /viewBox="0 0 1132 1588"/);
  assert.equal((await save()).panels[0].id, 'B');
  console.log('Verified linked scopes, sync, local states, compare, unlink, draggable panel order and a single custom legend.');
}

async function checkHandoff(page) {
  const work = { ...withImage(), title: 'Citation demo' };
  await openProject(page, work);
  await page.click('#layers');
  await page.click('[data-layer=link]');
  await page.click('#inspect');
  await page.click('#editSources');
  await page.fill('#sourceEntries input', 'missing');
  await page.click('#modal .primary');
  assert.match(await page.innerText('#modal .error'), /DOI/);
  await page.fill('#sourceEntries input', 'PMID: 8413257');
  await page.fill('#sourceEntries textarea', 'Source selected for the test');
  await page.click('#addReference');
  await page.locator('#sourceEntries input').last().fill('https://example.org/not-selected');
  await page.locator('#sourceEntries textarea').last().fill('Omitted source');
  await page.check('#modal [name=proposed]');
  await page.screenshot({ path: 'artifacts/qa/sources.png' });
  await page.click('#modal .primary');
  assert.equal(await page.locator('#properties [name=proposed]').isChecked(), true);
  const full = await download(page, page.locator('#save'));
  assert.ok(full.text.includes('Private note') && full.text.includes('Omitted source'));
  const review = async () => {
    await (await exported(page, 'References & package')).click();
    assert.equal(await page.textContent('#sourceCount'), '0 of 2 sources');
    assert.equal(await page.isChecked('#modal [name=includeImages]'), false);
  };
  await review();
  await page.selectOption('#modal [name=output]', 'csv');
  assert.ok(await page.isDisabled('#modal .primary'));
  await page.click('#chooseAll');
  assert.equal(await page.textContent('#sourceCount'), '2 of 2 sources');
  await page.click('#chooseNone');
  await page.locator('[data-reference]').first().check();
  const table = await download(page, page.locator('#modal .primary'));
  assert.match(table.text, /8413257/);
  assert.doesNotMatch(table.text, /Omitted|Private|InternalDraft/);
  await review();
  await page.fill('#modal [name=title]', 'Ready for review');
  await page.fill('#modal [name=mm]', '89');
  await page.locator('[data-reference]').first().check();
  await page.screenshot({ path: 'artifacts/qa/package.png' });
  const bundle = await download(page, page.locator('#modal .primary'));
  assert.equal(bundle.name, 'Ready-for-review-package.zip');
  writeFileSync('artifacts/qa/handoff.zip', bundle.data);
  assert.doesNotMatch(bundle.text, /Citation demo|Omitted|not-selected|InternalDraft|HiddenPanel|Private note|base64/);
  assert.ok(bundle.text.includes(table.text));
  const start = 30 + bundle.data.readUInt16LE(26);
  const project = JSON.parse(bundle.data.subarray(start, start + bundle.data.readUInt32LE(22)).toString());
  await openProject(page, project);
  assert.equal(project.panels[0].edges[0].sources.length, 1);
  assert.ok(project.panels[0].edges[0].proposed);
  assert.equal(project.panels[0].edges[0].note, '');
  assert.equal(await page.locator('#sheet image').count(), 0);
  await page.click('#layers');
  await page.click('[data-layer=link1]');
  await page.click('#inspect');
  await page.click('#editSources');
  assert.equal(await page.inputValue('#sourceEntries input'), 'PMID: 8413257');
  await page.click('#cancel');
  console.log('Verified source review, CSV and private-note-free package with the selected evidence and offline reopen.');
}

async function chooseMenu(page, name, item) {
  await page.click('[data-menu=' + name + ']');
  await page.locator('#popover button').filter({ hasText: item }).click();
}
async function checkEditingTools(page) {
  const f = apply(blank('Editing tools'), [
    ...['One', 'Two', 'Three'].map((label, i) => ({
      op: 'placeAsset', panel: 'A', id: 'n' + i, x: 200 + i * 220, y: 245 + i * 80, w: 100, h: 60,
      asset: 'protein', label,
    })),
    { op: 'editNode', panel: 'A', id: 'n0', changes: { fill: '#123abc', fontSize: 23 } },
    { op: 'editNode', panel: 'A', id: 'n1', changes: { locked: true, phosphorylated: true } },
  ]);
  await openProject(page, f);
  const node = (id) => page.locator('#sheet [data-node=' + id + ']');
  const saved = async () => JSON.parse((await download(page, page.locator('#save'))).text);
  const original = await saved();
  await node('n0').click();
  await page.click('#dismissTip');
  assert.equal(await page.isVisible('#editTip'), false);
  await chooseMenu(page, 'help', 'Show editing tips');
  assert.equal(await page.isVisible('#editTip'), true);
  await page.keyboard.press('?');
  await page.fill('#keySearch', 'formatting');
  assert.equal(await page.locator('#keyList > div:visible').count(), 2);
  assert.match(await page.innerText('#keyList'), /Command \+ Option|Ctrl \+ Alt/);
  await page.keyboard.press('Escape');
  assert.equal(await page.inputValue('#keySearch'), '');
  await page.keyboard.press('Escape');
  await chooseMenu(page, 'edit', 'Copy formatting');
  await node('n1').click();
  assert.match(await page.innerText('#editTip'), /locked/);
  await node('n2').click({ modifiers: ['Shift'] });
  await page.keyboard.press('Control+Alt+v');
  const updated = await saved();
  assert.deepEqual(updated.entities, original.entities);
  for (const [i, n] of updated.panels[0].nodes.entries()) {
    assert.equal(n.fill, '#123abc');
    assert.equal(n.fontSize, 23);
    for (const prop of ['x', 'y', 'w', 'h', 'locked', 'phosphorylated'])
      assert.equal(n[prop], original.panels[0].nodes[i][prop]);
  }
  await page.click('#undo');
  assert.deepEqual(await saved(), original);
  await page.keyboard.press('Control+a');
  await chooseMenu(page, 'arrange', 'Spacing and alignment');
  assert.equal(await page.inputValue('#modal [name=reference]'), 'n1');
  await page.fill('#modal [name=gap]', '500');
  assert.ok(await page.isDisabled('#modal .primary'));
  await page.fill('#modal [name=gap]', '32');
  await page.screenshot({ path: 'artifacts/qa/spacing.png' });
  await page.click('#modal .primary');
  assert.deepEqual((await saved()).panels[0].nodes.map((n) => [n.x, n.y]), [[288, 325], [420, 325], [552, 325]]);
  await page.click('#undo');
  assert.deepEqual(await saved(), original);
  await node('n1').click();
  await page.click('#plus');
  const position = () => page.locator('#canvas').evaluate((e) =>
    [e.scrollLeft, e.scrollTop, document.getElementById('sheet').offsetWidth]);
  const previous = await position();
  await page.keyboard.press('z');
  assert.ok((await position())[2] > previous[2]);
  const box = await node('n1').boundingBox(), area = await page.locator('#canvas').boundingBox();
  assert.ok(box.x >= area.x && box.y >= area.y && box.x + box.width <= area.x + area.width &&
    box.y + box.height <= area.y + area.height);
  await page.keyboard.press('Shift+z');
  assert.deepEqual(await position(), previous);
  assert.deepEqual(await saved(), original);
  console.log('Verified searchable help, contextual tips, format transfer, locked reference, layout undo and view return.');
}

async function checkPalettes(page) {
  await openProject(page, { ...signaling(), title: 'Private title' });
  const color = '#ae14cc';
  await page.locator('#sheet [data-node=erk]').first().click();
  await page.locator('#properties [name=fill]').fill(color);
  await page.click('#labPalettes');
  await page.click('#recentColors [data-hex="' + color + '"]');
  await page.click('#addColor');
  await page.fill('#palettes [name=hex]', '#334455');
  await page.click('#addColor');
  await page.fill('#palettes [name=paletteName]', 'Conditions');
  await page.click('#savePalette');
  assert.match(await page.innerText('#paletteNote'), /Saved/);
  const file = await download(page, page.locator('#downloadPalette'));
  assert.equal(file.name, 'Conditions.motif-palette.json');
  assert.deepEqual(JSON.parse(file.text), { version: 1, name: 'Conditions', colors: [color, '#334455'] });
  await page.screenshot({ path: 'artifacts/qa/palette.png' });
  await page.click('#cancel');
  await download(page, page.locator('#save'));
  await page.reload();
  const figure = apply(blank('Separate figure'), planSketch(blank(), { panel: 'A', source: 'X -> Y' }).operations);
  await openProject(page, figure);
  await page.keyboard.press('Control+a');
  await chooseMenu(page, 'edit', 'Lab palettes');
  assert.equal(await page.inputValue('#savedPalettes'), 'Conditions');
  assert.equal(await page.locator('#recentColors').count(), 0);
  await page.click('#paletteChips [data-hex="' + color + '"]');
  await page.click('#modal .primary');
  const changed = JSON.parse((await download(page, page.locator('#save'))).text);
  assert.deepEqual(changed.panels[0].nodes.map((n) => n.fill), [color, color]);
  await page.click('#undo');
  assert.deepEqual(JSON.parse((await download(page, page.locator('#save'))).text).panels, figure.panels);
  await page.click('#labPalettes');
  page.once('dialog', (dialog) => dialog.accept());
  await page.click('#removePalette');
  assert.equal(await page.locator('#savedPalettes option').count(), 1);
  await page.setInputFiles('#paletteFile', { name: 'project.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(figure)) });
  await page.locator('#modal .error').filter({ hasText: /Motif palette/ }).waitFor();
  await page.setInputFiles('#paletteFile', { name: file.name, mimeType: 'application/json', buffer: file.data });
  await page.locator('#paletteChips [data-hex="#334455"]').waitFor();
  assert.equal(await page.inputValue('#palettes [name=paletteName]'), 'Conditions');
  assert.equal(await page.locator('#savedPalettes option').count(), 1);
  await page.click('#cancel');
  await page.evaluate(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Storage denied', 'SecurityError'); },
  }));
  await page.click('#labPalettes');
  assert.match(await page.innerText('#paletteNote'), /Cannot open/);
  await page.setInputFiles('#paletteFile', { name: file.name, mimeType: 'application/json', buffer: file.data });
  await page.locator('#paletteChips [data-hex="#334455"]').waitFor();
  assert.ok(await page.isDisabled('#savePalette'));
  assert.deepEqual((await download(page, page.locator('#downloadPalette'))).text, file.text);
  await page.click('#cancel');
  await page.reload();
  console.log('Verified tab-only recent colors, named palette persistence, portable import, rejection, deletion and Undo.');
}

async function checkAssemblyShelf(page) {
  const project = withImage();
  project.panels[0].edges[0].sources = [{ ref: 'PMID: 8413257', description: 'Source text' }];
  await openProject(page, project);
  await page.locator('#sheet [data-panel=A] [data-node=Photo]').click();
  await page.keyboard.press('Control+a');
  await chooseMenu(page, 'file', 'Save to my assemblies');
  assert.match(await page.innerText('#modal'), /Includes original images/);
  assert.ok(!await page.isChecked('#modal [name=includeSources]'));
  await page.fill('[name=assemblyName]', 'Example group');
  await page.click('#modal .primary');
  await page.locator('#shelfList .recentCopy').waitFor();
  assert.match(await page.innerText('#shelfNotice'), /Saved/);
  assert.ok(await page.locator('#shelfList img').evaluate((img) => img.decode().then(() => img.naturalWidth === 300)));
  const file = await download(page, page.locator('.shelfDownload'));
  assert.equal(file.name, 'Example-group.motif.json');
  assert.doesNotMatch(file.text, /Private note|Working title|InternalDraft42|Source text|8413257|HiddenPanel/);
  assert.deepEqual(Object.values(JSON.parse(file.text).images), Object.values(project.images));
  await page.click('#cancel');
  await page.reload();
  await openProject(page, { ...blank('New destination'), panels: [{ ...blank().panels[0], width: 1800, height: 1100 }] });
  await page.click('[data-tab=templates]');
  await page.click('#myAssemblies');
  await page.locator('.shelfInsert').waitFor();
  await page.fill('#shelfSearch', 'missing');
  assert.match(await page.innerText('#shelfList'), /No assemblies/);
  await page.fill('#shelfSearch', 'public group');
  await page.screenshot({ path: 'artifacts/qa/shelf.png' });
  await page.click('.shelfInsert');
  await chooseMenu(page, 'insert', 'My assemblies');
  await page.click('.shelfInsert');
  const save = async () => JSON.parse((await download(page, page.locator('#save'))).text);
  const saved = await save(), { nodes, edges } = saved.panels[0];
  assert.equal(nodes.length, 6);
  assert.equal(edges.length, 2);
  assert.equal(new Set(nodes.map((n) => n.entity)).size, 6);
  assert.equal(new Set(nodes.map((n) => n.group)).size, 2);
  assert.deepEqual(Object.values(saved.images), Object.values(project.images));
  for (const [i, edge] of edges.entries()) {
    const group = nodes.slice(3 * i, 3 * i + 3);
    assert.equal(edge.from, group[0].id);
    assert.equal(edge.to, group[1].id);
    assert.equal(edge.note, '');
    assert.equal(edge.sources, undefined);
    assert.equal(new Set(group.map((n) => n.group)).size, 1);
  }
  await page.click('#undo');
  assert.deepEqual((await save()).panels[0].nodes, nodes.slice(0, 3));
  await page.click('#redo');
  await chooseMenu(page, 'insert', 'My assemblies');
  page.once('dialog', (dialog) => dialog.accept());
  await page.click('.shelfRemove');
  await page.locator('#shelfList').filter({ hasText: /No saved assemblies/ }).waitFor();
  await page.click('#cancel');
  assert.deepEqual(await save(), saved);
  await page.reload();
  await page.evaluate(() => Object.defineProperty(window, 'indexedDB', {
    get() { throw new DOMException('Storage denied', 'SecurityError'); },
  }));
  await chooseMenu(page, 'insert', 'My assemblies');
  await page.locator('#modal .error').filter({ hasText: /Save selection/ }).waitFor();
  await page.click('#cancel');
  await page.reload();
  console.log('Verified private shelf, image thumbnail, search by label, cross-project insertion, independent groups and deletion.');
}

async function checkPlot(page) {
  const plot = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 400 240">
    <metadata>Private source filename</metadata>
    <defs>
      <clipPath id="private-plot"><rect x="0" y="0" width="320" height="150"/></clipPath>
      <circle id="point" cx="0" cy="0" r="5" fill="#257b81"/>
    </defs>
    <rect width="400" height="240" fill="white"/>
    <g transform="translate(45 32)" font-family="Arial" font-size="16">
      <path d="M0 0V150H320" stroke="#233746" fill="none" stroke-width="2"/>
      <g clip-path="url(#private-plot)">
        <polyline points="0,130 85,95 185,120 240,53 380,22" style="fill:none;stroke:#24727c;stroke-width:4"/>
        <use x="240" y="53" xlink:href="#point"/>
      </g>
      <text x="150" y="185" text-anchor="middle">Time</text>
      <text transform="translate(-14 75) rotate(-90)" text-anchor="middle">Signal</text>
    </g>
  </svg>`;
  const file = (s) => ({ name: 'plot.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(s) });
  const save = async () => JSON.parse((await download(page, page.locator('#save'))).text);
  await openProject(page, blank('Vector plot'));
  await page.setInputFiles('#photo', file(plot.replace('</svg>', '<foreignObject/></svg>')));
  await page.waitForFunction(() => document.getElementById('toast').innerText.includes('embedded'));
  assert.equal(await page.locator('#sheet [data-node]').count(), 0);
  await page.setInputFiles('#photo', file(plot));
  await page.locator('#modal .plotPreview').waitFor();
  assert.match(await page.textContent('#modal'), /2 editable text elements/);
  await page.screenshot({ path: 'artifacts/qa/plot-import.png' });
  await page.click('#modal .primary');
  const node = page.locator('#sheet [data-node=image]');
  assert.equal(await node.locator('text').count(), 2);
  await node.locator('text').filter({ hasText: 'Time' }).dblclick();
  assert.equal(await page.inputValue('#plotText'), 'Time');
  await page.fill('#plotText', 'Elapsed time (min)');
  await page.click('#modal .primary');
  assert.match(await node.textContent(), /Elapsed time/);
  const saved = await save();
  assert.doesNotMatch(JSON.stringify(saved), /Private source|private-plot|<svg/);
  await page.click('#undo');
  assert.doesNotMatch(await node.textContent(), /Elapsed/);
  await page.click('#redo');
  assert.deepEqual(await save(), saved);
  saved.title = 'Reopened vector plot';
  await openProject(page, saved);
  assert.match(await node.textContent(), /Elapsed time/);
  await node.click();
  await page.click('#editPlot');
  await page.screenshot({ path: 'artifacts/qa/plot-edit.png' });
  await page.click('#cancel');
  const svg = await download(page, await exported(page, 'Editable SVG'));
  assert.match(svg.text, /Elapsed time \(min\)<\/text>/);
  assert.doesNotMatch(svg.text, /data-plot|<image|Private source|private-plot/);
  writeFileSync('artifacts/qa/plot.svg', svg.data);
  await proof(page);
  await page.click('[data-mm="89"]');
  await page.selectOption('#modal [name=format]', 'pdf');
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#modal .primary');
  assert.ok(await page.evaluate(() => {
    const clips = [...document.querySelectorAll('#printPage [clip-path]')];
    return clips.length >= 4 && clips.every((el) => {
      const id = el.getAttribute('clip-path').slice(5, -1);
      return document.getElementById(id)?.closest('#printPage');
    });
  }), 'Every print clip path resolves within the print page');
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  writeFileSync('artifacts/qa/plot-89.pdf', pdf);
  assert.doesNotMatch(pdf.toString('latin1'), /\/Subtype\s*\/Image\b/);
  await page.evaluate(() => { delete window.print; });
  console.log('Verified SVG plot import, editable text, Undo, reopening, metadata removal and vector PDF.');
}

async function checkImages(page) {
  const initial = apply(blank('Image editing', 480, 300), [{
    op: 'placeAsset', panel: 'A', id: 'title', asset: 'text', label: 'Signal', x: 75, y: 20, w: 100, h: 25,
  }]);
  await openProject(page, initial);
  const file = (color) => ({
    name: 'plot.png', mimeType: 'image/png',
    buffer: new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120">
      <rect width="240" height="120" fill="${color}"/><circle cx="120" cy="60" r="24" fill="#fde181"/></svg>`).render().asPng(),
  });
  const save = async () => JSON.parse((await download(page, page.locator('#save'))).text);
  const input = (name) => page.locator('#properties [name=' + name + ']');
  const set = async (name, value) => {
    await input(name).fill(String(value));
    await input(name).press('Tab');
  };
  const image = page.locator('#sheet [data-node=image]');
  await page.setInputFiles('#photo', file('#274a84'));
  await page.locator('#imageInfo').waitFor();
  assert.equal(await input('keepRatio').isChecked(), true);
  await input('keepRatio').uncheck();
  await set('w', 320);
  assert.equal(await input('h').inputValue(), '120');
  await input('keepRatio').check();
  assert.equal(await input('h').inputValue(), '160');
  await set('w', 480);
  assert.equal(await input('h').inputValue(), '240');
  await proof(page);
  await page.click('[data-mm="120"]');
  await page.selectOption('#modal [name=format]', 'tiff');
  await page.locator('[data-issue=image]').first().waitFor();
  for (const dpi of ['150', '600']) {
    await page.selectOption('#modal [name=dpi]', dpi);
    assert.match(await page.locator('[data-issue=image]').first().innerText(), /50.8 effective ppi/);
    assert.match(await page.textContent('#paperSize'), /50.8 effective ppi/);
  }
  await page.screenshot({ path: 'artifacts/qa/image-detail.png' });
  const tiff = await download(page, page.locator('#modal .primary'));
  writeFileSync('artifacts/qa/image-120.tiff', tiff.data);
  assert.match(tiff.name, /120mm-600dpi.tiff/);
  assert.equal(tiff.data.readUInt32LE(18), 2835);
  assert.equal(tiff.data.readUInt32LE(30), 1772);
  await page.click('#cropPhoto');
  await page.fill('#modal [name=left]', '60');
  assert.equal(await page.isDisabled('#modal .primary'), true);
  await page.fill('#modal [name=width]', '180');
  await page.screenshot({ path: 'artifacts/qa/cropping.png' });
  await page.click('#modal .primary');
  assert.equal(await input('w').inputValue(), '360');
  assert.equal(await input('x').inputValue(), '300');
  await page.click('#scaleBar');
  assert.equal(await page.isDisabled('#modal .primary'), true);
  await page.fill('#modal [name=pixelSize]', '0.5');
  await page.fill('#modal [name=length]', '10');
  await page.screenshot({ path: 'artifacts/qa/calibration.png' });
  assert.match(await page.textContent('#barInfo'), /20.00 source pixels/);
  await page.click('#modal .primary');
  const scale = image.locator('[data-scale-bar] rect').last();
  assert.equal(await scale.getAttribute('width'), '40');
  await set('w', 180);
  assert.equal(await scale.getAttribute('width'), '20');
  assert.equal(await image.locator('[data-scale-bar] text').textContent(), '10 µm');
  const saved = await save();
  saved.title = 'Reopened image';
  await openProject(page, saved);
  await image.click();
  assert.equal(await scale.getAttribute('width'), '20');
  const svg = await download(page, await exported(page, 'Editable SVG'));
  assert.match(svg.text, /10 µm/);
  assert.ok(svg.text.includes(Object.values(saved.images)[0]));
  assert.doesNotMatch(svg.text, /data-scale-bar/);
  await page.click('#cropPhoto');
  await page.click('#restoreCrop');
  await page.click('#modal .primary');
  assert.equal(await input('w').inputValue(), '240');
  await page.click('#undo');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#replaceArt')]);
  await chooser.setFiles(file('#549378'));
  await page.click('#modal .primary');
  const next = await save(), node = next.panels[0].nodes[1];
  assert.deepEqual(next.panels[0].nodes[0], initial.panels[0].nodes[0]);
  assert.deepEqual([node.x, node.y, node.w, node.h], [300, 150, 180, 90]);
  assert.ok(!node.bar && !node.crop);
  assert.equal(Object.keys(next.images).length, 1);
  assert.notDeepEqual(next.images, saved.images);
  await page.click('#undo');
  assert.deepEqual(await save(), saved);
  console.log('Verified image locking, cropping, explicit calibration, 50.8 ppi at two output resolutions, TIFF and replace in place.');
}

async function checkClipboard(page) {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { write: async ([item]) => {
        const blob = await item.getType('image/png');
        const bitmap = await createImageBitmap(blob);
        window.copied = [bitmap.width, bitmap.height, blob.type, blob.size];
        bitmap.close();
      } },
    });
  });
  for (const [option, size] of [['Copy figure', [6708, 2478]], ['Copy current panel', [3240, 2322]]]) {
    await page.evaluate(() => { window.copied = null; });
    await (await exported(page, option)).click();
    await page.waitForFunction(() => !!window.copied);
    const result = await page.evaluate(() => window.copied);
    assert.deepEqual(result.slice(0, 3), [...size, 'image/png']);
    assert.ok(result[3] > 1000);
  }
  await page.evaluate(() => { navigator.clipboard.write = () => Promise.reject(new Error('Blocked')); });
  await (await exported(page, 'Copy current panel')).click();
  assert.match(await page.locator('#modal .primary').innerText(), /Download PNG/);
  const fallback = await download(page, page.locator('#modal .primary'));
  assert.equal(fallback.data.readUInt32BE(16), 3240);
  await page.evaluate(() => { delete navigator.clipboard; delete window.copied; });
  console.log('Verified both clipboard scopes and denied-access PNG download with a test clipboard.');
}

async function checkSizes(page) {
  const image = withImage();
  image.title = 'Output sizes';
  image.legend = true;
  image.panels[0].header = true;
  image.panels[0].nodes[0].textColor = '#eeeeee';
  image.panels[0].edges[0].lineWidth = 0.5;
  await openProject(page, image);
  for (const scope of ['panel', 'all']) {
    const viewWidth = scope === 'panel' ? 1080 : 2236;
    const viewHeight = scope === 'panel' ? 774 : 826;
    const width = 89, height = width * viewHeight / viewWidth;
    for (const format of ['svg', 'png', 'pdf']) {
      await proof(page);
      assert.equal(await page.inputValue('#modal [name=scope]'), 'all');
      await page.selectOption('#modal [name=scope]', scope);
      await page.click('[data-mm="89"]');
      await page.selectOption('#modal [name=format]', format);
      await page.fill('#modal [name=ppi]', '500');
      await page.locator('[data-issue=image]').first().waitFor();
      assert.equal(await page.locator('[data-issue=image]').count(), scope === 'all' ? 2 : 1);
      assert.ok(await page.locator('[data-issue=line]').count());
      assert.ok(await page.locator('[data-issue=contrast]').count());
      assert.ok(await page.locator('[data-issue=size]').filter({ hasText: 'Heading' }).count());
      assert.ok(await page.locator('[data-issue=size]').filter({ hasText: 'Legend' }).count());
      const path = 'artifacts/qa/' + scope + '-89.' + format;
      const action = page.locator('#modal .primary');
      if (format === 'pdf') {
        await page.evaluate(() => { window.print = () => {}; });
        await action.click();
        const bytes = await page.pdf({ preferCSSPageSize: true, printBackground: true });
        writeFileSync(path, bytes);
        const pdf = bytes.toString('latin1');
        assert.equal((pdf.match(/\/Type \/Page\b/g) || []).length, 1);
        const [, w, h] = pdf.match(/\/MediaBox\s*\[0 0 ([0-9.]+) ([0-9.]+)\]/);
        assert.ok(Math.abs(w - width * 72 / 25.4) < 1.2 && Math.abs(h - height * 72 / 25.4) < 1.2);
        await page.evaluate(() => { delete window.print; });
      } else {
        const { data, text } = await download(page, action);
        writeFileSync(path, data);
        if (format === 'png') {
          assert.equal(data.readUInt32BE(16), Math.round(width * 300 / 25.4));
          assert.equal(data.readUInt32BE(20), Math.round(height * 300 / 25.4));
        } else {
          assert.ok(text.includes(`width="89mm" height="${Number(height.toFixed(3))}mm"`));
          assert.ok(text.includes(`viewBox="0 0 ${viewWidth} ${viewHeight}"`));
        }
      }
    }
  }
  console.log('Verified effective image resolution, stroke, contrast, heading and legend checks and 89 mm SVG/PNG/PDF sizes in both scopes.');
}

async function checkInline(page) {
  const data = withImage();
  data.title = 'Formatted labels';
  await openProject(page, data);
  const first = page.locator('#sheet [data-panel=A] [data-node=InternalDraft42]');
  const linked = page.locator('#sheet [data-panel=HiddenPanel] [data-node=InternalDraft42]');
  const label = page.locator('#modal [name=label]');
  const format = async (start, end, style) => {
    await label.evaluate((input, [a, b]) => input.setSelectionRange(a, b), [start, end]);
    await page.locator('[data-style="' + style + '"]').click();
  };
  await first.dblclick();
  await label.fill('Abandoned');
  await label.press('Escape');
  assert.match(await first.textContent(), /Public label/);
  await first.dblclick();
  await label.fill('H2O + Ca2+ ');
  await page.selectOption('#greek', 'α');
  await format(1, 2, 'sub');
  await format(8, 10, 'super');
  await format(11, 12, 'italic');
  await page.selectOption('#modal [name=scope]', 'local');
  await page.screenshot({ path: 'artifacts/qa/inline.png' });
  await label.press('Enter');
  await first.locator('tspan[baseline-shift=super]').waitFor();
  assert.equal(await first.textContent(), 'H2O + Ca2+ α');
  assert.equal(await first.locator('tspan[baseline-shift=sub]').textContent(), '2');
  assert.equal(await first.locator('tspan[font-style=italic]').textContent(), 'α');
  assert.equal(await linked.textContent(), 'Public label');
  const project = JSON.parse((await download(page, page.locator('#save'))).text);
  project.title = 'Reloaded formatting';
  await openProject(page, project);
  assert.equal(await first.locator('tspan').count(), 3);
  await first.dblclick();
  assert.equal(await page.inputValue('#modal [name=scope]'), 'local');
  await page.selectOption('#modal [name=scope]', 'shared');
  await page.click('#modal .primary');
  assert.equal(await linked.locator('tspan').count(), 3);
  await page.click('#undo');
  assert.equal(await linked.textContent(), 'Public label');
  assert.equal(await first.locator('tspan').count(), 3);
  console.log('Verified inline Greek, subscript, superscript and italic text, local and linked copies, save, reopen and cancel.');
}

async function checkSharing(page) {
  const work = withImage();
  await openProject(page, work);
  const revision = await page.innerText('#revision');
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
  assert.equal(await page.innerText('#revision'), revision);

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
    await checkRecovery(page);
    await checkWelcome(page);
    await checkProof(page);
    await checkSearch(page);
    await checkPlacement(page);
    await checkPanels(page);
    await checkHandoff(page);
    await checkEditingTools(page);
    await checkPalettes(page);
    await checkAssemblyShelf(page);
    await checkPlot(page);
    await checkImages(page);
    await checkSizes(page);
    await checkClipboard(page);
    await checkInline(page);
    await checkSharing(page);
    assert.deepEqual(errors, []);
  } catch (e) {
    console.error('Offline workflow', errors, await page.textContent('#toast'), await page.textContent('#modal').then((s) => s.slice(0, 340)));
    await page.screenshot({ path: 'artifacts/qa/workflow-error.png' });
    throw e;
  } finally {
    await page.close();
  }
}
