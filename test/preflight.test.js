import assert from 'node:assert/strict';
import { test } from 'node:test';
import { audit, contrastRatio, fitCaption } from '../src/preflight.js';
import { journals, journalSettings, pointsPerUnit } from '../src/print-targets.js';
import { cellExample } from '../src/format-example.js';

test('Example callouts flag the undersized slide labels and fit both journal ranges after adjustment', () => {
  for (const [key, expected, min, max] of [['nature', 3, 5, 7], ['plos', 4, 8, 12]]) {
    const journal = journals.get(key);
    const settings = journalSettings(key);
    assert.deepEqual([settings.size, journal.max], [min, max]);
    for (const before of [true, false]) {
      const { width, nodes } = cellExample(key, before).panels[0];
      const texts = nodes.filter((n) => n.placement === 'center').map((n) => ({ name: n.id, units: n.fontSize }));
      const { issues, smallest } = audit({ width, texts, lines: [], collisions: [] }, settings.mm, settings, journal);
      assert.equal(issues.length, before ? expected : 0);
      if (before) {
        assert.equal(smallest.toFixed(1), key === 'nature' ? '4.7' : '7.0');
        assert.ok(issues.every((i) => i.kind === 'size'));
      } else assert.ok(smallest >= min && smallest <= max);
    }
  }
});

test('Journal text limits include their endpoints and exclude Nature panel letters only', () => {
  const data = { width: 960, texts: [4.9, 5, 7, 7.1, 8].map((size) => ({
    units: size / pointsPerUnit(89, 960), panelLetter: size === 8,
  })), lines: [], collisions: [] };
  assert.deepEqual(audit(data, 89).issues.map((i) => i.kind), ['size']);
  const checked = audit(data, 89, journalSettings('nature'), journals.get('nature'));
  assert.deepEqual(checked.issues.map((i) => i.kind), ['size', 'large']);
  assert.match(checked.issues[1].detail, /7.10 pt/);
  assert.equal(audit(data, 89, journalSettings('plos'), journals.get('plos')).issues.length, 4);
});

test('Print thresholds and effective resolution scale in opposite directions with paper width', () => {
  const data = {
    width: 1000,
    texts: [{ name: 'A', units: 15, ratio: 2 }, { name: 'B', units: 30, ratio: 5 }],
    lines: [{ units: 0.8 }],
    images: [{ density: 1 }, { density: 4 }],
    collisions: [],
  };
  const first = audit(data, 80);
  assert.deepEqual(first.issues.map((t) => t.kind), ['size', 'line', 'contrast']);
  const second = audit(data, 160);
  assert.deepEqual(second.issues.map((t) => t.kind), ['image', 'contrast']);
  assert.equal(first.smallest * 2, second.smallest);
  assert.equal(second.issues[0].detail, '159 effective ppi');
  assert.equal(audit(data, 80, { size: 3, line: 0.1, ppi: 0, contrast: 1 }).issues.length, 0);
});

test('Moving all lines of a rotated label corrects its local offset and respects available space', () => {
  const entry = {
    role: 'Label', id: 'target', panel: 'A', page: { x: 26, y: 26, r: 226, b: 226 },
    item: { labelX: 2, labelY: -20, rotation: 90, entity: 'abc' },
    box: { x: 211, y: 95, r: 230, b: 138 },
  };
  const next = { ...entry, box: { x: 230, y: 95, r: 252, b: 138 } };
  const fix = fitCaption(entry, [entry, next]);
  assert.deepEqual(fix, { op: 'editNode', panel: 'A', id: 'target', changes: { labelX: 2, labelY: 9 } });
  assert.equal(fitCaption(entry, [entry, { ...next, box: { ...next.box, r: 450 } }]), null);
  assert.equal(fitCaption({ ...entry, role: 'Mark' }, [entry]), null);
});

test('Contrast estimates include opacity and exclude unknown paint', () => {
  assert.equal(contrastRatio('rgb(255, 255, 255)', '#000000'), 21);
  assert.equal(contrastRatio('#ffffff', '#000000', 0), 1);
  assert.equal(contrastRatio('#333333', 'none'), null);
  assert.ok(contrastRatio('#777777', '#ffffff') > 4.4);
});
