import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { blank, signaling } from '../src/templates.js';
import { assets } from '../src/library.js';
import { render } from '../src/render.js';
import { apply, validate } from '../src/model.js';
import { planSketch } from '../src/sketch.js';
import { publicationSize } from '../src/publication.js';
import * as sharing from '../src/sharing.js';

const pixels = (s) => new Resvg(s, { fitTo: { mode: 'width', value: 720 } }).render().pixels;

test('A revised sketch keeps stable working IDs but exports only the current lettering', () => {
  const project = blank();
  const sketch = planSketch(project, { panel: 'A', source: 'InternalDraft42 -> B' });
  const f = apply(project, [
    ...sketch.operations,
    { op: 'editEntity', id: 'InternalDraft42', changes: { label: 'Public label' } },
    { op: 'addEdge', panel: 'A', edge: {
      id: 'OldHypothesis', from: 'B', to: 'InternalDraft42', relation: 'inhibits', bend: 140,
      note: 'Private evidence',
    } },
    { op: 'duplicatePanel', panel: 'A', id: 'HiddenGroup', title: 'Comparison' },
  ]);
  const privateSVG = render(f);
  assert.match(privateSVG, /data-node="InternalDraft42"/);
  for (const svg of [privateSVG, render(f, null, { focus: 'HiddenGroup' }),
    publicationSize(privateSVG, 89).svg]) {
    const exported = sharing.artworkSVG(svg);
    assert.doesNotMatch(exported, /InternalDraft42|OldHypothesis|HiddenGroup|Private evidence| data-/);
    assert.match(exported, /<text [^>]*>Public label<\/text>/);
    assert.deepEqual(pixels(exported), pixels(svg));
  }
  assert.equal(render(f), privateSVG);
});

test('Cleaning an SVG preserves internal artwork references and literal text', () => {
  const symbol = assets.find((a) => a.body?.includes('url(#'));
  assert.ok(symbol);
  const f = apply(signaling(), [
    { op: 'placeAsset', asset: symbol.id, id: 'PrivateIcon', panel: 'A', x: 930, y: 90 },
    { op: 'editEntity', id: 'erk', changes: { label: 'data-node="literal" & ERK' } },
  ]);
  const raw = render(f);
  const exported = sharing.artworkSVG(raw);
  assert.match(exported, /url\(#clip0\)/);
  assert.match(exported, /data-node=&quot;literal&quot; &amp; ERK/);
  assert.doesNotMatch(exported, /PrivateIcon/);
  assert.deepEqual(pixels(exported), pixels(raw));
});

test('A clean project drops unplaced entities, private names and notes while retaining all links', () => {
  const f = apply(signaling(), [
    { op: 'addEntity', entity: { id: 'OrphanID', label: 'DraftLabel42', shape: 'protein', color: 'blue' } },
    { op: 'editNode', panel: 'A', id: 'raf', changes: { group: 'OldBatchName' } },
    { op: 'editNode', panel: 'A', id: 'mek', changes: { group: 'OldBatchName' } },
    { op: 'editPanel', panel: 'A', changes: { title: 'HiddenWorkingTitle' } },
    { op: 'editEdge', panel: 'A', id: 'raf-mek', changes: {
      label: 'HiddenArrow', hideLabel: true, note: 'Private evidence', proposed: true,
    } },
    { op: 'duplicatePanel', panel: 'A', id: 'WorkCopy', title: 'HiddenCondition' },
    { op: 'editNode', panel: 'WorkCopy', id: 'erk', changes: { labelOverride: 'Local label' } },
  ]);
  const snapshot = structuredClone(f);
  const clean = sharing.sharedProject(f, { title: 'Public comparison' });
  assert.deepEqual(f, snapshot);
  const json = JSON.stringify(clean);
  assert.doesNotMatch(json, /OrphanID|DraftLabel42|OldBatchName|WorkCopy|HiddenWorkingTitle|HiddenCondition|Private evidence|HiddenArrow|raf-mek|Reactome/);
  const restored = validate(JSON.parse(json));
  assert.equal(restored.title, 'Public comparison');
  assert.deepEqual(pixels(render(restored)), pixels(render(f)));
  const [a, b] = restored.panels;
  const pos = (id) => f.panels[0].nodes.findIndex((n) => n.id === id);
  assert.equal(a.nodes[pos('rtk')].dock, a.nodes[pos('membrane')].id);
  assert.equal(a.nodes[pos('erk')].entity, b.nodes[pos('erk')].entity);
  assert.equal(b.nodes[pos('erk')].labelOverride, 'Local label');
  assert.ok(a.nodes[pos('mek')].group);
  assert.equal(a.nodes[pos('raf')].group, a.nodes[pos('mek')].group);
  const link = b.edges.find((e) => e.proposed);
  assert.equal(link.from, b.nodes[pos('raf')].id);
  assert.equal(link.to, b.nodes[pos('mek')].id);
  assert.match(JSON.stringify(sharing.sharedProject(f, { includeNotes: true })), /Private evidence/);
});

test('Unused shared names and invisible overrides stay out of a local-only revision', () => {
  const start = blank();
  const f = apply(start, [
    ...planSketch(start, { panel: 'A', source: 'WorkingLabel -> Partner' }).operations,
    { op: 'editNode', panel: 'A', id: 'WorkingLabel', changes: { labelOverride: 'New name' } },
    { op: 'editNode', panel: 'A', id: 'Partner', changes: { opacity: 0, labelOverride: 'DraftOnly' } },
  ]);
  const copy = sharing.sharedProject(f);
  assert.doesNotMatch(JSON.stringify(copy), /WorkingLabel|DraftOnly|Partner/);
  assert.equal(copy.panels[0].nodes[0].labelOverride, 'New name');
  assert.deepEqual(pixels(render(copy)), pixels(render(f)));
});

test('A shared image is a placeholder unless the author includes the original file', () => {
  const media = 'a'.repeat(32);
  const original = 'data:image/png;base64,iVBORw0KGgo=';
  const f = apply(blank(), [
    { op: 'addEntity', entity: { id: 'OldImage', shape: 'image', label: 'HiddenFile', color: 'blue', media } },
    { op: 'addNode', panel: 'A', node: { id: 'Specimen', entity: 'OldImage', x: 200, y: 140, w: 90, h: 60 } },
    { op: 'duplicatePanel', panel: 'A', id: 'PrivateCopy', title: 'Condition' },
  ]);
  const noPhotos = sharing.sharedProject(f);
  assert.doesNotMatch(JSON.stringify(noPhotos), /Specimen|OldImage|HiddenFile|base64|media|PrivateCopy/);
  assert.equal(validate(noPhotos).panels[1].nodes[0].w, 90);
  const { images, ...doc } = sharing.sharedProject(f, { includeImages: true }, (k) => k === media && original);
  const e = validate(doc).entities[0];
  assert.notEqual(e.media, media);
  assert.equal(e.shape, 'image');
  assert.deepEqual(images, { [e.media]: original });
  assert.throws(() => sharing.sharedProject(f, { includeImages: true }, () => null), /missing/);
});
