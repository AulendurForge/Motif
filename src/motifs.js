// Small, editable assemblies. They expand into the same commands as individual placements.
import { apply, nextId } from './model.js';
import { blank } from './templates.js';
import { findSpace } from './placement.js';
export const motifs = [
  {
    id: 'autophagy',
    name: 'Autophagosome formation and fusion',
    w: 432,
    h: 296,
    parts: [
      ['phagophore', -149, -54, null, { w: 96, h: 76, placement: 'top', labelY: -19, fontSize: 15 }],
      ['autophagosome', -6, -54, null, { w: 88, h: 88, placement: 'top', labelY: -13, fontSize: 15 }],
      ['lysosome', -6, 62, null, { w: 74, h: 74, placement: 'bottom', fontSize: 15 }],
      ['autolysosome', 147, 0, null, { w: 96, h: 96, placement: 'bottom', fontSize: 15 }],
    ],
    links: [
      [0, 1, 'arrow'],
      [1, 3, 'arrow'],
      [2, 3, 'arrow'],
    ],
  },
  {
    id: 'recycling',
    name: 'MICAL-L1 on a recycling tubule',
    w: 428,
    h: 246,
    parts: [
      ['tubular-endosome', 0, 52, null, { w: 354, h: 124 }],
      ['mical-l1', -50, -8, null, { w: 144, h: 38, placement: 'left', fontSize: 15 }],
      ['ehd1', -48, -50, null, { w: 88, h: 53, placement: 'top', fontSize: 15 }],
      ['syndapin2', 94, -9, null, { w: 116, h: 52, placement: 'top', fontSize: 15 }],
    ],
  },
  {
    id: 'severing',
    name: 'Actin filament severing',
    w: 338,
    h: 187,
    parts: [
      ['f-actin', 0, 30, null, { w: 310, h: 38, placement: 'bottom', fontSize: 15 }],
      ['cut-site', 0, -10, null, { w: 78, h: 128, color: 'teal' }],
    ],
  },
  {
    id: 'motor',
    name: 'Kinesin cargo transport',
    w: 352,
    h: 314,
    parts: [
      ['microtubule', 0, 87, null, { w: 330, h: 54, placement: 'bottom', fontSize: 15 }],
      ['kinesin', 0, -2, null, { w: 98, h: 136, placement: 'right', fontSize: 15 }],
      ['vesicle', 0, -102, 'Cargo', { w: 88, h: 88, placement: 'right', fontSize: 15 }],
    ],
  },
  {
    id: 'surface',
    name: 'Receptor and ligand',
    w: 310,
    h: 190,
    parts: [
      ['membrane', 0, 16, null, { w: 292, h: 36 }],
      ['receptor', 0, 16, 'RTK', { dock: 0, placement: 'left' }],
      ['ligand', 0, -60, 'Ligand', { placement: 'right' }],
    ],
  },
  {
    id: 'transport',
    name: 'Channel in a bilayer',
    w: 310,
    h: 220,
    parts: [
      ['membrane', 0, 0, null, { w: 292, h: 36 }],
      ['channel', 0, 0, null, { dock: 0 }],
      ['ion', 0, -81],
      ['ion', 0, 81],
    ],
    links: [[2, 3, 'translocates', 0, { hideLabel: true, stroke: '#2366b0', route: 'straight' }]],
  },
  {
    id: 'cascade',
    name: 'Kinase cascade',
    w: 450,
    h: 134,
    parts: [
      ['kinase', -157, 0, 'RAF', { color: 'teal' }],
      ['kinase', 0, 0, 'MEK', { color: 'blue', phosphorylated: true }],
      ['kinase', 157, 0, 'ERK', { phosphorylated: true }],
    ],
    links: [
      [0, 1, 'activates'],
      [1, 2, 'activates'],
    ],
  },
  {
    id: 'protein-binding',
    name: 'Binding partners',
    w: 335,
    h: 130,
    parts: [
      ['protein', -91, 0, 'Protein A', { w: 116 }],
      ['protein', 91, 0, 'Protein B', { color: 'coral', w: 116 }],
    ],
    links: [[0, 1, 'binds']],
  },
  {
    id: 'inhibition',
    name: 'Inhibition',
    w: 332,
    h: 123,
    parts: [
      ['inhibitor', -89, 0, 'Inhibitor'],
      ['kinase', 90, 0, 'Kinase'],
    ],
    links: [[0, 1, 'inhibits']],
  },
  {
    id: 'gene',
    name: 'Promoter and gene',
    w: 416,
    h: 140,
    parts: [
      ['promoter', -135, -30],
      ['gene', 17, -5, 'Gene', { placement: 'center' }],
      ['dsdna', 0, 26, null, { w: 382, h: 34 }],
    ],
  },
  {
    id: 'translation',
    name: 'RNA and ribosome',
    w: 360,
    h: 185,
    parts: [
      ['rna', 0, 0, null, { w: 323, h: 44 }],
      ['ribosome', -38, -12],
      ['peptide', 51, -46, null, { rotation: -24, w: 118, h: 30 }],
    ],
  },
  {
    id: 'feedback',
    name: 'Feedback loop',
    w: 440,
    h: 205,
    parts: [
      ['protein', -147, 20, 'Input'],
      ['kinase', 0, 20, 'Kinase'],
      ['factor', 147, 20, 'Output'],
    ],
    links: [
      [0, 1, 'activates'],
      [1, 2, 'activates'],
      [2, 0, 'inhibits', 168, { proposed: true }],
    ],
  },
];
export function expandMotif(f, p, key, x, y) {
  const m = motifs.find((a) => a.id === key);
  if (!m) throw Error('Unknown assembly.');
  const automatic = x == null && y == null;
  const open = automatic && findSpace(f, p, m.w, m.h);
  x ??= open?.x ?? Math.round(p.width / 2);
  y ??= open?.y ?? Math.round((p.height + (p.header ? 46 : 0)) / 2);
  const pool = [...f.entities, ...p.nodes, ...p.edges],
    group = nextId(
      p.nodes.map((n) => ({ id: n.group })),
      key + 'Group',
    );
  const ids = [],
    ops = [];
  for (const [shape, dx, dy, label, fields = {}] of m.parts) {
    const id = nextId(pool, shape);
    pool.push({ id });
    ids.push(id);
    const { color, w, h, dock, ...style } = fields;
    if (dock !== undefined) style.dock = ids[dock];
    ops.push(
      {
        op: 'placeAsset',
        asset: shape,
        panel: p.id,
        id,
        x: x + dx,
        y: y + dy,
        ...(label ? { label } : {}),
        ...(w ? { w } : {}),
        ...(h ? { h } : {}),
        ...(color ? { color } : {}),
      },
      { op: 'editNode', id, panel: p.id, changes: { group, ...style } },
    );
  }
  for (const [from, to, relation, bend = 0, extra = {}] of m.links ?? []) {
    const id = nextId(pool, 'link');
    pool.push({ id });
    ops.push({
      op: 'addEdge',
      panel: p.id,
      edge: { from: ids[from], to: ids[to], id, relation, bend, ...extra },
    });
  }
  return { ops, ids, crowded: automatic && !open };
}
export function motifFigure(m) {
  const f = blank(m.name, Math.max(m.w, 180), Math.max(m.h, 180));
  return apply(f, expandMotif(f, f.panels[0], m.id).ops);
}
