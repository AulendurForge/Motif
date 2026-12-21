import { blank } from './templates.js';
import { validate } from './model.js';
import { printTargets } from './print-targets.js';

// Two editable panels. Each layout uses the same labeled objects and response
// values. These are authored examples, not automatic changes to a user's figure.
const layouts = {
  // Overall width, height, label, smaller label, heading, line width in drawing units.
  slide:  [960, 540, 23, 18, 25, 3.8],
  ijms:   [1000, 626, 25, 23, 26, 3.4],
  cancer: [944, 650, 27, 26, 27, 3.6],
  nature: [946, 592, 23, 20, 25, 3.2],
  plos:   [960, 614, 25, 22, 25, 3.4],
  poster: [1024, 768, 26, 23, 27, 4],
};

export function sampleLink(hash) {
  const match = /^#cell\/([a-z]+)(?:\/(before|checks))?$/.exec(hash);
  if (!match || !printTargets.has(match[1])) return;
  if (match[2] && printTargets.get(match[1]).ratio) return;
  return { key: match[1], before: !!match[2], checks: match[2] === 'checks' };
}

const teal = '#007e76', purple = '#744cba', ink = '#203957';
// Synthetic points for layout and export examples only.
const times = [0, 5, 10, 15, 20, 30, 40, 50, 60];
const series = [
  ['cytosol', 'Cytosol', teal, 'circle', [0.09, 0.60, 0.93, 0.79, 0.58, 0.36, 0.25, 0.20, 0.16]],
  ['nucleus', 'Nucleus', purple, 'rect', [0.04, 0.18, 0.43, 0.67, 0.76, 0.64, 0.51, 0.38, 0.31]],
];

export function cellExample(key, before = false) {
  const version = before ? 'slide' : printTargets.get(key).layout ?? key;
  const [width, height, font, small, headings, line] = layouts[version];
  const f = blank('ERK signaling and illustrative response', width, height);
  const poster = version === 'poster', banner = 180;
  const gap = 22, inner = width - 52 - gap, h = height - 52 - (poster ? banner + gap : 0);
  const a = f.panels[0];
  Object.assign(a, { title: 'ERK signaling', width: 2 * Math.round(inner * 0.26), height: h, header: true });
  const b = { ...a, id: 'B', title: 'pERK dynamics', width: inner - a.width, nodes: [], edges: [] };
  f.panels.push(b);
  f.arrangement = { columns: 2, gap, letters: poster ? 'none' : version === 'nature' ? 'lower' : 'upper' };
  f.typography = { font: 'Arial', headings };

  function add(panel, id, shape, label, x, y, w, ht, props = {}, trace) {
    const { color = 'slate', ...style } = props;
    f.entities.push({ id, shape, label, color, ...(trace && { trace }) });
    panel.nodes.push({ id, entity: id, x: Math.round(x), y: Math.round(y),
      w: Math.round(w), h: Math.round(ht), placement: 'hidden', fontSize: font, ...style });
  }
  function text(panel, id, value, x, y, w, size = small, props = {}) {
    add(panel, id, 'text', value, x, y, w, size + 3, {
      fontSize: size, bold: false, placement: 'center', textColor: ink, ...props,
    });
  }

  // Panel A. Distances below the membrane expand with the page height.
  const X = (x) => x * a.width / 460, Y = (y) => 50 + (y - 50) * (h - 50) / 438;
  const membrane = Math.round(Y(149));
  add(a, 'inside', 'rect', 'Cytoplasm', a.width / 2, Math.floor((h + membrane) / 2), a.width, h - membrane,
    { z: -40, fill: '#eff8f9', stroke: 'none' });
  add(a, 'bilayer', 'membrane', 'Cell membrane', a.width / 2, membrane, a.width - 4, 32,
    { color: 'teal', fill: '#a6dedb', stroke: '#5797a1', lineWidth: 2.2, z: -10 });
  add(a, 'rtk', 'receptor', 'RTK', X(110), membrane, 70, 106,
    { color: 'teal', placement: 'left', fontSize: small, lineWidth: 2.7 });
  add(a, 'ligand', 'ligand', 'Growth factor', X(110), membrane - 66, 45, 35,
    { color: 'gold', placement: 'right', fontSize: small, lineWidth: 3 });
  function protein(id, label, color, x, y, props) {
    add(a, id, id === 'ras' ? 'protein' : 'kinase', label, X(x), Y(y), font > 25 ? 120 : 108, 62,
      { color, placement: 'center', lineWidth: 2.6, ...props });
  }
  protein('ras', 'RAS', 'gold', 240, 209);
  protein('raf', 'RAF', 'coral', 376, 264);
  protein('mek', 'MEK', 'blue', 211, 301);
  protein('perk', 'pERK', 'teal', 88, 377, { stroke: teal });
  const nh = Math.round(Y(480) - Y(334));
  add(a, 'envelope', 'nucleus', 'Nuclear envelope', X(337), Y(407), X(230), nh,
    { fill: '#f0ebff', stroke: '#9e85d5', color: 'violet', lineWidth: 2.6, z: -5 });
  text(a, 'compartment', 'Nucleus', X(337), Y(361), 143, small, { textColor: '#573b91', italic: true });
  protein('nuclear', 'pERK', 'violet', 337, 410, { stroke: purple });
  add(a, 'helix', 'dna', 'DNA', X(337), Y(453), 114, 20, { color: 'violet', lineWidth: 1.7 });
  text(a, 'cyto', 'Cytosol', X(88), Y(444), 126, small, { textColor: '#14645e', italic: true });
  function connect(from, to, relation, bend, ref) {
    a.edges.push({ id: from + '-' + to, from, to, relation, hideLabel: true,
      lineWidth: line, bend, sources: [{ ref: 'https://reactome.org/content/detail/R-HSA-' + ref }] });
  }
  connect('rtk', 'ras', 'indirect', 27, '5673001');
  connect('ras', 'raf', 'activates', -20, '5673001');
  connect('raf', 'mek', 'activates', -10, '5673001');
  connect('mek', 'perk', 'activates', 10, '5673001');
  connect('perk', 'nuclear', 'translocates', 30, '9610166');

  // Panel B. Keep axes, series, keys and tick labels independently editable.
  const left = 80, right = b.width - 26, top = 121, bottom = h - 127;
  const w = right - left, plotH = bottom - top;
  function bar(id, x, y, length, vertical = false, stroke = ink, sw = 2) {
    add(b, id, 'line', 'Plot line', x, y, length, 2,
      { rotation: vertical ? 90 : 0, stroke, lineWidth: sw, z: -3 });
  }
  for (const tick of [0, 0.5, 1]) {
    const y = bottom - tick * plotH;
    if (tick) bar('grid' + tick * 10, left + w / 2, y, w, false, '#ccd6e3', 1.6);
    bar('ytick' + tick * 10, left - 4, y, 8);
    text(b, 'y' + tick * 10, String(tick), left - 32, y, 42);
  }
  for (const tick of [0, 15, 30, 45, 60]) {
    const x = left + tick * w / 60;
    bar('xtick' + tick, x, bottom + 5, 10, true);
    text(b, 'x' + tick, String(tick), x, bottom + 29, 44);
  }
  bar('xaxis', left + w / 2, bottom, w, false, ink, 2.5);
  bar('yaxis', left, top + plotH / 2, plotH, true, ink, 2.5);
  text(b, 'ylabel', 'pERK (a.u.)', 16, top + plotH / 2, 180, small, { rotation: -90 });
  text(b, 'xlabel', 'Time (min)', left + w / 2, bottom + 68, 200, font);
  text(b, 'disclosure', 'Simulated data', b.width / 2, h - 20, 240, small,
    { italic: true, textColor: '#526578' });
  for (const [id, label, color, symbol, values] of series) {
    const legendX = b.width * (id === 'cytosol' ? 0.12 : 0.59);
    const marker = (name, x, y) => add(b, name, symbol, label + ' marker', x, y, 12, 12,
      { fill: id === 'cytosol' ? '#ffffff' : color, stroke: color, lineWidth: 3, z: 2 });
    bar(id + 'line', legendX, 79, 38, false, color, line);
    marker(id + 'key', legendX, 79);
    text(b, id + 'tag', label, legendX + 88, 79, 130, small,
      { align: 'left', textColor: color === teal ? '#135f5b' : '#593799', bold: true });
    const trace = times.map((time, i) => (i ? 'L' : 'M') +
      (100 * time / 60 - 50).toFixed(3) + ' ' + (50 - 100 * values[i]).toFixed(3)).join('');
    add(b, id + 'trace', 'ink', label + ' signal', left + w / 2, top + plotH / 2, w, plotH,
      { stroke: color, lineWidth: line + 1.5, z: -1 }, trace);
    for (const [i, t] of times.entries()) marker(id + i, left + t * w / 60, bottom - values[i] * plotH);
  }
  if (poster) {
    const title = {
      id: 'title', title: 'Poster title', backdrop: 'plain', background: '#142647',
      width: width - 52, height: banner, span: true, header: false, nodes: [], edges: [],
    };
    f.panels.unshift(title);
    const line = (id, label, y, size, color, bold) =>
      text(title, id, label, title.width / 2, y, title.width - 76, size, { bold, align: 'left', textColor: color });
    line('topic', 'SIGNAL TRANSDUCTION    /    SIMULATED TIME COURSE', 34, 17, '#86e2d0', true);
    line('headline', 'ERK signaling across compartments', 85, 46, '#ffffff', true);
    line('result', 'In this simulation, nuclear pERK peaks 10 minutes after cytosolic pERK.', 139, 25, '#e2eaf7', false);
  }
  return validate(f);
}
