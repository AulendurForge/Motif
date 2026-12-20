import { z } from 'zod';
import { byId } from './library.js';
import { displayed } from './model.js';
import { glyphs } from './render.js';
import { theme, embeddedColors, detailColors, colorMap } from './art.js';

// Palette files have no figure fields. Never serialize a project or a storage
// record as part of a palette download.
export const isColor = (value) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
const format = z.strictObject({
  version: z.literal(1),
  name: z.string().trim().min(1).max(48).regex(/^[^\x00-\x1f\x7f]+$/),
  colors: z.array(z.string().refine(isColor)).min(1).max(24),
});
export function readPalette(input) {
  const result = format.safeParse(input);
  if (!result.success)
    throw Error('Use a Motif palette with a name and 1–24 colors in #RRGGBB format.');
  const { version, name, colors } = result.data;
  return { version, name, colors: [...new Set(colors.map((c) => c.toLowerCase()))] };
}
export function recentColors(previous, color) {
  if (!isColor(color)) return previous;
  return [...new Set([color.toLowerCase(), ...previous])].slice(0, 8);
}

export function recolorDetail(node, key, color) {
  const map = colorMap(node.recolor);
  if (color === key) map.delete(key);
  else map.set(key, color);
  return [...map].map((row) => row.join(':')).join(',');
}

export function colorTargets(f, p, nodes, edge) {
  const panel = p.id;
  if (edge) return [{
    key: 'stroke', label: 'Arrow line', value: edge.stroke || glyphs(edge.relation)[2] || '#385167',
    operations: (stroke) => [{ op: 'editEdge', panel, id: edge.id, changes: { stroke } }],
  }];
  if (!nodes.length) return [{
    key: 'background', label: 'Page background', value: p.background,
    operations: (background) => [{ op: 'editPanel', panel, changes: { background } }],
  }];
  const entity = (n) => displayed(f.entities, n);
  const shapes = nodes.filter((n) => {
    const { shape } = entity(n);
    return !['text', 'image'].includes(shape) && !byId.get(shape).body;
  });
  const targets = [];
  function add(items, key, label, index) {
    if (!items.length) return;
    const value = theme(entity(items[0]), items[0])[index];
    if (nodes.length > 1) label += ' · ' + items.length + ' of ' + nodes.length;
    targets.push({ key, label, value, multiple: items.length > 1, operations: (color) => items.map(({ id }) =>
      ({ op: 'editNode', panel, id, changes: { [key]: color } })) });
  }
  add(shapes, 'fill', 'Fill', 0);
  add(shapes, 'stroke', 'Outline', 1);
  if (nodes.length === 1) {
    const n = nodes[0], e = entity(n), a = byId.get(e.shape);
    const keys = a.body ? embeddedColors(a) : a.collection ? detailColors(e, n) : [];
    const map = colorMap(n.recolor);
    for (const key of keys) targets.push({
      key, label: 'Detail ' + key, value: map.get(key) || key, operations: (color) => [
        { op: 'editNode', panel, id: n.id, changes: { recolor: recolorDetail(n, key, color) } },
      ],
    });
  }
  add(nodes, 'textColor', 'Label text', 2);
  return targets;
}

const key = 'motif-palettes-v1';
export class PaletteLibrary {
  constructor(storage = () => window.localStorage) {
    this.storage = storage;
  }
  list() {
    try {
      const raw = this.storage().getItem(key);
      return raw === null ? [] : JSON.parse(raw).map(readPalette);
    } catch {
      throw Error('Cannot open saved palettes in this browser. You can still import and download a palette file.');
    }
  }
  write(list) {
    try {
      if (list.length) this.storage().setItem(key, JSON.stringify(list));
      else this.storage().removeItem(key);
    } catch {
      throw Error('Could not save the palette change in this browser. Download a palette file to keep a copy.');
    }
  }
  save(input) {
    const next = readPalette(input);
    this.write([next, ...this.list().filter((p) => p.name !== next.name)]);
    return next;
  }
  remove(name) {
    this.write(this.list().filter((p) => p.name !== name));
  }
}
