import { z } from 'zod';

// Store only typed geometry, colors, transforms and plain text. Original XML,
// identifiers, stylesheets and metadata never become project or DOM content.
const prefix = 'motif-plot-v1\n';
export const isPlot = (src) => typeof src === 'string' && src.startsWith(prefix);
const coord = z.number().min(-1e7).max(1e7);
const positive = z.number().positive().max(1e7);
const matrix = z.tuple([coord, coord, coord, coord, coord, coord]);
const paint = z.string().regex(/^(?:none|#[a-f0-9]{6}(?:[a-f0-9]{2})?)$/i);
const box = z.tuple([coord, coord, positive, positive]);
const opacity = z.number().min(0).max(1);
const common = {
  transform: matrix.optional(),
  clip: z.strictObject({ box, transform: matrix.optional() }).optional(),
  fill: paint,
  stroke: paint,
  width: z.number().min(0).max(1e5),
  opacity: opacity.optional(),
  fillOpacity: opacity.optional(),
  strokeOpacity: opacity.optional(),
  dash: z.array(z.number().nonnegative().max(1e6)).max(100).optional(),
  offset: coord.optional(),
  cap: z.enum(['butt', 'round', 'square']),
  join: z.enum(['miter', 'round', 'bevel']),
  rule: z.enum(['nonzero', 'evenodd']).optional(),
};
const curve = z.strictObject({
  ...common, type: z.literal('path'),
  d: z.string().max(500000).regex(/^[Mm][0-9 MmLlHhVvCcSsQqTtAaZzEe.,+\-]+$/),
});
const label = z.strictObject({
  ...common, type: z.literal('text'),
  x: coord, y: coord, size: positive,
  text: z.string().max(500).regex(/^[^\x00-\x1f\x7f]*$/),
  font: z.string().max(200).regex(/^[a-zA-Z0-9 _,'".-]+$/),
  weight: z.number().int().min(1).max(1000), italic: z.boolean(),
  anchor: z.enum(['start', 'middle', 'end']),
  baseline: z.enum(['auto', 'middle', 'central', 'alphabetic', 'hanging', 'text-after-edge', 'text-before-edge']).optional(),
});
const schema = z.strictObject({
  view: box, items: z.array(z.discriminatedUnion('type', [curve, label])).min(1).max(4000),
});
export function encodePlot(input) {
  const src = prefix + JSON.stringify(schema.parse(input));
  if (src.length > 3000000) throw Error('Simplify the vector plot to less than 3 MB.');
  return src;
}
const cache = new Map();
export function readPlot(src) {
  if (cache.has(src)) return cache.get(src);
  if (!isPlot(src) || src.length > 3000000) throw Error('Invalid vector plot.');
  const plot = schema.parse(JSON.parse(src.slice(prefix.length)));
  if (cache.size >= 5) cache.delete(cache.keys().next().value);
  cache.set(src, plot);
  return plot;
}
const esc = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
const matrixAttr = (m) => m ? ` transform="matrix(${m.join(' ')})"` : '';
const attr = (name, value) => value === undefined ? '' : ` ${name}="${value}"`;
const rect = ([x, y, width, height]) => `<rect x="${x}" y="${y}" width="${width}" height="${height}"/>`;
export function plotSVG(src, uid, w, h) {
  const { view: [x, y, width, height], items } = readPlot(src);
  const defs = [`<clipPath id="${uid}plot">${rect([x, y, width, height])}</clipPath>`];
  const body = items.map((a, i) => {
    const common = matrixAttr(a.transform) +
      ` fill="${a.fill}" stroke="${a.stroke}" stroke-width="${a.width}" stroke-linecap="${a.cap}" stroke-linejoin="${a.join}"` +
      attr('opacity', a.opacity) + attr('fill-opacity', a.fillOpacity) + attr('stroke-opacity', a.strokeOpacity) +
      attr('stroke-dasharray', a.dash?.join(' ')) + attr('stroke-dashoffset', a.offset) + attr('fill-rule', a.rule);
    const svg = a.type === 'path' ? `<path d="${a.d}"${common}/>` :
      `<text data-plot-row="${i}" x="${a.x}" y="${a.y}" font-size="${a.size}" text-anchor="${a.anchor}" font-family="${esc(a.font)}" font-style="${a.italic ? 'italic' : 'normal'}" font-weight="${a.weight}"${attr('dominant-baseline', a.baseline)}${common}>${esc(a.text)}</text>`;
    if (!a.clip) return svg;
    const id = uid + 'bound' + i;
    defs.push(`<clipPath id="${id}"${matrixAttr(a.clip.transform)}>${rect(a.clip.box)}</clipPath>`);
    return `<g clip-path="url(#${id})">${svg}</g>`;
  }).join('');
  return `<g transform="translate(${-w / 2} ${-h / 2}) scale(${w / width} ${h / height}) translate(${-x} ${-y})"><defs>${defs.join('')}</defs><g clip-path="url(#${uid}plot)">${body}</g></g>`;
}
export function plotPreview(src) {
  const { view: [, , w, h] } = readPlot(src);
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-w / 2} ${-h / 2} ${w} ${h}">${plotSVG(src, 'proof', w, h)}</svg>`);
}
