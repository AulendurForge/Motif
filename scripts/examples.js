import { mkdirSync, writeFileSync } from 'node:fs';
import { templates } from '../src/templates.js';
import { planSketch } from '../src/sketch.js';
import { apply } from '../src/model.js';
import { blank } from '../src/templates.js';
import { render } from '../src/render.js';
import { cellBiologyFigure } from './cell-biology.js';
import { sourceExample } from './source-example.js';

mkdirSync('examples', { recursive: true });
function save(name, figure) {
  writeFileSync('examples/' + name + '.motif.json', JSON.stringify(figure, null, 2) + '\n');
}
for (const [id, name] of Object.entries({
  signal: 'mapk',
  transport: 'membrane',
  expression: 'gene-expression',
  cell: 'animal-cell',
})) {
  save(name, templates.find((t) => t[0] === id)[2]());
}
const start = blank('Signaling sketch');
const { operations } = planSketch(start, {
  source: 'RAS -> RAF -> MEK -> ERK\nInhibitor -| MEK',
  panel: 'A',
});
save('sketch', apply(start, operations));
const collection = cellBiologyFigure();
save('cell-biology', collection);
writeFileSync('examples/cell-biology.svg', render(collection) + '\n');
mkdirSync('examples/interaction-sources', { recursive: true });
for (const [file, content] of Object.entries(sourceExample()))
  writeFileSync('examples/interaction-sources/' + file, content);
