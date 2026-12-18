import { cellBiology } from '../src/illustrations/catalog.js';
import { individualSVG } from './cell-biology.js';

// The release packager receives only files from the explicit catalog.
const icons = Object.fromEntries(cellBiology.map((a) => [a.id + '.svg', individualSVG(a)]));
process.stdout.write(JSON.stringify(icons));
