import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply, sample, examples, diff, validate } from '../src/model.js';
import { initial, propose, update } from '../src/history.js';
import { render, warnings } from '../src/render.js';
const move = [{ op: 'editNode', panel: 'B', id: 'erk', changes: { x: 95 } }];
const rename = [{ op: 'editEntity', id: 'erk', changes: { label: 'ERK1/2' } }];
const change = (s, ops, baseRevision = s.revision) =>
  update(s, { action: 'apply', baseRevision, operations: ops }, 'test');

test('Every example is executable and the sample passes the layout checks', () => {
  const f = sample();
  assert.deepEqual(warnings(f), []);
  for (const { ops } of examples(f)) {
    const next = apply(f, ops);
    assert.deepEqual(warnings(next), []);
    assert.ok(diff(f, next).length);
    assert.deepEqual(f, sample());
  }
});
test('Move preserves phosphorylation, other panels and all connections', () => {
  const f = sample(),
    next = apply(f, move);
  assert.deepEqual(diff(f, next), [{ path: 'panels.B.nodes.erk.x', before: 125, after: 95 }]);
  assert.notEqual(render(f), render(next));
});
test('Editing a bend preserves evidence and proposed status', () => {
  const f = sample();
  assert.deepEqual(
    diff(f, apply(f, [{ op: 'editEdge', panel: 'B', id: 'feedback', changes: { bend: 100 } }])),
    [{ path: 'panels.B.edges.feedback.bend', before: 146, after: 100 }],
  );
});
test('Invalid commands and broken references reject the batch', () => {
  const f = sample();
  for (const op of [
    { op: 'removeNode', panel: 'A', id: 'mek' },
    { op: 'editNode', panel: 'B', id: 'erk', changes: { invisible: true } },
    { op: 'addEdge', panel: 'A', edge: { id: 'ras', from: 'mek', to: 'erk', relation: 'inhibits' } },
    { op: 'editEdge', panel: 'B', id: 'feedback', changes: { from: 'missing' } },
    { op: 'editNode', panel: 'B', id: 'erk', changes: { x: -1 } },
  ])
    assert.throws(() => apply(f, [...rename, op]));
  assert.deepEqual(f, sample());
});
test('Position locks survive a rename and block a move', () => {
  const f = apply(sample(), [{ op: 'editNode', panel: 'B', id: 'erk', changes: { locked: true } }]);
  assert.throws(() => apply(apply(f, rename), move), /Unlock/);
});
test('Merge independent edits in either order and reject same-field writes', () => {
  const a = change(initial(), move),
    b = change(initial(), rename);
  assert.equal(propose(a, 1, rename).rebased, true);
  assert.deepEqual(change(a, rename, 1).figure, change(b, move, 1).figure);
  assert.throws(() => change(b, [{ ...rename[0], changes: { label: 'ERK2' } }], 1), /Conflict/);
  assert.throws(() => change(a, [{ op: 'removePanel', panel: 'B' }], 1), /Conflict/);
  assert.throws(
    () => change(a, [{ op: 'duplicatePanel', panel: 'B', id: 'C', title: 'Copy' }], 1),
    /Conflict/,
  );
});
test('Undo treats a batch as one change and rejects stale edits on a new branch', () => {
  const s = change(initial(), [...move, ...rename]);
  const previous = update(s, { action: 'undo', baseRevision: 2 }, 'test');
  assert.equal(previous.revision, 3);
  assert.deepEqual(previous.figure, sample());
  assert.throws(() => change(previous, rename, 1), /Conflict/);
  assert.deepEqual(update(previous, { action: 'redo', baseRevision: 3 }, 'test').figure, s.figure);
  assert.equal(change(previous, move).redo.length, 0);
  assert.throws(
    () => change(update(s, { action: 'load', baseRevision: 2, figure: sample() }, 'test'), rename, 1),
    /Conflict/,
  );
});
test('Imported labels are escaped, notes are private to JSON and no remote assets load', () => {
  const f = sample();
  f.entities[1].label = '<script>alert(1)';
  const svg = render(validate(f));
  assert.ok(svg.includes('&lt;script&gt;'));
  assert.doesNotMatch(svg, /<script|Reactome|href=|<image/);
  assert.match(svg, /<text/);
});

test('A local label survives a shared rename and resets cleanly', () => {
  const local = (labelOverride) => [
    { op: 'editNode', panel: 'B', id: 'erk', changes: { labelOverride } },
  ];
  const f = change(change(initial(), local('p-ERK')), rename, 1).figure;
  assert.equal(render(f).match(/>ERK1\/2</g).length, 1);
  assert.equal(render(f).match(/>p-ERK</g).length, 1);
  assert.equal(render(apply(f, local(''))).match(/>ERK1\/2</g).length, 2);
});
