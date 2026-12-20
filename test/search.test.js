import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchAssets, matchesLabel, offerProtein, sketchIllustration } from '../src/library.js';

const ids = (query) => searchAssets(query).map((a) => a.id);
test('Biological names match words and aliases without interior substring hits', () => {
  assert.deepEqual(ids('RAS'), ['protein']);
  assert.deepEqual(ids('RAF'), ['kinase']);
  assert.equal(matchesLabel('Polymerase', 'RAS'), false);
  assert.equal(matchesLabel('Trafficking', 'RAF'), false);
  assert.equal(matchesLabel('Activated RAF-1', 'RAF'), true);
  assert.equal(matchesLabel('β-tubulin', 'beta tubulin'), true);
  for (const [query, id] of Object.entries({
    'β tubulin': 'tubulin', 'α helix': 'helix', 'alpha-helices': 'helix',
    ribosomes: 'ribosome', nuclei: 'nucleus', lysosomes: 'lysosome',
    'MAP kinase': 'kinase', 'G–actin': 'g-actin', 'F-actin': 'f-actin',
    RBC: 'bio-a3b0c11b92', PACSIN2: 'syndapin2',
  })) assert.equal(ids(query)[0], id, query);
  assert.ok(ids('mitochondria').includes('mito'));
  assert.ok(!ids('F-actin').includes('g-actin'));
  assert.ok(!ids('G-actin').includes('f-actin'));
});

test('Missing illustrations offer explicit, exactly labeled generic proteins', () => {
  for (const q of ['EGFR', 'ERK1/2', 'RAF', 'RAS', 'actin', 'SAMPLE-3']) {
    assert.equal(offerProtein(q, searchAssets(q)), true, q);
    assert.equal(sketchIllustration(q), undefined, q);
  }
  for (const q of ['', '   ', '?', 'α helix', 'F-actin', 'SQSTM1', 'ribosomes', 'RBC', 'a'.repeat(81)])
    assert.equal(offerProtein(q, searchAssets(q)), false, q);
});
