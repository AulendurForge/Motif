import assert from 'node:assert/strict';
import { test } from 'node:test';
import { audit, contrastRatio, fitCaption } from '../src/preflight.js';
import { printTargets, targetSettings, pointsPerUnit } from '../src/print-targets.js';
import { cellExample } from '../src/format-example.js';
import { render } from '../src/render.js';
import { publicationSize } from '../src/publication.js';

test('The whole example, including plot ticks and keys, fits each target after adjustment', () => {
  for (const [key, expected, min, max] of [
    ['nature', 16, 5, 7], ['plos', 16, 8, 12], ['ijms', 16, 8], ['cancer', 24, 7],
    ['slide', 0, 18], ['poster', 0, 32], ['aacr', 0, 32],
  ]) {
    const journal = printTargets.get(key);
    const settings = targetSettings(key);
    assert.deepEqual([settings.size, journal.max], [min, max]);
    for (const before of expected ? [true, false] : [false]) {
      const svg = render(cellExample(key, before));
      const width = Number(svg.match(/viewBox="0 0 (\d+)/)[1]);
      const texts = Array.from(svg.matchAll(/<text [^>]*font-size="([\d.]+)"[^>]*>([^<]+)</g),
        ([, units, name]) => ({ name, units: Number(units), panelLetter: /^[ab]$/i.test(name) }));
      assert.equal(texts.length, settings.format === 'pdf' ? 27 : 26);
      const { issues, smallest } = audit({ width, texts, lines: [], collisions: [] }, settings.mm, settings, journal);
      assert.equal(issues.length, before ? expected : 0);
      if (before) {
        assert.equal(smallest.toFixed(1), { nature: '4.7', plos: '7.0', ijms: '6.8', cancer: '4.8' }[key]);
        assert.ok(issues.every((i) => i.kind === 'size' && !i.detail.includes('undefined')));
      } else assert.ok(smallest >= min && smallest <= (max ?? Infinity));
    }
  }
});

test('Slides render at full HD and poster printing stays vector at full page size', () => {
  const spec = (key) => {
    const { mm, dpi } = targetSettings(key);
    return publicationSize(render(cellExample(key)), mm, dpi);
  };
  const slide = spec('slide'), poster = spec('poster');
  assert.deepEqual([slide.px, slide.py, slide.rasterOK], [1920, 1080, true]);
  assert.deepEqual([poster.width, poster.height, poster.rasterOK], [1219.2, 914.4, false]);
  assert.match(poster.svg, /width="1219.2mm" height="914.4mm"/);
  assert.match(spec('aacr').svg, /width="914.4mm" height="685.8mm"/);
  assert.throws(() => publicationSize(poster.svg, 1501));
});

test('Journal text limits include their endpoints and exclude Nature panel letters only', () => {
  const data = { width: 960, texts: [4.9, 5, 7, 7.1, 8].map((size) => ({
    units: size / pointsPerUnit(89, 960), panelLetter: size === 8,
  })), lines: [], collisions: [] };
  assert.deepEqual(audit(data, 89).issues.map((i) => i.kind), ['size']);
  const checked = audit(data, 89, targetSettings('nature'), printTargets.get('nature'));
  assert.deepEqual(checked.issues.map((i) => i.kind), ['size', 'large']);
  assert.match(checked.issues[1].detail, /7.10 pt/);
  assert.equal(audit(data, 89, targetSettings('plos'), printTargets.get('plos')).issues.length, 4);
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
