import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { sourceExample } from '../scripts/source-example.js';
import { practiceFiles } from '../scripts/practice.js';
import { validate, apply } from '../src/model.js';
import { warnings } from '../src/render.js';
import { referenceRows } from '../src/handoff.js';
import { placement } from '../src/fragments.js';
import { blank } from '../src/templates.js';
import { citation } from '../src/citations.js';

const dir = 'examples/interaction-sources/';
const read = (name) => readFileSync(dir + name, 'utf8');

test('The review kit is deterministic, synthetic and keeps the two conditions linked', () => {
  const sample = practiceFiles();
  assert.deepEqual(sample, practiceFiles());
  const { images, ...doc } = JSON.parse(sample.project);
  const f = validate(doc);
  assert.deepEqual(warnings(f), []);
  assert.deepEqual(Object.values(images), ['data:image/png;base64,' + sample.png]);
  assert.deepEqual(f.panels.map((p) => p.nodes.find((n) => n.id === 'Relay').phosphorylated), [false, true]);
  assert.deepEqual(f.panels[0].nodes.map((n) => n.entity), f.panels[1].nodes.map((n) => n.entity));
  assert.match(sample.proof, /width="89mm"/);
  assert.doesNotMatch(sample.proof, /data-node|data-edge|data-panel|data-controls/);
  assert.doesNotMatch(sample.project, /Draft comment|OldName|Working copy/);
  assert.ok(f.panels.every((p) => p.edges.every((e) => !e.note && !e.sources)));
});

test('Source example, table, editable assembly and 89 mm proof match the generator and share no private fields', () => {
  const files = sourceExample();
  assert.deepEqual(readdirSync(dir).sort(), ['README.md', ...Object.keys(files)].sort());
  for (const [file, contents] of Object.entries(files)) {
    assert.equal(read(file), contents);
    assert.doesNotMatch(contents, /data:image|base64|undefined|NaN|Infinity/);
  }
  const proof = read('proof-89mm.svg');
  assert.match(proof, /width="89mm" height="39.16mm"/);
  assert.doesNotMatch(proof, /data-node|data-edge|data-panel|data-controls/);
  assert.equal((proof.match(/>\[\d\]<\/text>/g) || []).length, 2);
  for (const match of proof.matchAll(/font-size="([\d.]+)"/g))
    assert.ok(Number(match[1]) * 89 / 600 * 72 / 25.4 >= 5);
  for (const file of ['figure.motif.json', 'assembly.motif.json']) {
    const doc = validate(JSON.parse(read(file)));
    assert.deepEqual(warnings(doc), []);
    const rows = referenceRows(doc);
    assert.equal(rows.length, 2);
    assert.deepEqual(rows.map((r) => [r.from, r.to]), [['RAF', 'MEK'], ['MEK', 'ERK']]);
    for (const e of doc.panels[0].edges) {
      assert.equal(e.note, '');
      assert.ok(e.sources?.length);
      for (const s of e.sources) {
        assert.ok(s.description && citation(s.ref));
        assert.ok(read('README.md').includes(citation(s.ref).url));
      }
    }
    assert.ok(doc.entities.every((e) => e.shape !== 'image' && doc.panels[0].nodes.some((n) => n.entity === e.id)));
  }
  const part = validate(JSON.parse(read('assembly.motif.json'))), f = blank();
  const result = apply(f, placement(f, f.panels[0], part, { x: 450, y: 320 }).operations);
  assert.deepEqual(referenceRows(result), referenceRows(part));
  assert.equal(result.panels[0].nodes.length, 3);
});
