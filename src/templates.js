import { validate, sample } from './model.js';
import { byId, backShape } from './library.js';

export function blank(title = 'Untitled figure', width = 1080, height = 720) {
  return validate({
    version: 1,
    title,
    entities: [],
    legend: false,
    panels: [
      {
        id: 'A',
        title: 'Panel 1',
        width,
        height,
        header: false,
        backdrop: 'plain',
        nodes: [],
        edges: [],
      },
    ],
  });
}
function scene(title, width = 1080, height = 720) {
  const figure = blank(title, width, height),
    p = figure.panels[0];
  const node = (id, shape, x, y, label, color, changes = {}) => {
    const a = byId.get(shape);
    figure.entities.push({ id, shape, label: label || a.label, color: color || a.color });
    p.nodes.push({
      id,
      entity: id,
      x,
      y,
      w: a.w,
      h: a.h,
      z: backShape(shape) ? -10 : 0,
      fontSize: 21,
      ...changes,
    });
  };
  const text = (id, x, y, label, w = 170, fontSize = 20, props = {}) =>
    node(id, 'text', x, y, label, 'slate', {
      w,
      h: fontSize + 10,
      bold: false,
      fontSize,
      textColor: '#485f77',
      ...props,
    });
  const edge = (from, to, relation = 'activates', bend = 0, props = {}) =>
    p.edges.push({ id: from + '-' + to, from, to, relation, bend, lineWidth: 3.2, ...props });
  return { node, text, edge, done: () => validate(figure) };
}
export function signaling() {
  const { node: n, text: t, edge, done } = scene('MAPK signaling pathway');
  n('cytosol', 'rect', 540, 436, 'Cytosol background', 'teal', {
    w: 1000,
    h: 466,
    fill: '#f3f9fb',
    stroke: 'none',
    z: -40,
  });
  n('membrane', 'membrane', 540, 203, 'Plasma membrane', 'teal', {
    w: 1000,
    h: 40,
    fill: '#b2e2df',
    stroke: '#6ba5b1',
  });
  t('outside', 910, 152, 'Extracellular space', 222, 20, { italic: true });
  t('inside', 958, 263, 'Cytosol', 124, 20, { italic: true });
  n('rtk', 'receptor', 170, 203, 'RTK', 'teal', {
    w: 97,
    h: 154,
    dock: 'membrane',
    anchor: 0.13,
    placement: 'left',
    fontSize: 21,
  });
  n('ligand', 'ligand', 170, 112, 'Growth factor', 'gold', {
    w: 58,
    h: 44,
    placement: 'right',
    fontSize: 20,
  });
  n('ras', 'protein', 356, 263, 'RAS', 'gold', { w: 117, h: 68, mark: 'GTP' });
  n('raf', 'kinase', 469, 359, 'RAF', 'teal', { w: 119, h: 70 });
  n('mek', 'kinase', 339, 455, 'MEK', 'blue', { w: 119, h: 70, phosphorylated: true });
  n('erk', 'kinase', 486, 554, 'ERK', 'violet', { w: 119, h: 70, phosphorylated: true });
  n('nucleus', 'nucleus', 820, 503, 'Nuclear envelope', 'violet', {
    w: 407,
    h: 293,
    fill: '#eae6fc',
    stroke: '#a493d0',
  });
  t('nuclear', 820, 413, 'Nucleus', 165, 20, { italic: true, textColor: '#695997' });
  n('elk', 'factor', 820, 504, 'ELK1', 'coral', { w: 119, h: 68, phosphorylated: true });
  n('dna', 'dna', 820, 572, 'DNA', 'violet', { w: 270, h: 38, fill: '#b1a0da', stroke: '#805cba' });
  t('target', 820, 614, 'Target gene', 162, 18, { textColor: '#584888' });
  t('path', 350, 54, 'MAPK signaling cascade', 620, 30, {
    bold: true,
    textColor: '#1c324c',
    align: 'left',
  });
  t('key', 202, 623, 'Phosphorylation', 182, 18, { align: 'left' });
  n('legendP', 'phosphate', 73, 623, 'P', 'gold', { w: 25, h: 25, fontSize: 15 });
  t('key2', 180, 582, 'Activation', 137, 18, { align: 'left' });
  n('keyArrow', 'arrow', 73, 582, 'Activation symbol', 'slate', {
    w: 43,
    h: 16,
    fill: '#385167',
    stroke: 'none',
  });
  const note = 'Simplified cascade · Reactome R-HSA-5673001';
  edge('rtk', 'ras', 'activates', 33, { note: 'Indirect via adaptors and an exchange factor. ' + note });
  edge('ras', 'raf', 'activates', -13, { note });
  edge('raf', 'mek', 'activates', -6, { note });
  edge('mek', 'erk', 'activates', 16, { note });
  edge('erk', 'elk', 'activates', 16, {
    note: 'Summarizes nuclear entry and downstream signaling · Reactome R-HSA-450282',
  });
  return done();
}
function membraneTemplate() {
  const { node: n, text: t, done } = scene('Membrane transport', 1080, 620);
  n('inside', 'rect', 540, 436, 'Cytoplasm', 'teal', {
    w: 990,
    h: 252,
    z: -50,
    fill: '#eef8f8',
    stroke: 'none',
  });
  n('bilayer', 'membrane', 540, 310, 'Membrane', 'teal', { w: 990, h: 66 });
  for (const [i, shape] of ['gpcr', 'channel', 'pump'].entries()) {
    n(shape, shape, 243 + i * 297, 310, byId.get(shape).name, null, {
      w: 142,
      h: 163,
      dock: 'bilayer',
      anchor: 0.2 + i * 0.3,
      placement: 'bottom',
    });
  }
  t('headline', 338, 72, 'Membrane proteins', 590, 32, { align: 'left', bold: true });
  t('outside', 907, 160, 'Extracellular', 186, 24, { italic: true });
  t('cyto', 942, 504, 'Cytosol', 151, 24, { italic: true });
  return done();
}
function expression() {
  const { node: n, text: t, edge, done } = scene('Gene expression', 1120, 650);
  n('nucleus', 'compartment', 283, 340, 'Nucleus', 'violet', {
    w: 474,
    h: 476,
    fill: '#f0edfc',
    stroke: '#ac9adf',
  });
  t('label', 273, 145, 'Nucleus', 214, 22, { italic: true });
  n('dna', 'dna', 281, 242, 'DNA', 'blue', { w: 302, h: 54, placement: 'top' });
  n('rna', 'rna', 281, 479, 'mRNA', 'coral', { w: 236, h: 60, placement: 'bottom' });
  n('outside', 'rna', 783, 479, 'mRNA', 'coral', { w: 236, h: 60, placement: 'bottom' });
  n('protein', 'fold', 783, 239, 'Protein', 'teal', { w: 120, h: 100, placement: 'top' });
  t('head', 323, 56, 'Gene expression', 550, 32, { bold: true, align: 'left' });
  edge('dna', 'rna', 'transcribes');
  edge('rna', 'outside', 'translocates', 0, { label: 'Export' });
  edge('outside', 'protein', 'translates');
  return done();
}
function organization() {
  const { node: n, text: t, done } = scene('Eukaryotic cell', 1080, 740);
  n('cell', 'ellipse', 540, 376, 'Cell membrane', 'teal', { w: 950, h: 640, fill: '#e4f7f4', z: -38 });
  n('nucleus', 'nucleus', 472, 355, 'Nucleus', 'violet', {
    w: 338,
    h: 285,
    placement: 'center',
    fill: '#ece6fc',
  });
  n('mito', 'mito', 765, 245, 'Mitochondrion', 'coral', { placement: 'bottom' });
  n('er', 'er', 740, 457, 'Rough ER', 'blue', { w: 197, h: 142, placement: 'bottom' });
  n('golgi', 'golgi', 279, 524, 'Golgi', 'teal', { placement: 'bottom' });
  n('lysosome', 'lysosome', 245, 264, 'Lysosome', 'gold', { placement: 'bottom', w: 86, h: 86 });
  n('vesicle', 'vesicle', 542, 570, 'Vesicle', 'teal', { w: 84, h: 84, placement: 'bottom' });
  t('cyto', 458, 135, 'Cytoplasm', 190, 20, { italic: true });
  return done();
}
export const templates = [
  ['signal', 'MAPK signaling', signaling],
  ['transport', 'Membrane proteins', membraneTemplate],
  ['expression', 'Gene expression', expression],
  ['cell', 'Cell anatomy', organization],
  ['example', 'MAPK comparison', sample],
  ['plain', 'Blank canvas', () => blank()],
];
