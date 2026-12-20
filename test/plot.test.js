import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Resvg } from '@resvg/resvg-js';
import { isPlot, encodePlot, readPlot, plotSVG } from '../src/plot.js';
import { checkImage, verifyImages } from '../src/media.js';
import { apply } from '../src/model.js';
import { render } from '../src/render.js';
import { blank } from '../src/templates.js';
import { sharedProject, artworkSVG } from '../src/sharing.js';

const common = { fill: '#168dab', stroke: 'none', width: 1, cap: 'butt', join: 'round' };
const title = { ...common, type: 'text', x: 3, y: 10, text: 'A < B & C', size: 8, font: 'Arial',
  weight: 400, italic: false, anchor: 'start' };
const chart = { view: [0, 0, 100, 60], items: [
  { ...common, type: 'path', d: 'M0 15H100V60H0Z', clip: { box: [0, 0, 64, 58] } }, title,
] };
const key = 'f'.repeat(32), src = encodePlot(chart);
const base = apply(blank('Data', 200, 200), [
  { op: 'addEntity', entity: { id: 'plot', shape: 'image', color: 'teal', media: key, plotSize: { w: 100, h: 60 }, label: 'Plot' } },
  { op: 'addNode', panel: 'A', node: { id: 'plot', entity: 'plot', x: 100, y: 100, w: 100, h: 60 } },
]);
test('Only typed plot geometry and plain text survive the media boundary', () => {
  assert.ok(isPlot(src));
  assert.deepEqual(readPlot(src), chart);
  checkImage(key, src);
  assert.throws(() => checkImage(key, '<svg/>'));
  assert.throws(() => checkImage(key, src.replace('#168dab', 'url(#a)')));
  assert.throws(() => checkImage(key, src.replace('M0 15H100V60H0Z', 'invalid path')));
  assert.throws(() => encodePlot({ ...chart, items: [{ ...title, href: 'other' }] }));
  assert.throws(() => verifyImages(base, () => encodePlot({ ...chart, view: [0, 0, 45, 45] })), /dimensions/);
  assert.doesNotMatch(render(base), /A &lt; B/);
  assert.equal(sharedProject(base).entities[0].shape, 'rect');
  const included = sharedProject(base, { includeImages: true }, () => src);
  assert.deepEqual(Object.values(included.images), [src]);
  const exported = artworkSVG(render(base, null, { images: new Map([[key, src]]) }));
  assert.match(exported, /A &lt; B &amp; C/);
  assert.doesNotMatch(exported, /data-plot-row|<image|motif-plot/);
  assert.ok(plotSVG(src, 'first', 200, 120).includes('scale(2 2)'));
  const { pixels } = new Resvg(exported, { font: { loadSystemFonts: false } }).render();
  assert.equal(pixels[(100 * 200 + 80) * 4], 0x16);
  assert.equal(pixels[(100 * 200 + 128) * 4], 0xff);
});
