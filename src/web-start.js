import { templates } from './templates.js';
import { motifs, motifFigure } from './motifs.js';
import { demoPosition } from './web-link.js';
import { cellExample, sampleLink } from './format-example.js';

const template = (id) => templates.find(([key]) => key === id)[2];
export const webFigures = new Map([
  ['animal-cell', template('cell')],
  ['membrane', template('transport')],
  ['gene-expression', template('expression')],
  ['mapk', template('signal')],
  ['autophagy', () => motifFigure(motifs.find((m) => m.id === 'autophagy'))],
  ['comparison', template('example')],
]);

export function webStart(fragment) {
  if (fragment === '#blank') return template('plain')();
  const example = sampleLink(fragment);
  if (example) return cellExample(example.key, example.before);
  const moved = /^#mapk\/(\d{1,3})\/(\d{1,3})$/.exec(fragment);
  if (moved) {
    const figure = webFigures.get('mapk')();
    const mek = figure.panels[0].nodes.find((node) => node.id === 'mek');
    Object.assign(mek, demoPosition(Number(moved[1]), Number(moved[2])));
    return figure;
  }
  if (fragment.startsWith('#')) return webFigures.get(fragment.slice(1))?.();
}
