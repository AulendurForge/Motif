import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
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

async function proof(page) {
  await (await exported(page, 'Publication export')).click();
  await page.locator('#proofGraphic svg').first().waitFor();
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
    await checkProof(page);
    await checkSizes(page);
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
