import { blank } from '../src/templates.js';
import { apply } from '../src/model.js';
import { expandMotif } from '../src/motifs.js';
import { fitPanel } from '../src/placement.js';
import { handoffFiles, referenceRows } from '../src/handoff.js';
import { sharedProject } from '../src/sharing.js';

export function sourceExample() {
  const f = blank('RAF to ERK', 600, 264);
  const { ops } = expandMotif(f, f.panels[0], 'cascade', 300, 137);
  const sources = [
    { ref: '10.1128/mcb.13.11.6615-6620.1993', description: 'RAF to MEK represents the reported activation of MEK by Raf-1 in vitro.' },
    { ref: 'https://reactome.org/content/detail/R-HSA-5673001', description: 'MEK and ERK summarize the two kinase families in the human RAF/MAP kinase cascade.' },
  ];
  for (const [i, op] of ops.filter((o) => o.op === 'addEdge').entries())
    Object.assign(op.edge, { sources: [sources[i]], label: '[' + (i + 1) + ']', labelY: -20, fontSize: 16 });
  const group = apply(f, ops);
  const text = (id, label, y, fontSize, bold = false) => [
    { op: 'placeAsset', panel: 'A', id, asset: 'text', label, x: 300, y, w: 560, h: 34 },
    { op: 'editNode', panel: 'A', id, changes: { bold, fontSize, textColor: '#1d3854' } },
  ];
  const doc = apply(group, [
    ...text('heading', 'RAF to ERK', 36, 27, true),
    ...text('key', 'Activation arrows   ·   P marks phosphorylation', 221, 17),
  ]);
  const references = new Set(referenceRows(doc).map((r) => r.key));
  const files = handoffFiles(doc, { title: doc.title, references, mm: 89 }, null, 'example');
  const part = sharedProject(apply(group, fitPanel(group, group.panels[0])), { references });
  return {
    'figure.motif.json': files['Figure.motif.json'],
    'proof-89mm.svg': files['Figure.svg'],
    'references.csv': files['References.csv'].replaceAll('\r\n', '\n'),
    'assembly.motif.json': JSON.stringify(part, null, 2) + '\n',
  };
}
