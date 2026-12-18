import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { Resvg } from '@resvg/resvg-js';
import { artwork, detailColors } from '../src/art.js';
import { apply, validate } from '../src/model.js';
import { render, warnings } from '../src/render.js';
import { assets, byId, searchAssets, acceptsMark, canDock } from '../src/library.js';
import { cellBiology, collection } from '../src/illustrations/catalog.js';
import { creditRecord } from '../src/credits.js';
import { blank } from '../src/templates.js';
import { planSketch } from '../src/sketch.js';
import { cellBiologyFigure, individualSVG } from '../scripts/cell-biology.js';

const art = (id, n = {}) => {
  const { color, label } = byId.get(id);
  return artwork({ shape: id, color, label }, n, 'proof');
};
const font = { loadSystemFonts: false };

test('The cell biology filter returns exactly 50 unique native drawings in index order', () => {
  assert.equal(assets.filter((a) => !a.body).length, 117);
  assert.equal(cellBiology.length, 50);
  assert.deepEqual(searchAssets('', collection), cellBiology);
  for (const [i, a] of cellBiology.entries()) {
    assert.equal(a.priority, i + 1);
    assert.equal(byId.get(a.id), a);
    assert.ok(!a.body && !a.source && a.description);
    assert.equal(searchAssets(a.name)[0]?.id, a.id);
    assert.equal(searchAssets(a.id, a.category)[0]?.id, a.id);
  }
  const first = (query) => searchAssets(query)[0]?.id;
  for (const q of ['mical-l1', 'MICAL‑L1', 'mical l1', 'micall1', 'MICAL-like protein 1'])
    assert.equal(first(q), 'mical-l1', q);
  for (const q of ['MICAL1', 'MICAL-1']) assert.ok(!searchAssets(q).some((a) => a.id === 'mical-l1'));
  for (const [q, id] of Object.entries({
    actin: 'f-actin',
    'G actin': 'g-actin',
    'filamentous actin': 'f-actin',
    autophagosomes: 'autophagosome',
    'isolation membrane': 'phagophore',
    SQSTM1: 'p62',
    'LC3-PE': 'lc3-ii',
    PACSIN2: 'syndapin2',
    'EHD 1': 'ehd1',
    'Rab 8': 'rab',
    'Arp2/3': 'arp2-3',
    scissor: 'scissors',
    'cut site': 'cut-site',
  }))
    assert.equal(first(q), id, q);
  assert.deepEqual(
    searchAssets('scissors').map((a) => a.id),
    ['scissors', 'cut-site'],
  );
  assert.ok(!searchAssets('G-actin').some((a) => a.id === 'f-actin'));
});

test('Standalone SVGs are distinct, transparent and fit inside each selection at default size', () => {
  const visualHashes = new Set();
  for (const a of cellBiology) {
    const svg = individualSVG(a);
    assert.match(svg, /CC0-1.0/);
    assert.doesNotMatch(
      svg,
      /NaN|undefined|Infinity|<image|<text|<script|<foreignObject|\bhref=|\bon\w+=|url\(/i,
    );
    // Leave three units on all sides. A pixel in that space is an overrun
    // even if the exported SVG viewBox would otherwise hide the problem.
    const { width, height, pixels } = new Resvg(svg, {
      font,
      fitTo: { mode: 'zoom', value: 2 },
    }).render();
    assert.equal(width, (a.w + 6) * 2);
    assert.equal(height, (a.h + 6) * 2);
    let ink = 0;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] < 16) continue;
      const index = (i - 3) / 4,
        x = index % width,
        y = Math.floor(index / width);
      if (x < 6 || y < 6 || x >= width - 6 || y >= height - 6)
        assert.fail(a.id + ' crosses its selection at ' + x + ', ' + y);
      ink++;
    }
    assert.ok(ink > width * height * 0.045, a.id + ' is empty or too faint');
    visualHashes.add(createHash('sha256').update(pixels).digest('hex'));
    const changed = art(a.id, { fill: '#123456', stroke: '#abcdef', lineWidth: 3.5 });
    assert.ok(changed.includes('#123456') && changed.includes('#abcdef'), a.id);
    assert.doesNotMatch(art(a.id, { fill: 'none' }), /fill="#/);
    assert.doesNotMatch(art(a.id, { w: 5000, h: 8 }), /NaN|Infinity|undefined/);
  }
  assert.equal(visualHashes.size, 50);
});

test('Changing a detail color and an editable caption survives saving and reopening without changing another copy', () => {
  const f = cellBiologyFigure();
  const key = 'autophagosome',
    p = f.panels[0].id;
  const e = f.entities.find((a) => a.shape === key);
  assert.equal(f.panels[0].nodes.filter((n) => byId.get(n.entity)?.collection).length, 50);
  assert.deepEqual(warnings(f), []);
  assert.ok(detailColors(e, {}).includes('#ffc1ab'));
  const copy = apply(f, [
    { op: 'addNode', panel: p, node: { id: 'copy', entity: key, x: 141, y: 231, placement: 'top' } },
    {
      op: 'editNode',
      panel: p,
      id: 'copy',
      changes: { recolor: '#ffc1ab:#010203', labelOverride: 'Cargo A', rotation: 15, flip: true },
    },
  ]);
  const restored = validate(JSON.parse(JSON.stringify(copy)));
  assert.deepEqual(copy, restored);
  const svg = render(restored);
  assert.ok(svg.includes('>Cargo A</text>') && svg.includes('>Autophagosome</text>'));
  assert.ok(svg.includes('fill="#010203"') && svg.includes('fill="#ffc1ab"'));
  const record = creditRecord(restored, 'test');
  assert.equal(record.external, 0);
  assert.equal(record.imported, 0);
  for (const a of cellBiology) assert.ok(record.text.includes(a.name), a.name);
});

test('Widening a filament adds repeat units. Scaling both dimensions keeps the repeat count stable', () => {
  for (const id of ['f-actin', 'actin-bundle', 'microtubule', 'intermediate-filament']) {
    const { w, h } = byId.get(id);
    const count = (width, height) => art(id, { w: width, h: height }).split('<path').length;
    assert.ok(count(2 * w, h) > count(w, h), id);
    assert.equal(count(2 * w, 2 * h), count(w, h), id);
    assert.ok(count(5000, 8) < 1500, id);
  }
});

test('The new membrane proteins dock and molecular marks attach to the intended targets', () => {
  for (const id of ['lamp1', 'transferrin-receptor']) {
    assert.ok(canDock(id));
    const f = apply(blank(), [
      { op: 'placeAsset', panel: 'A', asset: 'membrane', id: 'm', x: 320, y: 210, w: 400 },
      { op: 'placeAsset', panel: 'A', asset: id, id: 'r', x: 320, y: 210 },
      { op: 'editNode', panel: 'A', id: 'r', changes: { dock: 'm', anchor: 0.25 } },
      { op: 'editNode', panel: 'A', id: 'm', changes: { rotation: 90, x: 265 } },
    ]);
    const r = f.panels[0].nodes[1];
    assert.deepEqual([r.x, r.y, r.rotation], [265, 110, 90]);
  }
  for (const id of ['mical-l1', 'rab', 'ehd1', 'g-actin', 'lc3-ii']) assert.ok(acceptsMark(id), id);
  for (const id of ['autophagosome', 'scissors', 'membrane', 'cut-site'])
    assert.ok(!acceptsMark(id), id);
});

test('Illustrated sketches use exact names, preserve input labels and leave ambiguous names generic', () => {
  const f = blank();
  const source = 'EHD1 -- MICALL1 -- Syndapin 2\nMICALL1 -- Unknown';
  for (const vertical of [true, false]) {
    const plan = planSketch(f, { source, vertical, illustrations: true });
    const result = apply(f, plan.operations);
    assert.deepEqual(
      result.entities.map((e) => e.shape),
      ['ehd1', 'mical-l1', 'syndapin2', 'protein'],
    );
    assert.equal(result.entities[1].label, 'MICALL1');
    assert.equal(result.panels[1].nodes[0].placement, vertical ? 'right' : 'bottom');
    assert.equal(result.panels[1].edges.length, 3);
    assert.deepEqual(warnings(result), []);
    assert.doesNotMatch(render(result), /NaN|Infinity|undefined/);
  }
  const plain = apply(f, planSketch(f, { source }).operations);
  assert.ok(plain.entities.every((e) => e.shape === 'protein'));
  const states = apply(
    f,
    planSketch(f, { source: 'actin -- MICAL1 -- LC3', illustrations: true }).operations,
  );
  assert.ok(states.entities.every((e) => e.shape === 'protein'));
  for (const a of cellBiology) {
    const plan = planSketch(f, { source: a.name + ' [arrow] Product', illustrations: true });
    const next = apply(f, plan.operations);
    assert.equal(next.entities[0].shape, a.id, a.name);
    assert.deepEqual(warnings(next), [], a.name);
  }
});
