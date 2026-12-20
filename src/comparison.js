import { displayed, get, nextId } from './model.js';
import { typeNames } from './render.js';
import { signaling } from './templates.js';

export function unlinkCopy(f, p, n) {
  const e = displayed(f.entities, n), id = nextId(f.entities, 'molecule');
  return [
    { op: 'addEntity', entity: { ...e, id } },
    { op: 'editNode', panel: p.id, id: n.id, changes: { entity: id, labelOverride: '', labelStyles: [] } },
  ];
}

// The shipped MAPK project predates the automatic legend. Offer to remove
// only the complete, unmodified set of four symbols and never an attached item.
export function starterKeys(f) {
  const sample = signaling();
  const reference = sample.panels[0].nodes.filter((n) => ['key', 'key2', 'legendP', 'keyArrow'].includes(n.id));
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const result = [];
  for (const p of f.panels) {
    const keys = reference.map((ref) => p.nodes.find((n) => equal(ref, n)));
    if (keys.some((n) => !n || !equal(get(f.entities, n.entity), get(sample.entities, n.entity)) ||
      p.edges.some((e) => e.from === n.id || e.to === n.id))) continue;
    result.push(...keys.map((n) => ({ op: 'removeNode', panel: p.id, id: n.id })));
  }
  return result;
}

function state(n) {
  return [n.phosphorylated ? 'P' : '', n.mark].filter(Boolean).join(', ') || 'No mark';
}
const linkText = (edge) => [
  typeNames[edge.relation],
  edge.proposed && 'proposed',
  !edge.hideLabel && edge.label,
].filter(Boolean).join(' · ');

// Match repeated placements by stable ID first, then by shared identity.
// Never assume that identical labels imply a biological relationship.
export function comparePanels(f, a, b) {
  const rows = [], unmatched = new Set(b.nodes), pairs = new Map();
  for (const sameId of [true, false])
    for (const left of a.nodes) {
      if (pairs.has(left.id)) continue;
      const matches = [...unmatched].filter((n) =>
        n.entity === left.entity && (!sameId || n.id === left.id));
      if (!sameId && (matches.length !== 1 ||
        a.nodes.filter((n) => !pairs.has(n.id) && n.entity === left.entity).length !== 1)) continue;
      const right = matches[0];
      if (!right) continue;
      pairs.set(left.id, right);
      unmatched.delete(right);
    }
  const name = (n) => displayed(f.entities, n).label;
  const add = (kind, label, before, after, item, p = b) =>
    rows.push({ kind, label, before, after, panel: p.id, id: item.id });
  for (const left of a.nodes) {
    const right = pairs.get(left.id);
    if (!right) {
      add('Object', name(left), 'Present', 'Absent', left, a);
      continue;
    }
    if (name(left) !== name(right)) add('Label', name(left), name(left), name(right), right);
    if (state(left) !== state(right)) add('State', name(right), state(left), state(right), right);
  }
  for (const n of unmatched) add('Object', name(n), 'Absent', 'Present', n);
  const others = new Set(b.edges);
  const endpoints = (p, e) => name(get(p.nodes, e.from)) + ' → ' + name(get(p.nodes, e.to));
  for (const first of a.edges) {
    const matches = [...others].filter((edge) => edge.from === pairs.get(first.from)?.id &&
      edge.to === pairs.get(first.to)?.id);
    const other = matches.find((e) => e.id === first.id) ||
      matches.find((e) => e.relation === first.relation) || matches[0];
    if (other) others.delete(other);
    if (!other) add('Connection', endpoints(a, first), linkText(first), 'Absent', first, a);
    else if (linkText(first) !== linkText(other))
      add('Connection', endpoints(b, other), linkText(first), linkText(other), other);
  }
  for (const e of others) add('Connection', endpoints(b, e), 'Absent', linkText(e), e);
  return rows;
}
