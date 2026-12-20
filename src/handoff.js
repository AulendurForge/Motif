import { citation, sourceKey } from './citations.js';
import { sharedProject, artworkSVG } from './sharing.js';
import { publicationSize } from './publication.js';
import { creditRecord } from './credits.js';
import { panelLetter } from './panels.js';
import { displayed, get } from './model.js';
import { byId } from './library.js';
import { render, typeNames } from './render.js';

function endpoint(f, p, id) {
  const n = get(p.nodes, id), e = displayed(f.entities, n), shape = byId.get(e.shape);
  const visible = n.opacity && n.textColor !== 'none' &&
    (n.placement === 'auto' ? shape.placement : n.placement) !== 'hidden';
  return visible ? e.label : 'Object ' + (p.nodes.indexOf(n) + 1);
}

export function referenceRows(f) {
  const rows = [];
  for (const [i, p] of f.panels.entries())
    for (const [j, e] of p.edges.entries())
      for (const [k, s] of (e.sources || []).entries()) {
        const ref = citation(s.ref);
        rows.push({
          key: sourceKey(i, j, k), panel: panelLetter(f, i) || String(i + 1),
          interaction: j + 1, from: endpoint(f, p, e.from), to: endpoint(f, p, e.to),
          relation: typeNames[e.relation], proposed: e.proposed, ...ref, description: s.description,
        });
      }
  return rows;
}

function cell(value) {
  const text = String(value).replace(/[\r\n\t]+/g, ' ');
  // Quoting alone does not prevent spreadsheets from interpreting formulas.
  return '"' + (/^\s*[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
}
export function referenceCSV(rows) {
  const records = [
    ['Panel', 'Interaction', 'From', 'Relationship', 'To', 'Proposed', 'Source type',
      'Identifier or URL', 'Source link', 'Author description'],
    ...rows.map((r) => [r.panel, r.interaction, r.from, r.relation, r.to, r.proposed ? 'Yes' : 'No',
      r.kind, r.value, r.url, r.description]),
  ];
  return records.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

// Generate every file from the very same cleaned project. In particular, an
// omitted image must not reappear in the figure or its embedded resources.
export function handoffFiles(f, { title, references, includeImages, mm = 180 }, readImage, version) {
  const { images = {}, ...copy } = sharedProject(f, { title, references, includeImages }, readImage);
  const svg = render(copy, null, { images: new Map(Object.entries(images)) });
  const rows = referenceRows(copy);
  const project = Object.keys(images).length ? { ...copy, images } : copy;
  return {
    'Figure.motif.json': JSON.stringify(project, null, 2) + '\n',
    'Figure.svg': artworkSVG(publicationSize(svg, mm).svg) + '\n',
    'Artwork-credits.txt': creditRecord(copy, version).text,
    ...(rows.length ? { 'References.csv': referenceCSV(rows) } : {}),
  };
}
