import pack from './bioicons.json' with { type: 'json' };
import { cellBiology, collection } from './illustrations/catalog.js';
export const sourceRoot = 'https://github.com/duerrsimon/bioicons/blob/' + pack.version + '/';
export const assets = [];
function group(category, rows) {
  for (const [id, name, w, h, color = 'blue', keywords = '', placement = 'hidden', label = name] of rows)
    assets.push({ id, name, category, w, h, color, keywords, placement, label });
}
group('Proteins & signaling', [
  ['protein', 'Protein', 94, 56, 'blue', 'enzyme molecule substrate', 'center'],
  ['kinase', 'Kinase', 94, 56, 'violet', 'RAF MEK ERK MAPK phosphorylation enzyme', 'center'],
  ['receptor', 'Receptor', 72, 122, 'teal', 'membrane RTK receptor tyrosine kinase', 'right', 'RTK'],
  ['ligand', 'Ligand', 56, 44, 'gold', 'growth factor EGF hormone'],
  ['antibody', 'Antibody', 88, 92, 'blue', 'IgG immunoglobulin antigen immune'],
  ['factor', 'Transcription factor', 94, 58, 'coral', 'DNA binding TF ELK1', 'center', 'TF'],
  ['dimer', 'Dimer', 116, 64, 'teal', 'protein complex homodimer'],
  ['enzyme', 'Enzyme', 88, 82, 'violet', 'active site substrate'],
  ['inhibitor', 'Inhibitor', 100, 40, 'coral', 'small molecule drug', 'center'],
  ['helix', 'α helix', 120, 54, 'blue', 'alpha protein secondary structure peptide'],
  ['fold', 'Folded protein', 108, 84, 'teal', 'ribbon protein structure'],
  ['complex', 'Complex', 102, 78, 'gold', 'heterodimer protein'],
]);
group('Membranes & transport', [
  ['membrane', 'Lipid bilayer', 284, 40, 'teal', 'membrane phospholipid cell wall'],
  ['channel', 'Ion channel', 74, 90, 'blue', 'membrane transport pore'],
  ['gpcr', 'GPCR', 100, 92, 'violet', 'membrane receptor g protein coupled'],
  ['lipid', 'Phospholipid', 34, 70, 'teal', 'membrane head tail'],
  ['pump', 'Transporter', 95, 88, 'coral', 'pump membrane ion exchange'],
  ['vesicle', 'Vesicle', 112, 112, 'teal', 'liposome membrane endosome'],
  ['ion', 'Ion', 38, 38, 'blue', 'calcium potassium sodium', 'center', 'Ca²⁺'],
  ['wavy', 'Curved bilayer', 278, 72, 'teal', 'membrane lipid'],
  ['gprotein', 'G protein', 119, 75, 'teal', 'alpha beta gamma signaling'],
]);
group('DNA & RNA', [
  ['dna', 'DNA helix', 242, 50, 'blue', 'double stranded nucleic acid gene'],
  ['rna', 'mRNA', 192, 50, 'coral', 'single strand RNA transcript'],
  ['plasmid', 'Plasmid', 108, 108, 'violet', 'circular DNA vector'],
  ['histone', 'Nucleosome', 122, 78, 'violet', 'histones chromatin DNA'],
  ['polymerase', 'Polymerase', 105, 83, 'blue', 'transcription RNA enzyme'],
  ['trna', 'tRNA', 76, 90, 'teal', 'transfer RNA'],
  ['gene', 'Gene', 156, 51, 'teal', 'CDS coding sequence arrow'],
  ['promoter', 'Promoter', 110, 62, 'slate', 'transcription start arrow TSS'],
  ['dsdna', 'DNA ladder', 222, 49, 'blue', 'double stranded'],
  ['mrna', 'Transcript', 248, 40, 'teal', 'mRNA exon intron RNA splicing cap tail'],
  ['chromosome', 'Chromosome', 72, 110, 'violet', 'genetics DNA'],
  ['peptide', 'Polypeptide', 174, 45, 'coral', 'amino acid chain protein translation'],
]);
group('Cells & organelles', [
  ['cell', 'Animal cell', 168, 140, 'teal', 'eukaryote mammalian nucleus'],
  ['mito', 'Mitochondrion', 156, 90, 'coral', 'mitochondria cristae'],
  ['nucleus', 'Nucleus', 190, 148, 'violet', 'nuclear envelope'],
  ['ribosome', 'Ribosome', 105, 82, 'blue', 'RNA translation 60S 40S'],
  ['golgi', 'Golgi apparatus', 135, 108, 'teal', 'organelle'],
  ['er', 'Rough ER', 167, 116, 'violet', 'endoplasmic reticulum'],
  ['lysosome', 'Lysosome', 102, 102, 'gold', 'vesicle organelle'],
  ['cellwall', 'Plant cell', 182, 131, 'green', 'chloroplast plant vacuole'],
  ['bacterium', 'Bacterium', 155, 90, 'teal', 'bacteria prokaryote'],
]);
assets.push(...cellBiology);
group('Marks & labels', [
  ['phosphate', 'Phosphate', 34, 34, 'gold', 'phosphorylation P', 'center', 'P'],
  ['ubiquitin', 'Ubiquitin', 45, 38, 'coral', 'ubiquitination degradation', 'center', 'Ub'],
  ['acetyl', 'Acetyl', 43, 36, 'teal', 'acetylation', 'center', 'Ac'],
  ['methyl', 'Methyl', 45, 36, 'violet', 'methylation', 'center', 'Me'],
  ['atp', 'ATP', 68, 36, 'gold', 'adenosine nucleotide', 'center'],
  ['gtp', 'GTP', 68, 36, 'green', 'guanosine nucleotide', 'center'],
  ['gdp', 'GDP', 68, 36, 'slate', 'guanosine nucleotide', 'center'],
  ['positive', 'Positive', 34, 34, 'green', 'plus', 'center', '+'],
  ['negative', 'Negative', 34, 34, 'coral', 'minus', 'center', '−'],
]);
group('Shapes', [
  ['text', 'Text', 150, 34, 'slate', 'label annotation', 'center', 'Text'],
  ['rect', 'Rectangle', 160, 94],
  ['round', 'Rounded box', 157, 84, 'teal'],
  ['ellipse', 'Ellipse', 140, 90, 'violet'],
  ['circle', 'Circle', 100, 100, 'gold'],
  ['diamond', 'Diamond', 98, 98, 'coral'],
  ['triangle', 'Triangle', 110, 87, 'teal'],
  ['hex', 'Hexagon', 112, 98, 'blue'],
  ['arrow', 'Block arrow', 145, 55, 'violet'],
  ['callout', 'Callout', 170, 95, 'gold'],
  ['line', 'Line', 160, 12, 'slate'],
  ['brace', 'Brace', 166, 33, 'slate'],
  ['star', 'Star', 95, 95, 'gold'],
  ['cross', 'Cross', 80, 80, 'coral'],
  ['arc', 'Arc', 112, 68, 'slate'],
  ['compartment', 'Compartment', 280, 185, 'violet', 'organelle container boundary'],
]);
const categories = {
  'Cell membrane': 'Membranes & transport',
  'Intracellular components': 'Cells & organelles',
  'Nucleic acids': 'DNA & RNA',
  'Lab apparatus': 'Lab equipment',
  'Cell lines': 'Cell culture',
  'Blood Immunology': 'Blood & immunity',
  'Receptors channels': 'Membranes & transport',
  'Amino-Acids': 'Amino acids',
};
for (const a of pack.assets) {
  const [, , w, h] = a.box,
    s = 146 / Math.max(w, h);
  const name = /^(Adp|Amp|Atp|Gdp|Gmp|Gtp)$/.test(a.name) ? a.name.toUpperCase() + ' structure' : a.name;
  assets.push({
    ...a,
    name,
    category: categories[a.category] || a.category,
    label: name,
    w: Math.max(12, Math.round(w * s)),
    h: Math.max(12, Math.round(h * s)),
    color: 'slate',
    placement: 'hidden',
    keywords: 'bioicons ' + a.author,
  });
}
export const byId = new Map(assets.map((a) => [a.id, a]));
byId.set('image', {
  id: 'image',
  name: 'Local image',
  label: 'Image',
  w: 200,
  h: 150,
  color: 'slate',
  placement: 'hidden',
  category: 'Images',
});
byId.set('ink', {
  id: 'ink',
  name: 'Freehand',
  label: 'Drawing',
  w: 120,
  h: 70,
  color: 'slate',
  placement: 'hidden',
  category: 'Shapes',
});
// A collection spans several categories without duplicating any catalog records.
export const categoriesList = [collection, ...new Set(assets.map((a) => a.category))];
const normalize = (v) =>
  v
    .toLowerCase()
    .replace(/[\s_\u2010-\u2015\u2212-]+/g, ' ')
    .trim();
// Sketches require exact names. Search keywords such as "actin" describe
// several states and would be unsafe to use as automatic substitutions.
const sketchNames = new Map();
for (const a of [
  ...cellBiology,
  ...assets.filter((a) => !a.body && (a.category === 'Cells & organelles' || a.id === 'vesicle')),
]) {
  for (const key of [a.name, a.label, a.id]) sketchNames.set(normalize(key), a);
}
for (const [name, id] of Object.entries({
  micall1: 'mical-l1',
  'mical like protein 1': 'mical-l1',
  syndapin2: 'syndapin2',
  pacsin2: 'syndapin2',
  sqstm1: 'p62',
  'lc3 pe': 'lc3-ii',
  factin: 'f-actin',
  gactin: 'g-actin',
}))
  sketchNames.set(name, byId.get(id));
export const sketchIllustration = (name) => sketchNames.get(normalize(name));
const index = new Map(
  assets.map((a) => [
    a.id,
    {
      name: normalize(a.name),
      text: normalize([a.name, a.id, a.keywords, a.category, a.collection].join(' ')),
    },
  ]),
);
export function searchAssets(query = '', category = '') {
  const term = normalize(query);
  const subset = assets.filter((a) => !category || a.category === category || a.collection === category);
  if (!term) return subset;
  const words = term.split(' ');
  // A single-letter qualifier changes the molecule (F-actin vs G-actin).
  // Match short pairs together, including aliases such as "Rab8".
  const qualified = words.length === 2 && words.some((word) => word.length === 1);
  const rank = (a) => {
    const { name } = index.get(a.id);
    if (name === term || normalize(a.id) === term) return 4;
    if (name.includes(term)) return 2;
    return Number(name.includes(words[0]));
  };
  return subset
    .filter((a) => {
      const { text } = index.get(a.id);
      if (qualified)
        return (' ' + text).includes(' ' + term) || (' ' + text).includes(' ' + words.join(''));
      return words.every((q) => text.includes(q));
    })
    .sort((a, b) => rank(b) - rank(a));
}
export const canDock = (shape) =>
  ['gpcr', 'channel', 'receptor', 'pump', 'transferrin-receptor', 'lamp1'].includes(shape);
const markedShapes = new Set([
  'f-actin',
  'g-actin',
  'arp2-3',
  'myosin-v',
  'kinesin',
  'dynein',
  'tubulin',
  'cofilin',
  'lc3-ii',
  'p62',
  'lamp1',
  'protease',
  'phosphatase',
  'gfp',
  'e3-ligase',
]);
export function acceptsMark(shape) {
  return (
    markedShapes.has(shape) ||
    (['Proteins & signaling', 'Membranes & transport', 'Trafficking proteins'].includes(
      byId.get(shape).category,
    ) &&
      !isTrack(shape))
  );
}
export const isTrack = (shape) => ['membrane', 'wavy'].includes(shape);
export const backShape = (shape) =>
  ['compartment', 'nucleus', 'cell', 'cellwall', 'membrane', 'wavy'].includes(shape);
export function membraneY(shape, t, h) {
  return shape === 'wavy' ? Math.sin(t * Math.PI * 2) * h * 0.22 : 0;
}
export function dockPoint(track, shape, t) {
  const angle = (track.rotation * Math.PI) / 180,
    dx = (t - 0.5) * track.w,
    dy = membraneY(shape, t, track.h);
  return {
    x: Math.round(track.x + dx * Math.cos(angle) - dy * Math.sin(angle)),
    y: Math.round(track.y + dx * Math.sin(angle) + dy * Math.cos(angle)),
    rotation: track.rotation,
  };
}
