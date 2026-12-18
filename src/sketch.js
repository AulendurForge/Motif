// Deterministic graph layout shared by the editor and the MCP planner.
// Only author-specified relationships are drawn. Repeated names within a sketch are one node.
import { relations, nextId, get } from './model.js';
const arrows = new Map([
  ['->', 'activates'],
  ['→', 'activates'],
  ['-|', 'inhibits'],
  ['⊣', 'inhibits'],
  ['<->', 'reversible'],
  ['↔', 'reversible'],
  ['--', 'binds'],
  ['~>', 'indirect'],
  ['⇢', 'indirect'],
]);
const tokens = /(<->|->|-\||--|~>|→|⊣|↔|⇢|\[[a-z]+\])/gi;
export function parseSketch(source) {
  if (typeof source !== 'string' || source.length > 5000)
    throw Error('Keep the sketch under 5,000 characters.');
  const parts = new Map(),
    edges = [];
  const part = (key, i) => {
    const name = key.trim();
    if (!name || name.length > 36 || /[\[\]|<>→⊣↔⇢]/.test(name))
      throw Error('Line ' + i + ' needs a name of up to 36 characters on each side of an arrow.');
    if (!parts.has(name)) parts.set(name, { name, rank: 0, children: [], parents: [] });
    return parts.get(name);
  };
  const reaches = (from, to, seen = new Set()) => {
    if (seen.has(from)) return false;
    seen.add(from);
    return from === to || from.children.some((child) => reaches(child, to, seen));
  };
  for (const [index, text] of source.split(/\r?\n/).entries()) {
    if (!text.trim()) continue;
    const words = text.split(tokens);
    let a = part(words[0], index + 1);
    for (let i = 1; i < words.length; i += 2) {
      const op = words[i],
        type = arrows.get(op) || op.slice(1, -1).toLowerCase();
      if (!relations.includes(type))
        throw Error('Line ' + (index + 1) + ' has an unknown relationship ' + op + '.');
      const b = part(words[i + 1], index + 1);
      if (a === b) throw Error('Use different source and target names on line ' + (index + 1) + '.');
      const parallel = edges.filter((e) => e.from === a && e.to === b);
      if (!parallel.some((e) => e.type === type)) {
        const feedback = reaches(b, a);
        edges.push({ from: a, to: b, type, feedback, parallel: parallel.length });
        if (!feedback && !a.children.includes(b)) {
          a.children.push(b);
          b.parents.push(a);
        }
      }
      if (parts.size > 40 || edges.length > 64)
        throw Error('Sketch up to 40 objects and 64 connections at a time.');
      a = b;
    }
  }
  if (!parts.size) throw Error('Enter a pathway.');
  if (parts.size > 40) throw Error('Sketch up to 40 objects at a time.');
  // Feedback edges are routed separately so cyclic pathways still have ordered columns.
  const nodes = [...parts.values()],
    queue = nodes.filter((n) => !n.parents.length);
  for (const node of nodes) node.incoming = node.parents.length;
  for (const node of queue)
    for (const next of node.children) {
      next.rank = Math.max(next.rank, node.rank + 1);
      if (!--next.incoming) queue.push(next);
    }
  // Keep shorter input branches close to a shared target without disturbing order.
  for (const node of queue.reverse())
    if (node.children.length) node.rank = Math.min(...node.children.map((child) => child.rank)) - 1;
  return { nodes, edges };
}

export function planSketch(figure, { source, panel, vertical = false }) {
  const { nodes, edges } = parseSketch(source);
  const columns = Array.from({ length: 1 + Math.max(...nodes.map((n) => n.rank)) }, () => []);
  for (const node of nodes) columns[node.rank].push(node);
  for (const column of columns) {
    for (const node of column)
      node.index = node.parents.reduce((s, n) => s + n.index, 0) / (node.parents.length || 1);
    column.sort((a, b) => a.index - b.index);
    column.forEach((n, i) => {
      n.index = i - (column.length - 1) / 2;
    });
  }
  const withLabels = edges.some((e) => ['transcribes', 'translates', 'translocates'].includes(e.type));
  const wide = Math.min(
    475,
    Math.max(104, Math.round(Math.max(...nodes.map((n) => [...n.name].length)) * 11.8 + 34)),
  );
  const along = vertical ? 163 : wide + (withLabels ? 170 : 105),
    across = vertical ? wide + 60 : 118;
  const cols = columns.length,
    lanes = Math.max(...columns.map((c) => c.length));
  const backwards = edges.some((e) => e.feedback || e.parallel || e.to.rank - e.from.rank > 1);
  const pad = backwards ? 102 : 0;
  const span = (cols - 1) * along,
    other = (lanes - 1) * across;
  const requiredWidth = (vertical ? other + 2 * pad : span) + wide + 68;
  const requiredHeight = (vertical ? span : other + 2 * pad) + 144;
  const width = Math.max(400, requiredWidth),
    height = Math.max(260, requiredHeight);
  if (width > 5000 || height > 5000)
    throw Error('This drawing exceeds the page size. Split the sketch into shorter paths.');
  const dest = panel ? get(figure.panels, panel) : null;
  if (!dest && figure.panels.length >= 16)
    throw Error('Choose an existing panel or remove a panel first.');
  if (dest && (dest.width < requiredWidth || dest.height - (dest.header ? 46 : 0) < requiredHeight))
    throw Error('This sketch needs more space. Use a new panel or make the page larger.');
  const id =
    dest?.id || 'ABCDEFGHIJKLMNOP'.split('').find((key) => !figure.panels.some((p) => p.id === key));
  const operations = dest
    ? []
    : [{ op: 'addPanel', id, title: 'Pathway', width, height, header: false, backdrop: 'plain' }];
  const cx = (dest?.width ?? width) / 2,
    cy = ((dest?.height ?? height) + (dest?.header ? 46 : 0)) / 2;
  const pool = [...figure.entities, ...(dest?.nodes || []), ...(dest?.edges || [])];
  const allocate = (base) => {
    const id = nextId(pool, base);
    pool.push({ id });
    return id;
  };
  const colors = ['teal', 'blue', 'violet', 'coral', 'gold', 'green'];
  for (const n of nodes) {
    const primary = along * (n.rank - (cols - 1) / 2),
      secondary = n.index * across;
    const x = Math.round(cx + (vertical ? secondary : primary)),
      y = Math.round(cy + (vertical ? primary : secondary));
    const base = n.name
      .replace(/[^a-z0-9_-]/gi, '-')
      .replace(/^[^a-z]+/i, '')
      .slice(0, 35);
    n.id = allocate(base || 'protein');
    operations.push({
      op: 'placeAsset',
      panel: id,
      id: n.id,
      asset: 'protein',
      label: n.name,
      x,
      y,
      w: wide,
      h: 62,
      color: colors[n.rank % colors.length],
    });
  }
  for (const { from, to, type, feedback, parallel } of edges) {
    const curved = feedback || to.rank - from.rank > 1;
    const bend = feedback ? 169 : curved ? -159 : parallel ? Math.min(154, 81 * parallel) : 0;
    operations.push({
      op: 'addEdge',
      panel: id,
      edge: { id: allocate('link'), from: from.id, to: to.id, relation: type, bend },
    });
  }
  return { panel: id, ids: nodes.map((n) => n.id), operations };
}
