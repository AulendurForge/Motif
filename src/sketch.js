// Deterministic graph layout shared by the editor and the MCP planner.
// Only author-specified relationships are drawn. Repeated names within a sketch are one node.
import { relations, nextId, get, apply, displayed } from './model.js';
import { blank } from './templates.js';
import { sketchIllustration } from './library.js';
import { contentBox, findSpace, routeNewEdges } from './placement.js';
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

// Use the same fitted page and IDs as a new-panel sketch, with an empty
// namespace so none of the demo's artwork or data comes along for the ride.
export function sketchFigure(options, title = 'Pathway sketch') {
  const plan = planSketch({ entities: [], panels: [] }, { ...options, panel: undefined });
  const [page, ...operations] = plan.operations;
  const f = blank(title, page.width, page.height);
  f.panels[0].title = page.title;
  return apply(f, operations);
}

export function continuationOptions(f, panel, source) {
  const { nodes } = parseSketch(source);
  const name = nodes[0].name;
  return nodes.length < 2 ? [] : panel.nodes
    .filter((n) => displayed(f.entities, n).label === name)
    .map(({ id, x, y }) => ({ id, name, x, y }));
}

export function planSketch(figure, { source, panel, vertical = false, illustrations = false, continueFrom }) {
  const { nodes, edges } = parseSketch(source);
  const dest = panel ? get(figure.panels, panel) : null;
  const existing = continueFrom && dest && continuationOptions(figure, dest, source)
    .find((n) => n.id === continueFrom);
  if (continueFrom && !existing) throw Error('Choose a matching starting object in the current panel.');
  if (illustrations)
    for (const n of nodes) {
      const a = sketchIllustration(n.name);
      if (!a) continue;
      const s = Math.min(1, 180 / a.w, 108 / a.h);
      n.drawing = { asset: a.id, w: Math.round(a.w * s), h: Math.round(a.h * s), color: a.color };
    }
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
  const pictured = nodes.some((n) => n.drawing);
  const labelWidth = (n) => Math.round([...n.name].length * 11.8) + 34;
  const wide = Math.max(104, ...nodes.map((n) => n.drawing?.w ?? labelWidth(n)));
  const tall = Math.max(...nodes.map((n) => n.drawing?.h ?? 62));
  // Place captions perpendicular to the main route. Reserve the space only
  // when the sketch actually contains illustrations.
  const caption = vertical ? Math.max(0, ...nodes.filter((n) => n.drawing).map(labelWidth)) : 0;
  const column = vertical ? wide + caption : Math.max(wide, ...nodes.map(labelWidth));
  const along = vertical ? (pictured ? 212 : 163) : column + (withLabels ? 170 : 105),
    across = vertical ? column + 60 : pictured ? 185 : 118;
  const cols = columns.length,
    lanes = Math.max(...columns.map((c) => c.length));
  const backwards = edges.some((e) => e.feedback || e.parallel || e.to.rank - e.from.rank > 1);
  const pad = backwards ? 102 : 0;
  const span = (cols - 1) * along,
    other = (lanes - 1) * across;
  const requiredWidth = (vertical ? other + 2 * pad : span) + column + 68;
  const requiredHeight = (vertical ? span : other + 2 * pad) + (pictured ? 198 : 144);
  const width = Math.max(400, requiredWidth),
    height = Math.max(260, requiredHeight);
  if (width > 5000 || height > 5000)
    throw Error('This drawing exceeds the page size. Split the sketch into shorter paths.');
  if (!dest && figure.panels.length >= 16)
    throw Error('Choose an existing panel or remove a panel first.');
  if (dest && !existing && (dest.width < requiredWidth || dest.height - (dest.header ? 46 : 0) < requiredHeight))
    throw Error('This sketch needs more space. Use a new panel or make the page larger.');
  const id =
    dest?.id || 'ABCDEFGHIJKLMNOP'.split('').find((key) => !figure.panels.some((p) => p.id === key));
  const operations = dest
    ? []
    : [{ op: 'addPanel', id, title: 'Pathway', width, height, header: false, backdrop: 'plain' }];
  const cx = (dest?.width ?? width) / 2 - caption / 2,
    cy = ((dest?.height ?? height) + (dest?.header ? 46 : 0)) / 2 - (pictured && !vertical ? 14 : 0);
  const pool = [...figure.entities, ...(dest?.nodes || []), ...(dest?.edges || [])];
  const allocate = (base) => {
    const id = nextId(pool, base);
    pool.push({ id });
    return id;
  };
  const colors = ['teal', 'blue', 'violet', 'coral', 'gold', 'green'];
  let offset = { x: 0, y: 0 };
  for (const n of nodes) {
    const primary = along * (n.rank - (cols - 1) / 2),
      secondary = n.index * across;
    const x = Math.round(cx + (vertical ? secondary : primary)),
      y = Math.round(cy + (vertical ? primary : secondary));
    if (existing && n === nodes[0]) {
      n.id = existing.id;
      offset = { x: existing.x - x, y: existing.y - y };
      continue;
    }
    const base = n.name
      .replace(/[^a-z0-9_-]/gi, '-')
      .replace(/^[^a-z]+/i, '')
      .slice(0, 35);
    n.id = allocate(base || 'protein');
    operations.push({
      op: 'placeAsset',
      panel: id,
      id: n.id,
      label: n.name,
      x,
      y,
      ...(n.drawing || { asset: 'protein', w: wide, h: 62, color: colors[n.rank % colors.length] }),
    });
    if (n.drawing)
      operations.push({
        op: 'editNode',
        panel: id,
        id: n.id,
        changes: vertical
          ? { placement: 'right', labelX: Math.round((wide - n.drawing.w) / 2) }
          : { placement: 'bottom', labelY: Math.round((tall - n.drawing.h) / 2) },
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
  const ids = nodes.slice(existing ? 1 : 0).map((n) => n.id);
  if (dest?.nodes.length) {
    const placements = operations.filter((op) => op.op === 'placeAsset');
    // Measure at a temporary positive origin even when the continuation is
    // longer than the available width. Only the new objects may translate.
    const dx = Math.max(0, -Math.min(...placements.map((op) => op.x)));
    const dy = Math.max(0, -Math.min(...placements.map((op) => op.y)));
    for (const op of placements) { op.x += dx; op.y += dy; }
    const preview = apply(figure, operations);
    const box = contentBox(preview, get(preview.panels, id), ids);
    const point = findSpace(figure, dest, Math.ceil(box.w) + 2, Math.ceil(box.h) + 2, {
      x: box.cx + offset.x - dx, y: box.cy + offset.y - dy,
    });
    if (!point) throw Error('No open space for this path. Use a new panel or make the page larger.');
    for (const op of placements) {
      op.x += Math.round(point.x - box.cx);
      op.y += Math.round(point.y - box.cy);
    }
    routeNewEdges(figure, operations);
  }
  return { panel: id, ids, operations };
}
