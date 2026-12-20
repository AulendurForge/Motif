import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPalette, PaletteLibrary, recentColors, colorTargets } from '../src/palettes.js';
import { apply } from '../src/model.js';
import { signaling } from '../src/templates.js';

const sample = { version: 1, name: 'Conditions', colors: ['#ae14cc', '#334455'] };
test('A portable palette admits only a name, file version and explicit six-digit colors', () => {
  assert.deepEqual(readPalette({ ...sample, colors: [...sample.colors, '#AE14CC'] }), sample);
  for (const changes of [{ name: ' ' }, { name: 'A\nB' }, { version: 2 }, { note: 'Lab info' },
    { colors: ['url(https://example.org)'] }, { colors: [] }, { colors: Array(25).fill('#112233') }])
    assert.throws(() => readPalette({ ...sample, ...changes }), /palette/);
  let recent = [];
  for (let i = 0; i < 10; i++) recent = recentColors(recent, '#aabbc' + i);
  assert.deepEqual(recentColors(recent, '#AABBC4'), ['#aabbc4', '#aabbc9', '#aabbc8', '#aabbc7',
    '#aabbc6', '#aabbc5', '#aabbc3', '#aabbc2']);
  assert.deepEqual(recentColors(recent, 'none'), recent);
});

test('The palette library is opt-in and handles blocked browser storage and corrupt data', () => {
  const db = new Map();
  const library = new PaletteLibrary(() => ({
    getItem: (key) => db.get(key) ?? null, setItem: (key, value) => db.set(key, value),
    removeItem: (key) => db.delete(key),
  }));
  assert.deepEqual(library.list(), []);
  assert.equal(db.size, 0);
  library.save(sample);
  library.save({ ...sample, name: 'Second' });
  const replacement = library.save({ ...sample, colors: ['#003366'] });
  assert.deepEqual(library.list(), [replacement, { ...sample, name: 'Second' }]);
  library.remove('Conditions');
  library.remove('Second');
  assert.equal(db.size, 0);
  const broken = new PaletteLibrary(() => ({ getItem: () => 'invalid' }));
  assert.throws(() => broken.save(sample), /Cannot open/);
  const full = new PaletteLibrary(() => ({ getItem: () => null, setItem: () => { throw Error('Quota'); } }));
  assert.throws(() => full.save(sample), /Could not save/);
  const blocked = new PaletteLibrary(() => { throw Error('Storage unavailable'); });
  assert.throws(() => blocked.list(), /still import/);
});

test('Applying a palette changes selected appearances, arrow line or background only', () => {
  const f = signaling(), p = f.panels[0], nodes = p.nodes.slice(0, 3);
  const color = sample.colors[0];
  const change = (items, edge, key) => {
    const target = colorTargets(f, p, items, edge).find((t) => t.key === key);
    const next = apply(f, target.operations(color));
    assert.deepEqual(next.entities, f.entities);
    return next.panels[0];
  };
  assert.deepEqual(change(nodes, null, 'textColor').nodes, p.nodes.map((n, i) =>
    i < 3 ? { ...n, textColor: color } : n));
  assert.deepEqual(change([], p.edges[0], 'stroke').edges[0], { ...p.edges[0], stroke: color });
  assert.deepEqual(change([], null, 'background'), { ...p, background: color });
});
