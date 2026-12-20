// Panel IDs remain stable as authors reorder the figure. Display letters
// always follow the visible order, including in a single-panel export.
export function panelLetter(f, index) {
  switch (f.arrangement?.letters) {
    case 'none': return '';
    case 'lower': return String.fromCharCode(97 + index);
    case 'number': return String(index + 1);
    default: return String.fromCharCode(65 + index);
  }
}

export function layout(f, focus = null) {
  const panels = focus ? f.panels.filter((p) => p.id === focus) : f.panels;
  const gap = f.arrangement?.gap ?? 24, pad = panels.length > 1 ? 26 : 0;
  const columns = Math.min(panels.length, f.arrangement?.columns ?? 2);
  const rows = [];
  for (const p of panels) {
    const last = rows.at(-1);
    if (p.span || !last || last.length === columns || last[0].span) rows.push([p]);
    else last.push(p);
  }
  const widths = [];
  for (const row of rows) if (!row[0].span)
    row.forEach((p, i) => { widths[i] = Math.max(widths[i] || 0, p.width); });
  const grid = widths.reduce((sum, w) => sum + w, 0) + Math.max(0, widths.length - 1) * gap;
  const inner = Math.max(grid, ...panels.map((p) => p.width));
  const boxes = [];
  let y = pad;
  for (const row of rows) {
    let x = pad + (row[0].span ? 0 : Math.floor((inner - grid) / 2));
    let height = 0;
    for (const [i, p] of row.entries()) {
      const k = p.span ? inner / p.width : 1;
      boxes.push({ p, index: f.panels.indexOf(p), x, y, k });
      height = Math.max(height, Math.ceil(p.height * k));
      x += (widths[i] || p.width) + gap;
    }
    y += height + gap;
  }
  return { w: inner + pad * 2, h: y - gap + pad, boxes };
}

export function reordered(panels, from, to) {
  const order = panels.map((p) => p.id);
  const start = order.indexOf(from), end = order.indexOf(to);
  if (start < 0 || end < 0 || start === end) return [];
  order.splice(start, 1);
  order.splice(end, 0, from);
  return [{ op: 'orderPanels', order }];
}

export const styleKeys = ['fill', 'stroke', 'textColor', 'recolor', 'opacity', 'lineWidth',
  'font', 'fontSize', 'bold', 'italic', 'align', 'placement'];
const modes = { syncPosition: ['x', 'y'], syncStyle: styleKeys };

export function linkedCopies(figure, n) {
  return figure.panels.flatMap((p, index) => p.nodes.filter((o) => o.entity === n.entity)
    .map((node) => ({ p, node, index })));
}

export function syncOperations(figure, source, chosen) {
  return linkedCopies(figure, source).flatMap(({ p, node }) => {
    const changes = {};
    for (const [mode, keys] of Object.entries(modes)) {
      const active = chosen[mode].length > 1 && chosen[mode].includes(node);
      if (active !== !!node[mode]) changes[mode] = active;
      if (active) {
        if (mode === 'syncPosition' && node.dock)
          throw Error('Detach docked objects before linking their positions.');
        if (mode === 'syncPosition' && (source.x > p.width || source.y > p.height))
          throw Error('This position is outside ' + p.title + '. Adjust the page or source position.');
        for (const key of keys) if (source[key] !== node[key]) {
          changes[key] = source[key];
          changes[mode] = true;
        }
      }
    }
    return Object.keys(changes).length ? [{ op: 'editNode', panel: p.id, id: node.id, changes }] : [];
  });
}

// Mirror only explicit position/style fields. A name override, state mark,
// lock, group and every connector are always local to their condition.
export function mirrorEdit(f, n, changes) {
  if (changes.entity && changes.entity !== n.entity) {
    delete n.syncPosition;
    delete n.syncStyle;
    return;
  }
  for (const [mode, keys] of Object.entries(modes)) {
    if (!n[mode] || mode in changes) continue;
    const touched = keys.filter((key) => key in changes);
    if (!touched.length) continue;
    for (const { node, p } of linkedCopies(f, n)) {
      if (node === n || !node[mode]) continue;
      if (mode === 'syncPosition') {
        if (node.locked || node.dock)
          throw Error('Position linked to a locked or docked copy in ' + p.title + '. Unlink positions first.');
        if ((changes.x ?? node.x) > p.width || (changes.y ?? node.y) > p.height)
          throw Error('The linked copy would be outside ' + p.title + '. Unlink positions first.');
      }
      for (const key of touched) node[key] = changes[key];
    }
  }
}

export function validateLinks(f) {
  for (const [mode, keys] of Object.entries(modes)) {
    const groups = new Map();
    for (const p of f.panels) {
      const seen = new Set();
      for (const n of p.nodes) {
        if (!n[mode]) {
          delete n[mode];
          continue;
        }
        if (mode === 'syncPosition') {
          if (n.dock) throw Error('Unlink positions before docking an object.');
          if (seen.has(n.entity)) throw Error('Link only one position per molecule in each panel.');
          seen.add(n.entity);
        }
        if (!groups.has(n.entity)) groups.set(n.entity, []);
        groups.get(n.entity).push(n);
      }
    }
    for (const nodes of groups.values()) {
      if (nodes.length === 1) delete nodes[0][mode];
      else for (const n of nodes.slice(1))
        if (keys.some((key) => n[key] !== nodes[0][key]))
          throw Error('Linked copies disagree. Choose one copy to synchronize from.');
    }
  }
}
