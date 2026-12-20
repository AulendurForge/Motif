import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply, validate } from '../src/model.js';
import { citation } from '../src/citations.js';
import { blank } from '../src/templates.js';
import { planSketch } from '../src/sketch.js';
import { sharedProject } from '../src/sharing.js';
import { handoffFiles, referenceRows, referenceCSV } from '../src/handoff.js';
import { zip, crc32 } from '../src/archive.js';

const start = blank();
const data = apply(start, [
  ...planSketch(start, { panel: 'A', source: 'PrivateDraft -> B' }).operations,
  { op: 'editEntity', id: 'PrivateDraft', changes: { label: 'Visible label' } },
  { op: 'editEdge', panel: 'A', id: 'link', changes: {
    note: 'Do not share', proposed: true, sources: [
      { ref: 'PMID: 8413257', description: 'A single, "selected" source' },
      { ref: 'https://example.org/omitted', description: 'Other entry' },
    ],
  } },
  { op: 'duplicatePanel', panel: 'A', id: 'PrivatePanel', title: 'Draft panel' },
  { op: 'editNode', panel: 'PrivatePanel', id: 'PrivateDraft', changes: { labelOverride: 'Hidden label', placement: 'hidden' } },
]);

test('Identifiers are checked offline and contact details are not accepted as link credentials', () => {
  for (const value of ['10.1128/mcb.13.11.6615-6620.1993', 'doi:10.1016/example', 'https://doi.org/10.5555/ABC'])
    assert.equal(citation(value).kind, 'DOI');
  for (const value of ['PMID: 8413257', '8413257', 'PMID 8413257'])
    assert.equal(citation(value).url, 'https://pubmed.ncbi.nlm.nih.gov/8413257/');
  for (const value of ['', 'PMID: 0', '10.abs/xx', 'http://a:b@example.org/paper', 'file:///local',
    'https://doi.org/incomplete', 'C:/private', 'mailto:a@b.c']) assert.equal(citation(value), null, value);
  assert.throws(() => apply(data, [{ op: 'editEdge', panel: 'A', id: 'link',
    changes: { sources: [{ ref: 'PMID: 45' }, { ref: '45' }] } }]), /once/);
});

test('Handoff keeps reviewed references separate from notes, hidden labels and provenance', () => {
  const rows = referenceRows(data);
  assert.equal(rows.length, 4);
  assert.equal(rows[2].from, 'Object 1');
  assert.ok(rows.every((row) => row.proposed));
  assert.equal(rows[2].key, '2.1.1');
  assert.match(referenceCSV(rows), /"A single, ""selected"" source"/);
  assert.ok(referenceCSV([{ ...rows[0], from: '=1+1' }]).includes("'=1+1"));
  const original = JSON.stringify(data);
  const noSources = handoffFiles(data, {}, null, 'test');
  assert.equal(noSources['References.csv'], undefined);
  assert.equal(referenceRows(sharedProject(data)).length, 0);
  const files = handoffFiles(data, { title: 'Handoff', references: new Set(['2.1.1']), mm: 89 }, null, 'test');
  assert.equal(Object.keys(files).length, 4);
  assert.doesNotMatch(JSON.stringify(files), /PrivateDraft|PrivatePanel|Hidden label|Draft panel|Do not share|omitted|Other entry/);
  assert.doesNotMatch(files['Artwork-credits.txt'], /8413257|selected/);
  assert.doesNotMatch(files['Figure.svg'], /8413257|data-node/);
  assert.match(files['Figure.svg'], /width="89mm"/);
  const project = validate(JSON.parse(files['Figure.motif.json']));
  assert.equal(referenceRows(project).length, 1);
  assert.equal(referenceRows(project)[0].panel, 'B');
  assert.equal(referenceCSV(referenceRows(project)), files['References.csv']);
  assert.equal(JSON.stringify(data), original);
});

test('ZIP directory entries, byte offsets and CRCs cover UTF-8 file contents', async () => {
  const files = { 'Figure.svg': '<svg>β → α</svg>', 'References.csv': referenceCSV(referenceRows(data)) };
  const bytes = Buffer.from(await zip(files).arrayBuffer());
  assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
  let offset = bytes.readUInt32LE(bytes.length - 6);
  for (const [name, content] of Object.entries(files)) {
    assert.equal(bytes.readUInt32LE(offset), 0x02014b50);
    const local = bytes.readUInt32LE(offset + 42);
    assert.equal(bytes.readUInt32LE(local), 0x04034b50);
    assert.equal(bytes.readUInt32LE(local + 14), crc32(Buffer.from(content)));
    const start = local + 30 + bytes.readUInt16LE(local + 26);
    assert.equal(bytes.subarray(local + 30, start).toString(), name);
    assert.equal(bytes.subarray(start, start + bytes.readUInt32LE(local + 22)).toString(), content);
    offset += 46 + Buffer.byteLength(name);
  }
  assert.equal(offset, bytes.length - 22);
  assert.throws(() => zip({ '../file': 'x' }), /filename/);
});
