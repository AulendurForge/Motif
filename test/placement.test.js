import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply, validate } from '../src/model.js';
import { blank } from '../src/templates.js';
import { expandMotif } from '../src/motifs.js';
import { continuationOptions, planSketch, sketchFigure } from '../src/sketch.js';
import { warnings, geometry } from '../src/render.js';
import { placementChoices, findSpace, contentBox, fitPanel, clearBend, routeNewEdges } from '../src/placement.js';
import { labelOverlaps } from '../src/preflight.js';

const steps = (f, source, continueFrom) => planSketch(f, { panel: 'A', source, continueFrom }).operations;
const insert = (f, key, ...pos) => apply(f, expandMotif(f, f.panels[0], key, ...pos).ops);

test('The second assembly uses available space, preserves locks and honors a deliberate drop', () => {
  const first = insert(blank(), 'autophagy');
  first.panels[0].nodes[0].locked = true;
  const next = insert(first, 'cascade');
  assert.deepEqual(warnings(next), []);
  assert.deepEqual(next.panels[0].nodes.slice(0, 4), first.panels[0].nodes);
  const dropped = insert(first, 'cascade', 521, 358);
  const middle = dropped.panels[0].nodes.at(-2);
  assert.deepEqual([middle.x, middle.y], [521, 358]);
  assert.ok(warnings(dropped).length);
});

test('Crowded panels offer growth, a new panel and explicit overlap without changing existing objects', () => {
  const f = insert(blank('Full', 454, 190), 'cascade');
  const p = f.panels[0];
  assert.equal(findSpace(f, p, 450, 134), null);
  assert.equal(expandMotif(f, p, 'cascade').crowded, true);
  const choices = placementChoices(f, p, 450, 134);
  assert.deepEqual(choices.map((c) => c.key), ['grow', 'new', 'overlap']);
  for (const { before, p: dest, position } of choices.slice(0, 2)) {
    const { ops } = expandMotif(f, dest, 'cascade', position.x, position.y);
    const next = apply(f, [...before, ...ops]);
    assert.deepEqual(warnings(next), []);
    assert.deepEqual(next.panels[0].nodes.slice(0, 3), p.nodes);
  }
  assert.throws(() => placementChoices(f, p, 500, 400, { x: 21, y: 9 }), /panel/);
});

test('Continue from a chosen visible copy or create an independent B, including on a fitted page', () => {
  const empty = blank();
  for (const f of [apply(empty, steps(empty, 'A -> B')), sketchFigure({ source: 'A -> B' })]) {
    f.panels[0].nodes[1].locked = true;
    for (const [from, count] of [['B', 3], [undefined, 4]]) {
      const next = apply(f, steps(f, 'B -> C', from)), p = next.panels[0];
      assert.deepEqual(warnings(next), []);
      assert.equal(p.nodes.length, count);
      assert.equal(next.entities.length, count);
      assert.equal(p.edges.length, 2);
      assert.equal(p.edges.at(-1).from, from || 'B_2');
      assert.deepEqual(p.nodes.slice(0, 2), f.panels[0].nodes);
      if (!from) assert.deepEqual(continuationOptions(next, p, 'B -> D').map((n) => n.id), ['B', 'B_2']);
    }
    assert.throws(() => steps(f, 'A -> D', 'B'), /matching/);
    const local = apply(f, [{ op: 'editNode', panel: 'A', id: 'B', changes: { labelOverride: 'Beta' } }]);
    assert.deepEqual(continuationOptions(local, local.panels[0], 'B -> D'), []);
    assert.equal(continuationOptions(local, local.panels[0], 'Beta -> D')[0].id, 'B');
  }
});

test('New connections clear an unrelated object when possible and manual bends are retained', () => {
  const f = blank(), base = apply(f, [180, 510, 840].map((x, i) => ({
    op: 'placeAsset', asset: 'protein', id: 'shape' + i, x, y: 300, panel: 'A',
  })));
  const edge = { id: 'arrow', relation: 'activates', from: 'shape0', to: 'shape2' };
  const ops = routeNewEdges(base, [{ op: 'addEdge', panel: 'A', edge }]);
  const next = apply(base, ops), p = next.panels[0];
  assert.ok(edge.bend);
  assert.ok(Math.abs(geometry(p, p.edges[0], next.entities).mid.y - 300) > 34);
  assert.equal(clearBend(base, base.panels[0], { ...edge, to: 'shape1' }), 0);
  const manual = [{ op: 'addEdge', panel: 'A', edge: { ...edge, bend: 14 } }];
  assert.equal(routeNewEdges(base, manual)[0].edge.bend, 14);
});

test('Fit includes marks, text, links and attachments while fixed positions keep the original origin', () => {
  const f = insert(blank(), 'surface');
  const fitted = apply(f, fitPanel(f, f.panels[0]));
  assert.deepEqual(validate(fitted), fitted);
  const p = fitted.panels[0], box = contentBox(fitted, p);
  assert.ok(p.width < f.panels[0].width && p.height < f.panels[0].height);
  assert.ok(box.x >= 24 && box.y >= 24 && box.r <= p.width - 24 && box.b <= p.height - 24);
  assert.deepEqual(fitPanel(fitted, p), []);
  f.panels[0].nodes[1].locked = true;
  const fixed = apply(f, fitPanel(f, f.panels[0]));
  assert.deepEqual(fixed.panels[0].nodes, f.panels[0].nodes);
  assert.ok(fixed.panels[0].height < f.panels[0].height);
});

test('Overlap checks ignore neighboring lines in the same caption and other panels', () => {
  const a = { id: 'a', name: 'Name', panel: 'A', role: 'Label', units: 20, box: { x: 20, y: 30, r: 80, b: 50 } };
  const b = { ...a, id: 'b', name: 'Second' };
  assert.equal(labelOverlaps([a, b]).length, 1);
  assert.equal(labelOverlaps([a, { ...b, panel: 'B' }, { ...a, name: 'Line' }]).length, 0);
});
