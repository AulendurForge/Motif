import { chromium } from 'playwright';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const temp = mkdtempSync(join(tmpdir(), 'motif-browser-'));
const env = { MOTIF_DB: join(temp, 'workspace.sqlite'), PORT: '0' };
const server = spawn(process.execPath, ['web.js'], {
  env: { ...process.env, ...env },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const client = new Client({ name: 'browser-check', version: '1.0' });
let browser;
try {
  const [message] = await once(server.stdout, 'data');
  const url = message.toString().trim().split(' ').at(-1);
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/);
  await client.connect(new StdioClientTransport({ command: process.execPath, args: ['mcp.js'], env }));
  const call = (name, args = {}) => client.callTool({ name, arguments: args });
  const read = async () => JSON.parse((await call('read_figure')).content[0].text);
  const before = await read();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  await (await import('./portable.js')).checkPortable(browser);
  await (await import('./workflows.js')).checkWorkflows(browser);
  const page = await browser.newPage({ viewport: { width: 1360, height: 850 } });
  page.setDefaultTimeout(4500);
  const failures = [];
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('request', (req) => {
    if (![url, 'data:', 'blob:', 'file:'].some((prefix) => req.url().startsWith(prefix)))
      failures.push('Unexpected request ' + req.url());
  });
  const click = (selector) => page.locator(selector).click();
  const node = (panel, id) => page.locator('[data-panel="' + panel + '"] [data-node="' + id + '"]');
  const screenshot = async (name) => page.screenshot({ path: join(temp, name + '.png') });
  const waitRevision = async (r) => {
    try {
      await page.waitForFunction(
        (x) => document.querySelector('#revision').textContent === 'Revision ' + x,
        r,
      );
    } catch (e) {
      console.error(
        'Expected revision',
        r,
        await page.locator('#revision').innerText(),
        await page.locator('#toast').textContent(),
        failures,
      );
      throw e;
    }
  };
  const mid = async (loc) => {
    const box = await loc.boundingBox();
    assert.ok(box, 'Missing ' + loc);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const drag = async (loc, dx, dy) => {
    const a = await mid(loc),
      b = typeof dx === 'number' ? { x: a.x + dx, y: a.y + dy } : await mid(dx);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 6 });
    await page.mouse.up();
  };
  const target = node('A', 'erk');
  const molecule = (f, id) => f.figure.panels[0].nodes.find((n) => n.id === id);
  const entity = (f, id) => f.figure.entities.find((e) => e.id === id);
  const menu = async (name, text) => {
    await click('[data-menu="' + name + '"]');
    await page.locator('#popover button').filter({ hasText: text }).first().click();
  };
  const property = async (name, value) => {
    const input = page.locator('#properties [name="' + name + '"]');
    await input.fill(value);
    await input.press('Tab');
  };
  const fileDownload = async (fn) => {
    const pending = page.waitForEvent('download');
    await fn();
    const file = await pending;
    const path = join(temp, file.suggestedFilename());
    await file.saveAs(path);
    return path;
  };
  await page.goto(url);
  await waitRevision(1);
  assert.equal(await page.innerText('#sync'), 'Saved locally');
  await click('[data-menu=file]');
  assert.doesNotMatch(await page.innerText('#popover'), /Recovery/);
  await page.keyboard.press('Escape');
  const publication = async (format) => {
    await click('#export');
    await page.locator('#popover button').filter({ hasText: 'Publication export' }).click();
    await click('[data-mm="85"]');
    await page.selectOption('#modal [name=format]', format);
    assert.match(await page.locator('#paperSize').innerText(), /85 × 56.7 mm/);
    assert.match(await page.locator('#paperSize').innerText(), /pt/);
  };
  await publication('svg');
  const paperSvg = readFileSync(await fileDownload(() => click('#modal .primary')), 'utf8');
  assert.match(paperSvg, /width="85mm" height="56.667mm"/);
  assert.ok(!paperSvg.includes('data-controls'));
  await publication('png');
  await page.selectOption('#modal [name=dpi]', '600');
  assert.match(await page.locator('#paperSize').innerText(), /2008 × 1339/);
  const paperPng = readFileSync(await fileDownload(() => click('#modal .primary')));
  assert.equal(paperPng.readUInt32BE(16), 2008);
  assert.equal(paperPng.readUInt32BE(20), 1339);
  assert.equal(paperPng.toString('ascii', 37, 41), 'pHYs');
  assert.equal(paperPng.readUInt32BE(41), 23622);
  assert.equal(paperPng.readUInt32BE(45), 23622);
  await publication('pdf');
  await page.evaluate(() => {
    window.print = () => {};
  });
  await click('#modal .primary');
  const paperPDF = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  assert.match(paperPDF.toString('latin1'), /\/MediaBox\s*\[0 0 24[0-2](?:\.\d+)? 16[0-2](?:\.\d+)?\]/);
  assert.equal((paperPDF.toString('latin1').match(/\/Type \/Page\b/g) || []).length, 1);
  await page.evaluate(() => {
    delete window.print;
  });
  console.log(
    'Publication SVG, 600 dpi PNG dimensions and print metadata, and custom PDF page checks passed.',
  );
  await drag(target, -27, 9);
  await waitRevision(2);
  await page.waitForTimeout(120);
  const moved = await read();
  assert.deepEqual(moved.lastSelection, { panel: 'A', id: 'erk', kind: 'node', entity: 'erk' });
  assert.notEqual(molecule(moved, 'erk').x, molecule(before, 'erk').x);
  const rename = (label) => [{ op: 'editEntity', id: 'erk', changes: { label } }];
  const merged = await call('apply_edits', { baseRevision: 1, operations: rename('ERK1/2') });
  assert.match(merged.content[0].text, /merged/);
  await waitRevision(3);
  assert.match(await target.textContent(), /ERK1\/2/);
  assert.equal(molecule(await read(), 'erk').x, molecule(moved, 'erk').x);
  await target.dblclick();
  await page.fill('#modal [name=label]', 'ERK family');
  await click('#modal .primary');
  await waitRevision(4);
  assert.equal(entity(await read(), 'erk').label, 'ERK family');
  const rejected = await call('apply_edits', { baseRevision: 3, operations: rename('ERK2') });
  assert.equal(rejected.isError, true);
  await click('#undo');
  await waitRevision(5);
  await click('#redo');
  await waitRevision(6);
  const suggest = (baseRevision) =>
    call('suggest_edits', { baseRevision, title: 'Rename ERK', operations: rename('ERK1/2') });
  assert.ok(!(await suggest(6)).isError);
  await click('#review');
  assert.match(await target.textContent(), /ERK1/);
  await click('#discard');
  await click('#title');
  await page.fill('#modal [name=title]', 'Manual edit');
  await click('#modal .primary');
  await waitRevision(7);
  await click('#review');
  await click('#apply');
  await waitRevision(8);
  assert.equal((await read()).figure.title, 'Manual edit');
  await click('#undo');
  await waitRevision(9);
  await suggest(9);
  await click('#dismiss');
  await page.waitForSelector('#pending', { state: 'hidden' });
  assert.equal((await read()).pendingSuggestion, null);
  console.log('Live edits, conflict handling, selection, review and history passed.');
  await node('A', 'mek').click();
  await screenshot('selected');
  await drag(page.locator('[data-handle=se]'), 16, 10);
  await waitRevision(10);
  assert.ok(molecule(await read(), 'mek').w > 119);
  await drag(page.locator('[data-handle=rotate]'), 20, 4);
  await waitRevision(11);
  assert.notEqual(molecule(await read(), 'mek').rotation, 0);
  await click('#lock');
  await waitRevision(12);
  await drag(node('A', 'mek'), 20, 0);
  assert.equal((await read()).revision, 12);
  await click('#lock');
  await waitRevision(13);
  await node('A', 'raf').click({ modifiers: ['Shift'] });
  await click('#group');
  await waitRevision(14);
  await page.waitForTimeout(180);
  const group = await read();
  assert.equal(group.lastSelection.kind, 'multiple');
  assert.ok(molecule(group, 'mek').group);
  assert.equal(molecule(group, 'mek').group, molecule(group, 'raf').group);
  await click('#duplicate');
  await waitRevision(15);
  const copied = await read();
  assert.equal(copied.figure.panels[0].edges.length, 6);
  await click('#delete');
  await waitRevision(16);
  assert.equal((await read()).figure.panels[0].edges.length, 5);
  await page.fill('#search', 'mitochond');
  await click('[data-asset^="bio-"]');
  await waitRevision(17);
  await screenshot('imported');
  const imported = (await read()).figure.panels[0].nodes.at(-1);
  const illustration = await node('A', imported.id).locator('path[d]').first().getAttribute('d');
  await page.fill('#search', '');
  await click('[data-asset="antibody"]');
  await waitRevision(18);
  await drag(page.locator('[data-port=right]'), node('A', 'elk'));
  await waitRevision(19);
  await page.selectOption('#properties [name=relation]', 'inhibits');
  await waitRevision(20);
  await drag(page.locator('[data-edit-edge=bend]'), 5, 38);
  await waitRevision(21);
  const line = (await read()).figure.panels[0].edges.at(-1);
  assert.equal(line.relation, 'inhibits');
  assert.ok(line.bend);
  assert.equal(line.to, 'elk');
  await drag(page.locator('[data-edit-edge=to]'), target);
  await waitRevision(22);
  assert.equal((await read()).figure.panels[0].edges.at(-1).to, 'erk');
  await click('#panel');
  await click('#modal .primary');
  await waitRevision(23);
  assert.equal(await node('B', 'mek').count(), 1);
  await click('#overview');
  await screenshot('panels');
  assert.equal(await node('A', 'mek').count(), 1);
  const json = await fileDownload(() => click('#save'));
  const svg = readFileSync(
    await fileDownload(async () => {
      await click('#export');
      await page.locator('#popover button').first().click();
    }),
    'utf8',
  );
  assert.ok(svg.includes('ERK family'));
  assert.ok(!svg.includes('Reactome'));
  assert.ok(!svg.includes('data-node=') && !svg.includes('data-edge='));
  assert.ok(illustration && svg.includes(illustration));
  assert.deepEqual(JSON.parse(readFileSync(json, 'utf8')), (await read()).figure);
  const png = readFileSync(
    await fileDownload(async () => {
      await click('#export');
      await page.locator('#popover button').filter({ hasText: 'PNG image' }).click();
    }),
  );
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  console.log('Resize, rotation, locking, grouping, connections, assets, panels and export passed.');
  await page.reload();
  await waitRevision(23);
  assert.equal(await node('B', 'mek').count(), 1);
  await page.setInputFiles('#photo', { name: 'plot.png', mimeType: 'image/png', buffer: png });
  await waitRevision(24);
  assert.equal(await page.locator('[data-node=image] image').count(), 1);
  const ai = await read();
  assert.ok(!JSON.stringify(ai).includes('base64'));
  const exported = await call('export_figure', { format: 'svg' });
  assert.ok(!exported.content[0].text.includes('data:image'));
  assert.doesNotMatch(exported.content[0].text, /data-node=/);
  assert.match(exported.content[0].text, /#8ca1b7/);
  await page.reload();
  await waitRevision(24);
  assert.equal(await page.locator('[data-node=image] image').count(), 1);
  const included = await fileDownload(() => click('#save'));
  const archive = JSON.parse(readFileSync(included, 'utf8'));
  assert.ok(Object.values(archive.images)[0].startsWith('data:image/png;base64,'));
  console.log('Live image import, local persistence and MCP redaction passed.');
  await page.goto(new URL('../Motif.html', import.meta.url).href);
  await waitRevision(1);
  await page.setInputFiles('#file', json);
  await waitRevision(2);
  assert.equal(await node('B', 'mek').count(), 1);
  await click('#undo');
  await waitRevision(3);
  await menu('file', 'New figure');
  await page.selectOption('#modal [name=backdrop]', 'plain');
  await click('#modal .primary');
  await waitRevision(4);
  assert.equal(await page.locator('[data-node]').count(), 0);
  await click('[data-asset=membrane]');
  await waitRevision(5);
  await page.locator('[data-asset=channel]').dragTo(node('A', 'membrane'));
  await waitRevision(6);
  assert.equal(await page.locator('#detach').count(), 1);
  const sheetBox = await page.locator('#sheet').boundingBox();
  const point = await mid(node('A', 'membrane'));
  await page.mouse.move(point.x - 66, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x - 56, point.y + 56, { steps: 6 });
  await page.mouse.up();
  await waitRevision(7);
  assert.ok(Math.abs((await mid(node('A', 'channel'))).y - point.y - 56) < 3);
  await click('#text');
  await page.mouse.click(sheetBox.x + 130, sheetBox.y + 60);
  await waitRevision(8);
  await page.fill('#modal textarea', 'A title');
  await click('#modal .primary');
  await waitRevision(9);
  await property('fontSize', '30');
  await waitRevision(10);
  await click('#shapes');
  await click('[data-asset=ellipse]');
  await waitRevision(11);
  await page.keyboard.press('ArrowRight');
  await waitRevision(12);
  await page.keyboard.press('Meta+z');
  await waitRevision(13);
  await click('#connect');
  await node('A', 'ellipse').click();
  await node('A', 'channel').click();
  await waitRevision(14);
  await click('#layers');
  assert.ok((await page.locator('.layer').count()) >= 5);
  await menu('file', 'New figure');
  await click('#modal .primary');
  await waitRevision(15);
  await click('[data-tab=templates]');
  await screenshot('templates');
  assert.equal(await page.locator('[data-assembly]').count(), 12);
  await click('[data-assembly=cascade]');
  await waitRevision(16);
  assert.equal(await page.locator('[data-node]').count(), 3);
  await click('#groupMany');
  await waitRevision(17);
  await node('A', 'kinase').click();
  await click('#chainState');
  await click('#modal .primary');
  await waitRevision(18);
  assert.equal(await page.locator('[data-node]').count(), 4);
  await click('#undo');
  await waitRevision(19);
  await node('A', 'kinase').click();
  await drag(page.locator('[data-port=bottom]'), -25, 128);
  await screenshot('extend');
  await page.fill('#extendSearch', 'enzyme');
  await page.selectOption('[name=connectType]', 'binds');
  await click('[data-extend=enzyme]');
  await waitRevision(20);
  assert.equal(await page.locator('[data-edge]').count(), 3);
  await click('#replaceArt');
  await page.fill('#findNew', 'antibody');
  await click('#modal .primary');
  await waitRevision(21);
  assert.equal(await page.locator('[data-edge]').count(), 3);
  await click('#pen');
  await page.mouse.move(sheetBox.x + 30, sheetBox.y + 100);
  await page.mouse.down();
  await page.mouse.move(sheetBox.x + 320, sheetBox.y + 25, { steps: 12 });
  await page.mouse.up();
  await waitRevision(22);
  assert.equal(await page.locator('[data-node=ink] path').count(), 1);
  await click('[data-tab=assets]');
  await page.fill('#search', 'mitochondria');
  await click('[data-asset^="bio-"]');
  await waitRevision(23);
  const tint = page.locator('[name=tint]').first();
  await tint.evaluate((i) => {
    i.value = '#1155ee';
    i.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await waitRevision(24);
  assert.ok((await page.locator('[data-node^="bio-"]').first().innerHTML()).includes('#1155ee'));
  await click('#revertColors');
  await waitRevision(25);
  await menu('file', 'New figure');
  await click('#modal .primary');
  await waitRevision(26);
  await click('[data-tab=templates]');
  await click('[data-assembly=cascade]');
  await waitRevision(27);
  const initialWidth = (await node('A', 'kinase').boundingBox()).width;
  await drag(page.locator('[data-handle=se]'), 33, 14);
  await waitRevision(28);
  assert.ok((await node('A', 'kinase').boundingBox()).width > initialWidth);
  await drag(page.locator('[data-handle=rotate]'), 20, 8);
  await waitRevision(29);
  assert.ok(!(await node('A', 'kinase').getAttribute('transform')).includes('rotate(0)'));
  await click('[data-tab=assets]');
  await page.fill('#search', 'phosphate');
  await page.locator('[data-asset=phosphate]').dragTo(node('A', 'kinase'));
  await waitRevision(30);
  assert.match(await node('A', 'kinase').textContent(), /P/);
  console.log(
    'State transitions, extension, replacement, pen, recolor, multi-object transforms, and drag-on phosphorylation passed.',
  );
  await page.setInputFiles('#file', included);
  await page.locator('#replaceWarning').waitFor();
  await click('#modal .primary');
  await waitRevision(31);
  const art = page.locator('[data-node=image] image');
  assert.equal(await art.count(), 1);
  assert.match(await art.getAttribute('href'), /^data:image/);
  const imageSvg = readFileSync(
    await fileDownload(async () => {
      await click('#export');
      await page.locator('#popover button').first().click();
    }),
    'utf8',
  );
  assert.match(imageSvg, /data:image/);
  await menu('file', 'New figure');
  await click('#modal .primary');
  await waitRevision(32);
  await click('[data-tab=templates]');
  await page
    .locator('[data-assembly=cascade]')
    .dragTo(page.locator('#sheet'), { targetPosition: { x: 310, y: 155 } });
  await waitRevision(33);
  assert.equal(await page.locator('[data-node]').count(), 3);
  const savedPart = await fileDownload(() => menu('file', 'Save selection'));
  const fragment = JSON.parse(readFileSync(savedPart, 'utf8'));
  assert.equal(fragment.panels[0].edges.length, 2);
  assert.ok(fragment.panels[0].nodes[1].y < 320);
  await page.setInputFiles('#insertProject', savedPart);
  await waitRevision(34);
  assert.equal(await page.locator('[data-edge]').count(), 4);
  assert.equal(await page.locator('[data-node]').count(), 6);
  await click('#undo');
  await waitRevision(35);
  const selectedText = node('A', 'kinase').locator('[data-caption]').first(),
    position = await selectedText.getAttribute('x');
  const frame = await node('A', 'kinase').getAttribute('transform');
  await page.keyboard.down('Alt');
  await drag(selectedText, 36, -39);
  await page.keyboard.up('Alt');
  await waitRevision(36);
  assert.notEqual(await selectedText.getAttribute('x'), position);
  assert.equal(await node('A', 'kinase').getAttribute('transform'), frame);
  await click('#resetOffset');
  await waitRevision(37);
  assert.equal(await selectedText.getAttribute('x'), position);
  await click('#layers');
  await click('[data-layer=link]');
  await click('#inspect');
  await property('label', 'Signal');
  await waitRevision(38);
  const caption = page.locator('[data-edge=link] [data-caption]');
  const labelY = await caption.getAttribute('y');
  await page.keyboard.press('Escape');
  await page.keyboard.down('Alt');
  await drag(caption, -8, 31);
  await page.keyboard.up('Alt');
  await waitRevision(39);
  assert.notEqual(await caption.getAttribute('y'), labelY);
  console.log(
    'Draggable assemblies, project fragments, and individual object and connector labels passed.',
  );
  await menu('insert', 'Sketch a pathway');
  await page.fill('#sketchLines', 'A ->');
  assert.ok(await page.isDisabled('#modal .primary'));
  await page.fill('#sketchLines', 'A -> B -> C\nD -| B\nC [binds] A');
  await page.selectOption('#modal [name=direction]', 'vertical');
  assert.ok(await page.isVisible('#sketchPreview img'));
  await click('#modal .primary');
  await waitRevision(40);
  assert.equal(await page.locator('[data-panel=B] [data-node]').count(), 4);
  assert.equal(await page.locator('[data-panel=B] [data-edge]').count(), 4);
  assert.equal((await mid(node('B', 'D'))).y, (await mid(node('B', 'A'))).y);
  await click('#undo');
  await waitRevision(41);
  assert.equal(await page.locator('[data-panel=B]').count(), 0);
  console.log('Live pathway preview, branching, backward edges and one-step undo passed.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.ok(!(await page.isVisible('#library')) && !(await page.isVisible('#right')));
  await screenshot('mobile');
  assert.deepEqual(failures, []);
  console.log(
    'Offline reopen, new canvas, HTML drag/drop, membrane docking, text, keyboard and mobile checks passed.',
  );
} finally {
  await browser?.close();
  await client.close();
  server.kill();
  rmSync(temp, { recursive: true, force: true });
}
