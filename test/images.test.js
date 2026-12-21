import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apply, validate } from '../src/model.js';
import { blank } from '../src/templates.js';
import { proportional, scaledLength } from '../src/raster.js';
import { croppedNode } from '../src/image-tools.js';
import { sharedProject, artworkSVG } from '../src/sharing.js';
import { render } from '../src/render.js';
import { tiffRGB, tiffSize } from '../src/tiff.js';
import { audit } from '../src/preflight.js';

const pixels = { w: 240, h: 120 }, media = 'f'.repeat(32);
const bar = { length: 10, pixelSize: 0.5, unit: 'µm', corner: 'bottom left', color: 'white' };
const base = apply(blank('Data', 480, 300), [
  { op: 'addEntity', entity: { id: 'plot', shape: 'image', color: 'teal', media, pixels, label: 'Plot' } },
  { op: 'addNode', panel: 'A', node: { id: 'plot', entity: 'plot', x: 240, y: 150, ...pixels, bar } },
]);
const change = (f, changes) => apply(f, [{ op: 'editNode', panel: 'A', id: 'plot', changes }]);
const first = (f) => f.panels[0].nodes[0];

test('Proportional edits preserve calibration and source dimensions', () => {
  const resized = change(base, { w: 400 });
  assert.equal(first(resized).h, 200);
  assert.equal(scaledLength(first(resized), pixels), 400 / 12);
  assert.equal(first(change(resized, { h: 170 })).w, 340);
  assert.throws(() => change(base, { keepRatio: false }), /scale bar/);
  const free = change(base, { bar: null, keepRatio: false, w: 300 });
  assert.equal(first(free).h, 120);
  assert.equal(first(change(free, { keepRatio: true })).h, 150);
  assert.throws(() => change(base, { w: 300, h: 120 }), /proportions/);
  assert.throws(() => change(base, { bar: { ...bar, length: 300 } }), /shorter/);
  assert.deepEqual(proportional({ w: 900, h: 2000 }, 'w', 5000), { w: 2250, h: 5000 });
  const data = { width: 480, texts: [], lines: [], collisions: [], images: [{ density: 0.5 }] };
  assert.equal(audit(data, 120).issues[0].detail, '50.8 effective ppi');
});

test('The crop preserves pixel locations, is reversible and is removed with omitted images', () => {
  const area = { x: 60, y: 0, w: 180, h: 120 };
  const cropped = change(base, croppedNode(first(base), pixels, area));
  const n = first(cropped);
  assert.deepEqual([n.x, n.y, n.w, n.h], [270, 150, 180, 120]);
  assert.equal(scaledLength(n, pixels), 20);
  assert.deepEqual(change(cropped, croppedNode(n, pixels, { x: 0, y: 0, ...pixels })), base);
  const rotated = { ...first(base), rotation: 90, flip: true };
  assert.equal(croppedNode(rotated, pixels, area).y, 120);
  assert.throws(() => change(base, { crop: { ...area, w: 200 } }), /within/);
  assert.deepEqual(validate(JSON.parse(JSON.stringify(cropped))), cropped);
  const cleaned = sharedProject(cropped);
  assert.equal(first(cleaned).bar, undefined);
  assert.equal(first(cleaned).crop, undefined);
  assert.equal(cleaned.entities[0].pixels, undefined);
  const svg = artworkSVG(render(cropped, null, { images: new Map([[media, 'test']]) }));
  assert.match(svg, /10 µm/);
  assert.match(svg, /clip-path="url\(#v0n0scrop\)"/);
  assert.doesNotMatch(svg, /data-scale|data-node/);
  assert.doesNotMatch(render(cropped), /10 µm/);
});

test('TIFF stores opaque and transparent RGB samples, dimensions and requested resolution', async () => {
  const data = new Uint8Array([10, 20, 30, 255, 41, 2, 3, 0, 0, 0, 0, 128]);
  const bytes = Buffer.from(await tiffRGB({ width: 3, height: 1, data }, 600).arrayBuffer());
  assert.equal(bytes.length, tiffSize(3, 1));
  assert.equal(bytes.readUInt32LE(0), 0x002a4949);
  const fields = new Map();
  for (let i = 0; i < bytes.readUInt16LE(8); i++)
    fields.set(bytes.readUInt16LE(10 + 12 * i), bytes.readUInt32LE(18 + 12 * i));
  assert.equal(fields.get(256), 3);
  assert.equal(fields.get(257), 1);
  assert.equal(fields.get(296), 2);
  for (const id of [282, 283]) assert.equal(bytes.readUInt32LE(fields.get(id)), 600);
  assert.deepEqual([...bytes.subarray(fields.get(273))], [10, 20, 30, 255, 255, 255, 127, 127, 127]);
});
