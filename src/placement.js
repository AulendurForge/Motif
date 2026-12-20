// Measure proposed positions in panel units. This module has no DOM or history
// dependency, so previews, applied commands and MCP plans agree.
import { apply, get, displayed, nextId } from './model.js';
import { dimensions, bounds, labelLayout, geometry, rotate, glyphs } from './render.js';

const rectangle = (x, y, w, h) => ({ x: x - w / 2, y: y - h / 2, r: x + w / 2, b: y + h / 2 });
export function extent(boxes) {
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  const r = Math.max(...boxes.map((b) => b.r)), b = Math.max(...boxes.map((b) => b.b));
  return { x, y, r, b, w: r - x, h: b - y, cx: (x + r) / 2, cy: (y + b) / 2 };
}
// Conservative fallback for planning before the SVG is attached to a document.
// Publication checks measure actual glyph bounds separately.
const textWidth = (text, size) => Array.from(text).reduce((width, ch) =>
  width + size * (/[ilI.!,\s]/.test(ch) ? 0.36 : /[MW@]|\p{Script=Han}/u.test(ch) ? 1 : 0.68), 0);

export function objectBox(f, n) {
  const e = displayed(f.entities, n), [w, h] = dimensions(e, n);
  const boxes = [bounds(n, f.entities)];
  const include = (x, y, width, height) => {
    const c = rotate(x, y, n.rotation);
    const a = rotate(width, 0, n.rotation), b = rotate(0, height, n.rotation);
    boxes.push(rectangle(n.x + c.x, n.y + c.y, Math.abs(a.x) + Math.abs(b.x), Math.abs(a.y) + Math.abs(b.y)));
  };
  const label = labelLayout(e, n, w, h);
  if (label) {
    const { x, y, lines, lh, anchor, fontSize } = label;
    const width = Math.max(...lines.map((line) => textWidth(line, fontSize)));
    include(x + ({ start: 0.5, middle: 0, end: -0.5 }[anchor] * width), y, width, lh * lines.length);
  }
  const k = (f.typography?.marks || 14) / 14;
  if (n.phosphorylated) include(0, -h / 2 - 3 * k, 26 * k, 26 * k);
  if (n.mark) include(n.phosphorylated ? 30 * k : 0, -h / 2 - 3 * k, 36 * k, 36 * k);
  return extent(boxes);
}

function edgePoints(path) {
  const { start, end, points } = path;
  if (points.length !== 1) return [start, ...points, end];
  const [c] = points;
  const count = Math.max(8, Math.min(128, Math.ceil((Math.hypot(c.x - start.x, c.y - start.y) +
    Math.hypot(end.x - c.x, end.y - c.y)) / 14)));
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count, u = 1 - t;
    return {
      x: u * u * start.x + 2 * u * t * c.x + t * t * end.x,
      y: u * u * start.y + 2 * u * t * c.y + t * t * end.y,
    };
  });
}
export function edgeBox(f, p, e) {
  const path = geometry(p, e, f.entities), size = Math.max(12, e.lineWidth * 6);
  const boxes = edgePoints(path).map(({ x, y }) => rectangle(x, y, size, size));
  const label = !e.hideLabel && (e.label || glyphs(e.relation)[3]);
  if (label) boxes.push(rectangle(path.mid.x + e.labelX, path.mid.y + e.labelY,
    textWidth(label, e.fontSize) + 5, e.fontSize * 1.3 + 5));
  return extent(boxes);
}

export function contentBox(f, p, ids) {
  const selected = ids && new Set(ids);
  return extent([
    ...p.nodes.filter((n) => !selected || selected.has(n.id)).map((n) => objectBox(f, n)),
    ...p.edges.filter((e) => !selected || (selected.has(e.from) && selected.has(e.to)))
      .map((e) => edgeBox(f, p, e)),
  ]);
}

// For a fixed width and height the closest feasible center lies at the desired
// point, a page limit or an obstacle boundary. Sweep those y values, merging
// all forbidden x intervals on each row. Never move an existing object.
function nearest(p, boxes, w, h, preferred, gap) {
  const left = Math.ceil(w / 2), right = p.width - left;
  const top = Math.ceil(h / 2) + (p.header ? 46 : 0), bottom = p.height - Math.ceil(h / 2);
  if (left > right || top > bottom) return null;
  const x = Math.round(preferred.x), y = Math.round(preferred.y);
  const blocked = boxes.map((box) => ({
    l: Math.floor(box.x - w / 2 - gap), r: Math.ceil(box.r + w / 2 + gap),
    t: Math.floor(box.y - h / 2 - gap), b: Math.ceil(box.b + h / 2 + gap),
  })).sort((a, b) => a.l - b.l);
  const rows = new Set([Math.max(top, Math.min(bottom, y)), top, bottom]);
  for (const { t, b } of blocked) {
    if (t >= top && t <= bottom) rows.add(t);
    if (b >= top && b <= bottom) rows.add(b);
  }
  let best = null, cost = Infinity;
  for (const cy of rows) {
    if ((cy - y) ** 2 >= cost) continue;
    let start = left;
    const test = (end) => {
      if (start > end) return;
      const cx = Math.max(start, Math.min(x, end)), distance = (cx - x) ** 2 + (cy - y) ** 2;
      if (distance < cost) {
        best = { x: cx, y: cy };
        cost = distance;
      }
    };
    for (const b of blocked) {
      if (b.t >= cy || b.b <= cy || b.r <= start) continue;
      if (b.l >= right) break;
      test(b.l);
      start = b.r;
      if (start > right) break;
    }
    test(right);
    if (!cost) return best;
  }
  return best;
}

function obstacles(f, p) {
  // Ignore background rectangles and large enclosing compartments. A locked
  // foreground item and an ordinary item occupy the same amount of space.
  return p.nodes.filter((n) => n.opacity && !(n.z < 0 &&
    ['compartment', 'rect', 'cell', 'cellwall', 'nucleus'].includes(displayed(f.entities, n).shape)))
    .map((n) => ({ id: n.id, ...objectBox(f, n) }));
}

export function findSpace(f, p, w, h, preferred = {
  x: p.width / 2, y: (p.height + (p.header ? 46 : 0)) / 2,
}) {
  const objects = obstacles(f, p);
  if (p.edges.length) {
    const clear = nearest(p, [...objects, ...p.edges.map((e) => edgeBox(f, p, e))], w, h, preferred, 14);
    if (clear) return clear;
  }
  return nearest(p, objects, w, h, preferred, 14) || nearest(p, objects, w, h, preferred, 4);
}

export function placementChoices(f, p, width, height, point) {
  const w = Math.ceil(width), h = Math.ceil(height), top = p.header ? 46 : 0;
  const fits = w <= p.width && h <= p.height - top;
  if (point && !fits) throw Error('Increase the panel size to fit the drop, or click to choose another panel.');
  const position = point ? {
    x: Math.round(Math.max(w / 2, Math.min(p.width - w / 2, point.x))),
    y: Math.round(Math.max(h / 2 + top, Math.min(p.height - h / 2, point.y))),
  } : findSpace(f, p, w, h);
  if (position) return [{ key: 'here', p, position, before: [] }];
  const choices = [];
  const larger = [
    { ...p, width: p.width + w + 32, height: Math.max(p.height, h + top + 32) },
    { ...p, width: Math.max(p.width, w + 32), height: p.height + h + 32 },
  ].sort((a, b) => a.width * a.height - b.width * b.height);
  for (const next of larger) {
    const { width, height } = next;
    if (width > 5000 || height > 5000 || p.backdrop === 'cell') continue;
    const position = findSpace(f, next, w, h);
    if (!position) continue;
    choices.push({ key: 'grow', name: `Enlarge this panel to ${width} × ${height}`, p: next, position,
      before: [{ op: 'editPanel', panel: p.id, changes: { width, height } }] });
    break;
  }
  if (f.panels.length < 16 && w <= 5000 && h <= 5000) {
    const width = Math.min(5000, Math.max(p.width, w + 40));
    const height = Math.min(5000, Math.max(p.height, h + 40));
    const spec = { id: nextId(f.panels, 'Panel'), title: 'Panel ' + (f.panels.length + 1),
      width, height, header: false, backdrop: 'plain' };
    choices.push({ key: 'new', name: 'Use a new panel', p: { ...spec, nodes: [], edges: [] },
      position: { x: Math.round(width / 2), y: Math.round(height / 2) },
      before: [{ op: 'addPanel', ...spec }] });
  }
  if (fits) choices.push({ key: 'overlap', name: 'Place over existing artwork', p, before: [],
    position: { x: Math.round(p.width / 2), y: Math.round((p.height + top) / 2) } });
  if (!choices.length) throw Error('No room. Increase the page size or choose a different panel.');
  return choices;
}

// A short quadratic arc usually clears a neighboring object. Keep manual
// routes, feedback and parallel links intact. Store the chosen bend as an
// ordinary editable number, so moving other artwork cannot reroute old work.
export function clearBend(f, p, e, boxes = obstacles(f, p)) {
  const unrelated = boxes.filter((b) => b.id !== e.from && b.id !== e.to);
  const valid = (bend) => {
    const path = geometry(p, { start: 'auto', end: 'auto', ...e, route: 'curve', bend }, f.entities);
    const points = edgePoints(path);
    if (points.some(({ x, y }) => x < 4 || y < (p.header ? 50 : 4) || x > p.width - 4 || y > p.height - 4))
      return false;
    const pad = 6 + (e.lineWidth || 2.7) / 2;
    return unrelated.every((b) => !points.some(({ x, y }) =>
      x > b.x - pad && x < b.r + pad && y > b.y - pad && y < b.b + pad));
  };
  if (valid(0)) return 0;
  for (const amount of [36, 64, 96, 132, 180, 240, 320, 440, 620, 840, 1140, 1600, 2200])
    for (const bend of [-amount, amount]) if (valid(bend)) return bend;
  return null;
}

export function routeNewEdges(f, operations) {
  const pending = operations.filter((op) => op.op === 'addEdge' && !op.edge.bend &&
    (!op.edge.route || op.edge.route === 'curve'));
  if (!pending.length) return operations;
  const next = apply(f, operations);
  const panels = new Map();
  for (const op of pending) {
    const p = get(next.panels, op.panel);
    if (!panels.has(p)) panels.set(p, obstacles(next, p));
    const bend = clearBend(next, p, get(p.edges, op.edge.id), panels.get(p));
    if (bend) op.edge.bend = bend;
  }
  return operations;
}

export function fitPanel(f, p, measured = null, margin = 24) {
  const box = extent([contentBox(f, p), measured].filter(Boolean));
  if (!box) throw Error('Add artwork before fitting the page.');
  const fixed = p.nodes.some((n) => n.locked || n.syncPosition) || p.backdrop === 'cell';
  const top = p.header ? 46 : 0;
  if (fixed && (box.x < -0.1 || box.y < top - 0.1))
    throw Error('Unlock the layout or move clipped artwork inside the top and left edges first.');
  const dx = fixed ? 0 : Math.ceil(margin - box.x);
  const dy = fixed ? 0 : Math.ceil(margin + top - box.y);
  const width = Math.max(180, Math.ceil(box.r + dx + margin));
  const height = Math.max(180, Math.ceil(box.b + dy + margin));
  if (width > 5000 || height > 5000) throw Error('The artwork exceeds the largest panel size.');
  const operations = [];
  if (dx || dy)
    for (const n of p.nodes) if (!n.dock)
      operations.push({ op: 'editNode', panel: p.id, id: n.id, changes: { x: n.x + dx, y: n.y + dy } });
  if (width !== p.width || height !== p.height)
    operations.push({ op: 'editPanel', panel: p.id, changes: { width, height } });
  return operations;
}
