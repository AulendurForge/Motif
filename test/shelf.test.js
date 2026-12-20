import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assemblyData, assemblyInfo } from '../src/shelf.js';
import { selectionProject, placement } from '../src/fragments.js';
import { apply } from '../src/model.js';
import { signaling, blank } from '../src/templates.js';

test('Shelf saves an isolated selection with neutral IDs and opt-in references', () => {
  const original = signaling(), p = original.panels[0];
  const edge = p.edges.find((e) => e.from === 'ras' && e.to === 'raf');
  edge.note = 'Private note';
  edge.sources = [{ ref: 'PMID: 8413257', description: 'Description' }];
  edge.proposed = true;
  original.title = 'Working title';
  const part = selectionProject(original, p, ['ras', 'raf']);
  const clean = assemblyData(part, '  Example  ', false);
  assert.equal(clean.title, 'Example');
  assert.doesNotMatch(JSON.stringify(clean), /"ras"|"raf"|Working title|Private note|8413257|Description/);
  assert.deepEqual(clean.entities.map((e) => e.id), ['entity1', 'entity2']);
  assert.equal(clean.panels[0].edges[0].proposed, true);
  assert.equal(assemblyInfo(clean).edges, 1);
  assert.equal(assemblyInfo(clean).nodes, 2);
  assert.match(assemblyInfo(clean).labels, /ras/i);
  const sourced = assemblyData(part, 'Example', true);
  assert.deepEqual(sourced.panels[0].edges[0].sources, edge.sources);
  assert.equal(sourced.panels[0].edges[0].note, '');
  assert.equal(part.panels[0].edges[0].note, edge.note);
  for (const name of ['', ' ', 'first\nsecond', 'x'.repeat(65)])
    assert.throws(() => assemblyData(part, name, true), /name/);
});

test('Docking follows an assembly into its own group and repeated inserts have independent identities', () => {
  const original = signaling(), source = original.panels[0];
  const keep = ['membrane', 'rtk', 'ligand'];
  const part = assemblyData(selectionProject(original, source, keep), 'Surface', false);
  const fresh = blank();
  const once = apply(fresh, placement(fresh, fresh.panels[0], part, { x: 540, y: 170 }).operations);
  const twice = apply(once, placement(once, once.panels[0], part, { x: 540, y: 480 }).operations);
  const nodes = twice.panels[0].nodes;
  const docks = nodes.filter((n) => n.dock);
  assert.equal(docks.length, 2);
  assert.notEqual(docks[0].dock, docks[1].dock);
  for (const n of docks) assert.equal(n.group, nodes.find((t) => t.id === n.dock).group);
  const edit = apply(twice, [{ op: 'editEntity', id: docks[1].entity, changes: { label: 'New label' } }]);
  assert.notEqual(edit.entities.find((e) => e.id === docks[0].entity).label, 'New label');
  assert.notEqual(part.entities.find((e) => e.id === docks[0].entity).label, 'New label');
});
