import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply } from '../src/model.js';
import { blank, signaling } from '../src/templates.js';
import { spacing, pasteStyle, sampleStyle, contentPreview } from '../src/arrange.js';
import { expandMotif } from '../src/motifs.js';
import { shortcutRows, modifiers } from '../src/guidance.js';

test('Menu hints and help use the same platform modifiers', () => {
  assert.equal(modifiers('⌥⌘C', true), '⌥⌘C');
  assert.equal(modifiers('⌥⌘C', false), 'Ctrl+Alt+C');
  assert.equal(modifiers('⇧⌘G', false), 'Ctrl+Shift+G');
  assert.equal(Object.fromEntries(shortcutRows(true))['Paste formatting'], 'Command + Option + V');
  assert.equal(Object.fromEntries(shortcutRows(false))['Paste formatting'], 'Ctrl + Alt + V');
});

test('Sample appearance without carrying labels, state, size, location, locks or evidence', () => {
  const f = signaling(), p = f.panels[0];
  const source = p.nodes.find((o) => o.id === 'raf'), targets = p.nodes.filter((o) => ['mek', 'erk'].includes(o.id));
  const style = sampleStyle(f, source);
  const next = apply(f, pasteStyle(f, p, targets, style));
  for (const t of targets) {
    const n = next.panels[0].nodes.find((o) => o.id === t.id);
    assert.deepEqual(n, { ...t, ...style.values });
  }
  assert.deepEqual(next.entities, f.entities);
  const edge = p.edges[0], values = sampleStyle(f, { ...edge, stroke: '#739aaa' });
  const other = apply(f, pasteStyle(f, p, [p.edges[2]], values));
  assert.deepEqual(other.panels[0].edges[2], { ...p.edges[2], ...values.values });
  assert.throws(() => pasteStyle(f, p, [edge], style), /kind/);
});

test('Precise edge gaps work on both sides of a fixed reference, with explicit alignment', () => {
  const f = apply(blank(), [170, 400, 670].map((x, i) => ({
    op: 'placeAsset', panel: 'A', id: 'n' + i, x, y: 200 + 30 * i, w: 80 + 20 * i, h: 60,
    asset: 'protein',
  })));
  const p = f.panels[0];
  p.nodes[1].locked = true;
  const config = { reference: 'n1', axis: 'x', gap: 32, align: 'center' };
  const ops = spacing(f, p, p.nodes, config);
  assert.equal(ops.length, 2);
  const next = apply(f, ops);
  assert.deepEqual(next.panels[0].nodes.map((n) => [n.x, n.y]), [[278, 230], [400, 230], [542, 230]]);
  const preview = contentPreview(next, next.panels[0], ['n0', 'n1', 'n2']);
  const [x, y, w, h] = preview.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  assert.ok(x < 238 && y < 200 && x + w > 602 && y + h > 260);
  assert.ok(w < 500 && h < 160);
  assert.throws(() => spacing(f, p, p.nodes, { ...config, reference: 'n0' }), /locked/);
  assert.throws(() => spacing(f, p, p.nodes, { ...config, gap: 400 }), /outside/);
  const vertical = apply(f, spacing(f, p, p.nodes, { ...config, axis: 'y', align: 'start' }));
  assert.deepEqual(vertical.panels[0].nodes.map((n) => [n.x - n.w / 2, n.y]), [[350, 138], [350, 230], [350, 322]]);
});

test('A membrane and its attachments are one layout unit and locked attachments cannot move', () => {
  const f = blank(), group = expandMotif(f, f.panels[0], 'surface');
  const doc = apply(f, group.ops);
  const p = doc.panels[0];
  const config = { reference: 'ligand', axis: 'y', gap: 25, align: 'center' };
  const ops = spacing(doc, p, p.nodes, config);
  assert.equal(ops.length, 1);
  assert.equal(ops[0].id, 'membrane');
  const [track, receptor] = apply(doc, ops).panels[0].nodes;
  assert.equal(track.y, receptor.y);
  p.nodes[1].locked = true;
  assert.throws(() => spacing(doc, p, p.nodes, config), /locked/);
});
