// Synthetic artwork only. This fixture exercises the two-profile review
// without requiring a published example or a participant's private project.
import { Resvg } from '@resvg/resvg-js';
import { render } from '../src/render.js';
import { apply } from '../src/model.js';
import { blank } from '../src/templates.js';
import { planSketch } from '../src/sketch.js';
import { publicationSize } from '../src/publication.js';
import { artworkSVG } from '../src/sharing.js';
import { cellExample } from '../src/format-example.js';
import { printTargets } from '../src/print-targets.js';

// AACR and the print poster share one editable canvas.
export function publicationExamples() {
  return Object.fromEntries([...printTargets].filter(([, t]) => !t.layout)
    .map(([key]) => [key, cellExample(key)]));
}

export function practiceImage() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120">
    <rect width="240" height="120" rx="10" fill="#edf5f8"/>
    <path d="M24 24V96H218M24 60H218" stroke="#c2d4de" stroke-width="2" fill="none"/>
    <path d="M36 86L88 42L145 64L201 22" fill="none" stroke="#237c7b" stroke-linejoin="round" stroke-width="5"/>
    ${[[36, 86], [88, 42], [145, 64], [201, 22]].map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="6" fill="#155259" stroke="white" stroke-width="2"/>`).join('')}
  </svg>`;
  return new Resvg(svg).render().asPng();
}

export function practiceFiles() {
  const f = blank('Two conditions', 824, 356);
  const key = '1'.repeat(32);
  const png = practiceImage().toString('base64');
  const images = { [key]: 'data:image/png;base64,' + png };
  const sketch = planSketch(f, { source: 'Signal -> Relay -> Output', panel: 'A' });
  const doc = apply(f, [
    { op: 'editPanel', panel: 'A', changes: { title: 'Condition A', header: true } },
    ...sketch.operations,
    ...sketch.ids.map((id) => ({ op: 'editNode', panel: 'A', id, changes: { y: 266, w: 140 } })),
    { op: 'addEntity', entity: { id: 'image', label: 'Image', shape: 'image', color: 'slate',
      pixels: { w: 240, h: 120 }, media: key } },
    { op: 'addNode', panel: 'A', node: { id: 'image', entity: 'image', x: 412, y: 125, w: 200, h: 100, placement: 'hidden' } },
    { op: 'duplicatePanel', panel: 'A', id: 'B', title: 'Condition B' },
    { op: 'editNode', panel: 'B', id: 'Relay', changes: { phosphorylated: true } },
    { op: 'arrangePanels', arrangement: { columns: 1, gap: 26, letters: 'upper' } },
    { op: 'setLegend', visible: true, labels: { activates: 'Stimulates' } },
    { op: 'styleText', marks: 19, labels: 21, legend: 19, headings: 21 },
  ]);
  const svg = render(doc, null, { images: new Map(Object.entries(images)) });
  return {
    project: JSON.stringify({ ...doc, images }, null, 2) + '\n',
    proof: artworkSVG(publicationSize(svg, 89).svg) + '\n',
    png,
  };
}
