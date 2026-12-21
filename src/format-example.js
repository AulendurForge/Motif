import { blank } from './templates.js';
import { validate } from './model.js';

// One editable drawing. The cell stays intact as we move its callouts and
// resize the page and lettering for each example. These are authored layouts.
const layouts = new Map([
  ['slide', { width: 960, height: 540, inset: 196, spread: 145, stroke: 2.8 }],
  ['nature', { width: 820, height: 564, inset: 158, spread: 247, stroke: 1.9, font: 20 }],
  ['plos', { width: 900, height: 520, inset: 212, spread: 175, stroke: 2.3, font: 26 }],
]);

export function sampleLink(hash) {
  if (hash === '#cell/slide') return { key: 'slide' };
  const match = /^#cell\/(nature|plos)(?:\/(before|checks))?$/.exec(hash);
  if (match) return { key: match[1], before: !!match[2], checks: match[2] === 'checks' };
}

export function cellExample(key, before = false) {
  const { width, height, inset, spread, stroke, font } = layouts.get(before ? 'slide' : key);
  const f = blank('Anatomy of an animal cell', width, height);
  const panel = f.panels[0];
  const cx = width / 2, cy = height / 2;
  function add(id, shape, label, color, x, y, w, h, style = {}) {
    f.entities.push({ id, shape, label, color });
    panel.nodes.push({ id, entity: id, x: x + cx, y: y + cy, w, h, placement: 'hidden', ...style });
  }
  add('cell', 'ellipse', 'Plasma membrane', 'teal', 0, 0, 528, 394,
    { fill: '#b0e7e0', stroke: '#248b86', lineWidth: 3, z: -2 });
  add('cytoplasm', 'ellipse', 'Cytoplasm', 'teal', 0, 0, 510, 376,
    { fill: '#e6f7f5', stroke: '#57a9a3', z: -1 });
  add('nucleus', 'nucleus', 'Nucleus', 'violet', -65, 0, 196, 166,
    { fill: '#ded3ff', stroke: '#805bc4', lineWidth: 3 });
  add('nucleolus', 'ellipse', 'Nucleolus', 'violet', -77, 8, 69, 61,
    { fill: '#a589df', stroke: '#8666c3' });
  add('mito', 'mito', 'Mitochondrion', 'coral', -107, -121, 114, 65, { rotation: -18, lineWidth: 3 });
  add('golgi', 'golgi', 'Golgi', 'teal', -104, 121, 116, 86, { rotation: 17 });
  add('er', 'er', 'Rough ER', 'blue', 93, -79, 149, 112, { rotation: 38 });
  add('lysosome', 'lysosome', 'Lysosome', 'gold', 181, 21, 75, 75, { lineWidth: 3.5 });
  add('vesicle', 'vesicle', 'Vesicle', 'blue', 100, 118, 86, 86, { lineWidth: 2.5 });
  add('mito2', 'mito', 'Mitochondrion', 'coral', 45, 60, 101, 58, { rotation: -34, lineWidth: 3 });
  for (const [i, [x, y, d]] of [
    [-195, -61, 24], [-212, -23, 13], [-187, 63, 18], [-22, -139, 16],
    [11, -145, 22], [116, 30, 17], [160, 89, 15], [-5, 145, 21], [28, 126, 10],
  ].entries()) add('sphere' + i, 'ellipse', 'Vesicle', 'teal', x, y, d, d,
    { fill: '#b8e3df', stroke: '#70bcb4', lineWidth: 1.7 });

  // Independent text objects and line connectors remain editable in Motif.
  function callout(id, side, row, points) {
    const left = side === 'left', label = f.entities.find((e) => e.id === id).label;
    const vertical = key === 'nature' && !before && row;
    const pad = row ? inset : cx - 284;
    const size = font || points, w = vertical ? 160 : pad - 6;
    const x = (left ? -1 : 1) * (vertical ? 115 : cx - pad + w / 2);
    const tag = id + '-label';
    add(tag, 'text', label, 'slate', x, row * spread, w, size + 6, {
      fontSize: size, bold: key === 'slide' || before, textColor: '#183450',
      placement: 'center', align: vertical ? 'center' : left ? 'right' : 'left',
    });
    panel.edges.push({
      id: 'pointer-' + id, from: tag, to: id, relation: 'line',
      start: vertical ? (row < 0 ? 'bottom' : 'top') : left ? 'right' : 'left',
      route: 'straight', lineWidth: stroke, stroke: '#405c72',
    });
  }
  callout('mito', 'left', -1, 18);
  callout('nucleus', 'left', 0, 24);
  callout('golgi', 'left', 1, 20);
  callout('er', 'right', -1, 22);
  callout('lysosome', 'right', 0, 18);
  callout('vesicle', 'right', 1, 18);
  return validate(f);
}
