import { validate, nextId } from './model.js';
import { selectionBox } from './render.js';

// A selection is a normal project, so opening it on its own always works.
export function selectionProject(figure, p, ids) {
  const chosen = new Set(ids);
  const nodes = p.nodes
    .filter((n) => chosen.has(n.id))
    .map((n) => ({ ...n, dock: chosen.has(n.dock) ? n.dock : '' }));
  if (!nodes.length) throw Error('Select at least one object.');
  const edges = p.edges.filter((e) => chosen.has(e.from) && chosen.has(e.to));
  const used = new Set(nodes.map((n) => n.entity));
  return validate({
    version: 1,
    title: figure.title,
    legend: false,
    entities: figure.entities.filter((e) => used.has(e.id)),
    panels: [
      {
        ...p,
        title: 'Selection',
        backdrop: 'plain',
        header: false,
        background: '#ffffff',
        nodes,
        edges,
      },
    ],
  });
}

// Allocate new IDs in two passes to preserve links even when a track follows its attachments.
export function placement(figure, p, project, point = null) {
  const part = project.panels[0],
    pool = [...p.nodes, ...p.edges],
    operations = [],
    map = new Map(),
    ids = [],
    groups = new Map(),
    entities = [...figure.entities],
    entityMap = new Map();
  const box = selectionBox(project, part.nodes);
  if (point && (box.w > p.width + 1 || box.h > p.height + 1))
    throw Error('This selection is too large for the panel. Increase the page size first.');
  const clamp = (x, a, b) => Math.min(Math.max(a, x), b);
  const offset = (key, size) => {
    const delta = point ? Math.round(point[key] - box[key]) : 24;
    const a = Math.ceil(box[size] / 2 - box[key]),
      b = Math.floor(p[size === 'w' ? 'width' : 'height'] - box[size] / 2 - box[key]);
    return a <= b ? clamp(delta, a, b) : delta;
  };
  const dx = offset('x', 'w'),
    dy = offset('y', 'h');
  for (const e of project.entities) {
    const id = nextId(entities, e.id);
    const entity = { ...e, id };
    entities.push(entity);
    entityMap.set(e.id, id);
    operations.push({ op: 'addEntity', entity });
  }
  const createGroup = () => 'g' + crypto.randomUUID().slice(0, 10);
  const group = point && part.nodes.length > 1 ? createGroup() : '';
  for (const n of part.nodes) {
    const id = nextId(pool, n.id);
    pool.push({ id });
    map.set(n.id, id);
    ids.push(id);
    if (n.group && !groups.has(n.group)) groups.set(n.group, createGroup());
  }
  for (const n of part.nodes) {
    const node = {
      ...n,
      id: map.get(n.id),
      entity: entityMap.get(n.entity),
      x: clamp(n.x + dx, 0, p.width),
      y: clamp(n.y + dy, 0, p.height),
      group: group || groups.get(n.group) || '',
      dock: map.get(n.dock) || '',
      locked: false,
    };
    operations.push({ op: 'addNode', panel: p.id, node });
  }
  for (const edge of part.edges) {
    const id = nextId(pool, edge.id);
    pool.push({ id });
    operations.push({
      op: 'addEdge',
      panel: p.id,
      edge: { ...edge, id, from: map.get(edge.from), to: map.get(edge.to) },
    });
  }
  return { operations, ids };
}
