import { cellBiologyFigure } from '../scripts/cell-biology.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { validate, apply } from '../src/model.js';
import { render, warnings } from '../src/render.js';
import { creditRecord } from '../src/credits.js';
import { blank, templates } from '../src/templates.js';
import { planSketch } from '../src/sketch.js';
import { sourceRoot } from '../src/library.js';
import pack from '../src/bioicons.json' with { type: 'json' };
import pkg from '../package.json' with { type: 'json' };
const read = (path) => readFileSync(path, 'utf8');

test('The portable editor equals the static build and includes software and artwork terms', () => {
  const page = read('Motif.html');
  assert.ok(page === read('dist/index.html'), 'Static and portable builds differ');
  assert.ok(page.includes('data-mode="standalone"'));
  assert.ok(page.includes("connect-src 'none';"));
  for (const path of ['LICENSE', 'LICENSES/Zod.txt', 'LICENSES/esbuild.txt', 'LICENSES/CC0-1.0.txt']) {
    assert.ok(page.includes(read(path).replaceAll('--', '–')), path);
  }
  assert.doesNotMatch(
    page,
    /<script[^>]+src=|<link[^>]+rel="stylesheet"|\/\*(APP|CSS|LOGO|FAVICON)\*\//i,
  );
  assert.ok(page.includes('Motif ' + pkg.version));
  assert.ok(read('CITATION.cff').includes('version: "' + pkg.version + '"'));
});

test('Illustration IDs, provenance links, and SVG digests match the CC0 manifest', () => {
  const lines = read('artwork/bioicons.csv').trim().split('\n').slice(1);
  const records = new Map(lines.map((row) => [row.split(',')[0], row]));
  assert.equal(lines.length, pack.assets.length);
  assert.equal(records.size, pack.assets.length);
  const csv = (s) => (/[",\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s);
  for (const a of pack.assets) {
    const prefix =
      [a.id, a.name, a.author, a.category, 'CC0-1.0', sourceRoot + a.source].map(csv).join(',') + ',';
    const line = records.get(a.id);
    assert.ok(line?.startsWith(prefix), a.id);
    const [raw, normalized] = line.slice(prefix.length).split(',');
    assert.match(raw, /^[0-9a-f]{64}$/);
    assert.equal(normalized, createHash('sha256').update(a.body).digest('hex'));
  }
});

test('Published projects contain only reproducible example material', () => {
  const start = blank('Signaling sketch');
  const files = new Map([
    ['mapk', 'signal'],
    ['animal-cell', 'cell'],
    ['gene-expression', 'expression'],
    ['membrane', 'transport'],
  ]);
  const expected = Object.fromEntries(
    [...files].map(([n, id]) => [n, templates.find((t) => t[0] === id)[2]()]),
  );
  expected['cell-biology'] = cellBiologyFigure();
  assert.ok(read('examples/cell-biology.svg').trim() === render(expected['cell-biology']));
  assert.equal(readFileSync('examples/cell-biology.pdf').subarray(0, 5).toString(), '%PDF-');
  expected.sketch = apply(
    start,
    planSketch(start, { source: 'RAS -> RAF -> MEK -> ERK\nInhibitor -| MEK', panel: 'A' }).operations,
  );
  const names = readdirSync('examples')
    .filter((n) => n.endsWith('.json'))
    .sort();
  assert.deepEqual(
    names,
    Object.keys(expected)
      .map((n) => n + '.motif.json')
      .sort(),
  );
  for (const [name, figure] of Object.entries(expected)) {
    const doc = JSON.parse(read('examples/' + name + '.motif.json'));
    assert.deepEqual(doc, figure);
    assert.deepEqual(warnings(validate(doc)), []);
    assert.doesNotMatch(render(doc), /data:image|NaN|undefined|Infinity/);
  }
  assert.equal(readFileSync('examples/mapk.pdf').subarray(0, 5).toString(), '%PDF-');
});

test('The source record includes placed creators and imported image reminders without private notes', () => {
  const a = pack.assets[0];
  const f = apply(blank(), [
    { op: 'placeAsset', panel: 'A', asset: a.id, id: 'one', x: 120, y: 220 },
    {
      op: 'addEntity',
      entity: {
        id: 'photo',
        media: 'a'.repeat(32),
        label: 'Sensitive title',
        shape: 'image',
        color: 'slate',
      },
    },
    { op: 'addNode', panel: 'A', node: { entity: 'photo', id: 'SensitiveID', x: 420, y: 220 } },
    {
      op: 'addEdge',
      panel: 'A',
      edge: { id: 'link', from: 'one', to: 'SensitiveID', relation: 'arrow', note: 'Sensitive note' },
    },
  ]);
  const report = creditRecord(f, pkg.version);
  assert.equal(report.imported, 1);
  assert.equal(report.external, 1);
  assert.ok(report.text.includes(a.author) && report.text.includes(sourceRoot + a.source));
  assert.match(report.text, /confirm the source/);
  assert.match(report.text, /Panel A · object 2/);
  assert.doesNotMatch(report.text, /Sensitive|aaaaaaa/);
});

test('Relative documentation links and local illustrations resolve', () => {
  for (const dir of ['.', 'docs', 'artwork', 'examples', '.github']) {
    for (const filename of readdirSync(dir).filter((n) => n.endsWith('.md'))) {
      const path = dir + '/' + filename,
        text = read(path);
      for (const match of text.matchAll(/(?:\]\(|(?:src|srcset|href)=")([^)"\s]+)[)"]/g)) {
        const url = match[1].split('#')[0];
        if (!url || /^[a-z]+:/.test(url)) continue;
        assert.ok(existsSync(resolve(dirname(path), decodeURIComponent(url))), path + ' → ' + url);
      }
    }
  }
});
