import { test } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../src/render.js';
import { validate, apply, diff, displayed } from '../src/model.js';
import { initial, update } from '../src/history.js';
import { signaling } from '../src/templates.js';
import { sharedProject } from '../src/sharing.js';
import { reflowStyles, styledLabel, toggleStyle } from '../src/lettering.js';

test('Formatted text stays plain in saved labels, preserves Greek, escapes input and reflows on edits', () => {
  const label = 'α + H2O + Ca2+ <a>';
  let styles = toggleStyle(label, [], 0, 1, 'italic');
  styles = toggleStyle(label, styles, 5, 6, 'sub');
  styles = toggleStyle(label, styles, 12, 14, 'super');
  const svg = styledLabel(label, styles);
  assert.match(svg, /font-style="italic">α<\/tspan>/);
  assert.match(svg, /baseline-shift="sub">2<\/tspan>/);
  assert.match(svg, /baseline-shift="super">2\+<\/tspan>/);
  assert.match(svg, /&lt;a&gt;/);
  const moved = reflowStyles(label, 'With ' + label, styles);
  assert.equal(styledLabel('With ' + label, moved), 'With ' + svg);
  assert.deepEqual(toggleStyle(label, styles, 0, label.length, 'clear'), []);
  const swapped = toggleStyle(label, styles, 5, 6, 'super');
  assert.doesNotMatch(styledLabel(label, swapped), /shift="sub"/);
  assert.equal(styledLabel('𐐀', [{ start: 0, end: 1, style: 'italic' }]), '<tspan font-style="italic">𐐀</tspan>');
});

test('Formatted local and shared labels and arrows survive a save and editable handoff', () => {
  const sub = [{ start: 1, end: 2, style: 'sub' }];
  const f = apply(signaling(), [
    { op: 'editEntity', id: 'erk', changes: { label: 'H2O', labelStyles: sub } },
    { op: 'editEdge', panel: 'A', id: 'raf-mek', changes: { label: 'O2', labelStyles: sub } },
    { op: 'duplicatePanel', panel: 'A', id: 'B', title: 'Other' },
    { op: 'editNode', panel: 'B', id: 'erk', changes: {
      labelOverride: 'C\nH2', labelStyles: [{ start: 3, end: 4, style: 'sub' }],
    } },
  ]);
  const copy = sharedProject(f);
  assert.equal((render(copy).match(/baseline-shift="sub"/g) || []).length, 4);
  assert.deepEqual(diff(f, validate(JSON.parse(JSON.stringify(f)))), []);
  const old = f.panels[1].nodes.find((n) => n.id === 'erk');
  assert.equal(displayed(f.entities, old).label, 'C\nH2');
  const changed = apply(f, [
    { op: 'editNode', panel: 'B', id: 'erk', changes: { labelOverride: '' } },
    { op: 'editEntity', id: 'erk', changes: { label: 'Short' } },
  ]);
  assert.equal(changed.panels[1].nodes.find((n) => n.id === 'erk').labelStyles, undefined);
  assert.equal(changed.entities.find((e) => e.id === 'erk').labelStyles, undefined);
  assert.throws(() => apply(f, [{ op: 'editEntity', id: 'erk',
    changes: { labelStyles: [{ start: 0, end: 12, style: 'sub' }] } }]), /inside the label/);
});

test('A figure style enlarges only small labels and can be undone in one edit', () => {
  const data = apply(signaling(), [
    { op: 'duplicatePanel', panel: 'A', id: 'B', title: 'Panel two' },
    { op: 'editNode', panel: 'A', id: 'erk', changes: { fontSize: 40 } },
    { op: 'setLegend', visible: true },
  ]);
  const state = update(initial(data), { action: 'apply', baseRevision: 1, operations: [
    { op: 'styleText', font: 'Georgia', labels: 22, arrows: 20, enlargeOnly: true, marks: 22, legend: 22 },
  ] }, 'Editor');
  for (const p of state.figure.panels) {
    assert.ok(p.nodes.every((n) => n.fontSize >= 22 && n.font === 'Georgia'));
    assert.ok(p.edges.every((e) => e.fontSize >= 20));
  }
  assert.equal(state.figure.panels[0].nodes.find((n) => n.id === 'erk').fontSize, 40);
  assert.match(render(state.figure), /font-size="22"[^>]*>P<\/text>/);
  assert.deepEqual(update(state, { action: 'undo', baseRevision: 2 }, 'Editor').figure, data);
});
