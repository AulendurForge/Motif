import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply, diff, get, validate } from '../src/model.js';
import { signaling } from '../src/templates.js';
import { render, layout, figureLegend } from '../src/render.js';
import { linkedCopies, reordered, syncOperations } from '../src/panels.js';
import { comparePanels, unlinkCopy, starterKeys } from '../src/comparison.js';
import { sharedProject } from '../src/sharing.js';

const duplicate = (id) => ({ op: 'duplicatePanel', panel: 'A', id, title: 'Condition ' + id });
const edit = (id, changes, panel = 'B') => ({ op: 'editNode', id, changes, panel });
const copies = () => apply(signaling(), [duplicate('B')]);
const erk = (p) => get(p.nodes, 'erk');

test('Styled legends wrap intact entries and size their marks with the type', () => {
  const f = apply(signaling(), [
    { op: 'setLegend', visible: true, labels: {
      activates: 'Activation of the target', Phosphorylated: 'Phosphorylated state',
    } },
  ]);
  const page = layout(f);
  assert.equal(figureLegend(f, page).height, 54);
  const styled = apply(f, [{ op: 'styleText', legend: 36 }]);
  const { height, svg } = figureLegend(styled, page);
  assert.equal(height, 2 * 96);
  assert.equal((svg.match(/scale\(2\.4\)/g) || []).length, 2);
  assert.match(svg, /font-size="15"[^>]*>P<\/text>/);
  assert.ok(render(styled).includes(`viewBox="0 0 ${page.w} ${page.h + height}"`));
  assert.equal(figureLegend({ ...styled, legend: false }, page).height, 0);
});

test('Changes to identity, condition and link membership have independent scopes', () => {
  const f = apply(copies(), [
    { op: 'editEntity', id: 'erk', changes: { label: 'ERK1/2' } },
    edit('erk', { labelOverride: 'Local ERK', phosphorylated: false, fill: '#fffabc' }),
    { op: 'editEdge', panel: 'B', id: 'mek-erk', changes: { proposed: true } },
  ]);
  const [a, b] = f.panels;
  assert.equal(erk(a).phosphorylated, true);
  assert.equal(erk(a).fill, '');
  assert.deepEqual(comparePanels(f, a, b).map((d) => d.kind), ['Label', 'State', 'Connection']);
  const solo = apply(f, unlinkCopy(f, b, erk(b)));
  assert.notEqual(erk(solo.panels[1]).entity, 'erk');
  assert.equal(get(solo.entities, erk(solo.panels[1]).entity).label, 'Local ERK');
  assert.deepEqual(solo.panels[1].edges, b.edges);
  assert.equal(render(solo), render(f));
});

test('Only opted-in participants follow mirrored positions and appearance, with lock safety', () => {
  const f = apply(copies(), [duplicate('C'), edit('erk', { x: 460, labelOverride: 'Local' })]);
  const source = erk(f.panels[0]), others = linkedCopies(f, source).map((r) => r.node);
  const linked = apply(f, syncOperations(f, source, { syncPosition: others.slice(0, 2), syncStyle: others }));
  const next = apply(linked, [edit('erk', { x: 420, stroke: '#abcdef', mark: 'Ac' })]);
  const [a, b, c] = next.panels.map(erk);
  assert.equal(a.x, b.x);
  assert.notEqual(c.x, b.x);
  assert.equal(c.stroke, b.stroke);
  assert.equal(a.mark, '');
  assert.equal(b.labelOverride, 'Local');
  assert.equal(sharedProject(next).panels[0].nodes.filter((n) => n.syncPosition).length, 1);
  assert.throws(() => apply(next, [edit('erk', { locked: true }, 'A'), edit('erk', { y: 410 })]), /locked/);
  const free = apply(next, [edit('erk', { syncPosition: false })]);
  assert.ok(!erk(free.panels[0]).syncPosition);
  const receptors = f.panels.map((p) => get(p.nodes, 'rtk'));
  assert.throws(() => syncOperations(f, receptors[0], { syncPosition: receptors, syncStyle: [] }), /dock/i);
});

test('Reordering keeps stable IDs, full-width rows, selected panel sizing and lettering', () => {
  const f = apply(copies(), [duplicate('C')]);
  const after = apply(f, [
    ...reordered(f.panels, 'C', 'A'),
    { op: 'arrangePanels', arrangement: { columns: 2, gap: 30, letters: 'lower' } },
    { op: 'editPanel', panel: 'C', changes: { span: true, header: true } },
  ]);
  const { boxes, w, h } = layout(after);
  assert.deepEqual(boxes.map((b) => b.p.id), ['C', 'A', 'B']);
  assert.equal(w, 1080 * 2 + 30 + 52);
  assert.equal(h, Math.ceil(720 * boxes[0].k) + 30 + 720 + 52);
  assert.equal(boxes[0].k * 1080, w - 52);
  assert.equal(layout(after, 'C').w, 1080);
  assert.match(render(after), />a<\/text>/);
  assert.ok(diff(f, after).some((d) => d.path === 'figure.panelOrder'));
  assert.throws(() => apply(f, [{ op: 'orderPanels', order: ['A', 'A', 'C'] }]), /Duplicate/);
  assert.deepEqual(validate(JSON.parse(JSON.stringify(after))), after);
});

test('A shared figure legend replaces only confirmed unmodified starter keys', () => {
  const f = copies();
  const keys = starterKeys(f);
  assert.equal(keys.length, 8);
  const customized = apply(f, [edit('key', { labelOverride: 'My annotations' })]);
  assert.equal(starterKeys(customized).length, 4);
  const result = apply(f, [...keys, { op: 'setLegend', visible: true, labels: {
    activates: 'Stimulation', inhibits: 'Unused name',
  } }]);
  assert.equal((render(result).match(/>Stimulation<\/text>/g) || []).length, 1);
  assert.doesNotMatch(render(result), />Activation<\/text>/);
  assert.doesNotMatch(JSON.stringify(sharedProject(result)), /Unused name/);
});
