import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sample, validate } from '../src/model.js';
import { cellBiology, collection } from '../src/illustrations/catalog.js';
import { openStore } from '../store.js';

test('Real stdio client shares database, previews a PNG, merges and refuses conflicting writes', async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'motif-test-')),
    db = join(temp, 'demo.sqlite');
  const editor = openStore(db, sample());
  const client = new Client({ name: 'roundtrip', version: '1.0' });
  t.after(async () => {
    await client.close();
    editor.close();
    rmSync(temp, { recursive: true, force: true });
  });
  await client.connect(
    new StdioClientTransport({ command: process.execPath, args: ['mcp.js'], env: { MOTIF_DB: db } }),
  );
  const call = (name, args = {}) => client.callTool({ name, arguments: args });
  const read = async () => JSON.parse((await call('read_figure')).content[0].text);
  const { tools } = await client.listTools();
  assert.equal(tools.length, 8);
  const draft = await call('sketch_pathway', { source: 'A -> B -> C\nD -| B' });
  const sketch = JSON.parse(draft.content[0].text);
  assert.equal(sketch.ids.length, 4);
  assert.equal(sketch.panel, 'C');
  assert.equal(draft.content[1].type, 'image');
  const biology = await call('sketch_pathway', {
    source: 'EHD1 -- MICAL-L1 -- Syndapin 2',
    illustrations: true,
  });
  assert.deepEqual(
    JSON.parse(biology.content[0].text)
      .operations.filter((o) => o.op === 'placeAsset')
      .map((o) => o.asset),
    ['ehd1', 'mical-l1', 'syndapin2'],
  );
  assert.equal(biology.content[1].mimeType, 'image/png');
  assert.equal((await read()).revision, 1);
  const catalog = await call('search_assets', { query: 'mitochond', image: true });
  const found = JSON.parse(catalog.content[0].text);
  assert.ok(found.total >= 2);
  assert.equal(catalog.content[1].mimeType, 'image/png');
  const asset = found.assets.find((a) => a.license === 'CC0');
  assert.ok(asset?.source.includes('/cc-0/'));
  const ids = [];
  for (const offset of [0, 24, 48]) {
    const reply = await call('search_assets', {
      category: collection,
      limit: 24,
      offset,
      image: offset === 0,
    });
    const result = JSON.parse(reply.content[0].text);
    assert.ok(result.categories.includes(collection));
    assert.equal(result.total, 50);
    for (const item of result.assets) {
      assert.equal(item.license, 'CC0-1.0');
      assert.ok(item.description && !item.body);
      ids.push(item.id);
    }
    if (!offset) assert.equal(reply.content[1].mimeType, 'image/png');
  }
  assert.deepEqual(
    ids,
    cellBiology.map((a) => a.id),
  );
  const match = await call('search_assets', { query: 'MICALL1' });
  assert.equal(JSON.parse(match.content[0].text).assets[0].id, 'mical-l1');
  const assembly = await call('compose_assembly', { panel: 'A', assembly: 'recycling', x: 220, y: 260 });
  const recycling = JSON.parse(assembly.content[0].text);
  assert.deepEqual(
    recycling.operations.filter((op) => op.op === 'placeAsset').map((op) => op.asset),
    ['tubular-endosome', 'mical-l1', 'ehd1', 'syndapin2'],
  );
  assert.equal(assembly.content[1].mimeType, 'image/png');
  assert.equal((await read()).revision, 1);
  const placed = await call('preview_edits', {
    baseRevision: 1,
    operations: [{ op: 'placeAsset', asset: asset.id, id: 'placed', x: 230, y: 200, panel: 'A' }],
  });
  assert.equal(placed.content[1].type, 'image');
  const composition = await call('compose_assembly', {
    panel: 'A',
    assembly: 'cascade',
    x: 220,
    y: 260,
  });
  const plan = JSON.parse(composition.content[0].text);
  assert.equal(plan.ids.length, 3);
  assert.equal(plan.baseRevision, 1);
  assert.equal(composition.content[1].type, 'image');
  const compact = JSON.parse((await call('read_figure', { compact: true })).content[0].text);
  const original = await read();
  assert.deepEqual(validate(compact.figure), original.figure);
  assert.ok(JSON.stringify(compact.figure).length < JSON.stringify(original.figure).length * 0.68);
  assert.ok((await call('read_figure', { nearby: true })).isError);
  editor.select({ panel: 'B', id: 'mek' }, 1);
  const context = JSON.parse(
    (await call('read_figure', { compact: true, nearby: true, image: true })).content[0].text,
  );
  assert.equal(context.figure.panels.length, 1);
  assert.deepEqual(
    validate(context.figure).panels[0].nodes.map((n) => n.id),
    ['raf', 'mek', 'erk'],
  );
  assert.ok(context.partial);
  const start = await read();
  const args = {
    baseRevision: start.revision,
    operations: [{ op: 'editEntity', id: 'erk', changes: { label: 'ERK1/2' } }],
  };
  const preview = await call('preview_edits', args);
  assert.equal(preview.content[1].type, 'image');
  assert.equal(Buffer.from(preview.content[1].data, 'base64').subarray(1, 4).toString(), 'PNG');
  assert.deepEqual(await read(), start);
  editor.commit(
    {
      action: 'apply',
      baseRevision: 1,
      operations: [{ op: 'editNode', panel: 'B', id: 'erk', changes: { x: 84 } }],
    },
    'Editor',
  );
  const commit = await call('apply_edits', args);
  assert.match(commit.content[0].text, /merged/);
  const merged = await read();
  assert.equal(merged.revision, 3);
  assert.equal(merged.figure.panels[1].nodes[4].x, 84);
  assert.equal(merged.figure.entities[4].label, 'ERK1/2');
  args.operations[0].changes.label = 'ERK2';
  const conflict = await call('apply_edits', args);
  assert.equal(conflict.isError, true);
  assert.match(conflict.content[0].text, /Conflict/);
  assert.deepEqual(await read(), merged);
  assert.equal(editor.current().revision, 3);
  const svg = await call('export_figure', { format: 'svg' });
  assert.equal(svg.content[0].text.match(/>ERK1\/2</g).length, 2);
  const move = await call('apply_edits', {
    baseRevision: 3,
    operations: [{ op: 'editNode', panel: 'B', id: 'erk', changes: { x: 90 } }],
  });
  assert.ok(!move.isError);
  assert.equal(editor.current().figure.panels[1].nodes[4].phosphorylated, true);
});

test('Conflicting suggestions cannot overwrite the author, even after failed acceptance', (t) => {
  const editor = openStore(':memory:', sample());
  t.after(() => editor.close());
  const rename = (label) => [{ op: 'editEntity', id: 'erk', changes: { label } }];
  const pending = editor.suggest('Review', 1, rename('ERK1/2'));
  assert.throws(() => editor.suggest('Another', 1, rename('MAPK')), /already/);
  editor.commit({ action: 'apply', baseRevision: 1, operations: rename('ERK family') }, 'Editor');
  assert.match(editor.editor().suggestion.error, /Conflict/);
  assert.throws(() => editor.commit({ action: 'accept', id: pending.id }, 'Editor'), /Conflict/);
  assert.equal(editor.current().figure.entities[4].label, 'ERK family');
  editor.commit({ action: 'dismiss', id: pending.id }, 'Editor');
  assert.equal(editor.editor().suggestion, null);
});
