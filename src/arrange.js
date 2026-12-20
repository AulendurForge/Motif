import { displayed } from './model.js';
import { theme } from './art.js';
import { bounds, glyphs, render } from './render.js';
import { contentBox, extent } from './placement.js';

// Frame a single-panel preview around the actual marks, including docked children.
export function contentPreview(f, p, ids, images) {
  const include = ids && new Set(ids);
  if (include) for (const n of p.nodes) if (include.has(n.dock)) include.add(n.id);
  const box = contentBox(f, p, include);
  const margin = Math.max(12, Math.max(box.w, box.h) * 0.06);
  const x = Math.max(0, Math.floor(box.x - margin)), y = Math.max(0, Math.floor(box.y - margin));
  const frame = { x, y, w: Math.ceil(Math.min(p.width, box.r + margin)) - x,
    h: Math.ceil(Math.min(p.height, box.b + margin)) - y };
  return render({ ...f, legend: false }, null, { focus: p.id, frame, images });
}

export function sampleStyle(f, item) {
  if (!item.entity) return { type: 'edge', values: {
    stroke: item.stroke || glyphs(item.relation)[2] || '#385167',
    fontSize: item.fontSize, lineWidth: item.lineWidth,
  } };
  const e = displayed(f.entities, item);
  const [fill, stroke, textColor] = theme(e, item);
  const { opacity, lineWidth, font, fontSize, bold, italic } = item;
  return { type: 'node', shape: e.shape, recolor: item.recolor,
    values: { fill, stroke, textColor, opacity, lineWidth, font, fontSize, bold, italic } };
}

export function pasteStyle(f, p, targets, sample) {
  if (!sample || !targets.length || targets.some((n) => Boolean(n.entity) !== (sample.type === 'node')))
    throw Error('Copy formatting from one object or connection and select targets of the same kind.');
  const operations = [];
  for (const t of targets) {
    const changes = { ...sample.values };
    if (t.entity && displayed(f.entities, t).shape === sample.shape) changes.recolor = sample.recolor;
    for (const key of Object.keys(changes)) if (changes[key] === t[key]) delete changes[key];
    if (Object.keys(changes).length)
      operations.push({ op: t.entity ? 'editNode' : 'editEdge', panel: p.id, id: t.id, changes });
  }
  return operations;
}

// A track and its attached objects travel together. A selected attachment
// whose track is outside the selection can serve as a fixed reference.
export function layoutItems(f, p, nodes) {
  return nodes.filter((n) => !n.dock || !nodes.some((t) => t.id === n.dock)).map((n) => {
    const group = [n, ...p.nodes.filter((other) => other.dock === n.id)];
    return { n, box: extent(group.map((o) => bounds(o, f.entities))),
      fixed: group.some((o) => o.locked) || Boolean(n.dock), label: displayed(f.entities, n).label };
  });
}
export function spacing(f, p, nodes, { reference, axis = 'x', gap, align = 'center' }) {
  const items = layoutItems(f, p, nodes);
  if (items.length < 2) throw Error('Select at least two independently positioned objects.');
  const across = axis === 'x' ? 'y' : 'x', end = axis === 'x' ? 'r' : 'b', far = axis === 'x' ? 'b' : 'r';
  items.sort((a, b) => a.box[axis] - b.box[axis]);
  const anchor = items.findIndex((t) => t.n.id === reference);
  if (anchor < 0) throw Error('Choose a reference object.');
  const position = items.map(() => ({ x: 0, y: 0 }));
  if (gap !== undefined) {
    if (!Number.isFinite(gap) || gap < 0 || gap > 5000) throw Error('Choose a gap from 0 to 5,000 units.');
    for (const direction of [-1, 1]) {
      for (let i = anchor + direction; items[i]; i += direction) {
        const prev = i - direction;
        position[i][axis] = position[prev][axis] + (direction === 1
          ? items[prev].box[end] + gap - items[i].box[axis]
          : items[prev].box[axis] - gap - items[i].box[end]);
      }
    }
  }
  if (align !== 'keep') {
    const edge = align === 'start' ? across : align === 'end' ? far : 'c' + across;
    for (const [i, t] of items.entries()) position[i][across] = items[anchor].box[edge] - t.box[edge];
  }
  const ops = [];
  for (const [i, { n, box, fixed }] of items.entries()) {
    const dx = Math.round(position[i].x), dy = Math.round(position[i].y);
    if (!dx && !dy) continue;
    if (fixed) throw Error('A locked object or attachment would move. Use it as the reference or change the selection.');
    if (box.x + dx < -0.1 || box.r + dx > p.width + 0.1 || box.y + dy < (p.header ? 46 : 0) - 0.1 ||
        box.b + dy > p.height + 0.1)
      throw Error('That arrangement would extend outside this panel. Choose another reference or gap.');
    ops.push({ op: 'editNode', panel: p.id, id: n.id,
      changes: { ...(dx ? { x: n.x + dx } : {}), ...(dy ? { y: n.y + dy } : {}) } });
  }
  return ops;
}

export function spacingDialog({ f, p, nodes, modal, select, checkbox, number, apply, save }) {
  const items = layoutItems(f, p, nodes);
  if (items.length < 2) throw Error('Select at least two independently positioned objects.');
  const choice = items.find((t) => t.fixed) || items[0];
  modal('Spacing and alignment',
    `<div class="pair">${select('axis', 'Direction', [['x', 'Horizontal'], ['y', 'Vertical']], 'x')}
    ${select('align', 'Align to reference', [['center', 'Centers'], ['start', 'Top edges'], ['end', 'Bottom edges'], ['keep', 'No change']], 'center')}</div>
    ${select('reference', 'Keep this object in place', items.map(({ n, label, fixed }) =>
      [n.id, label + ' · ' + n.x + ', ' + n.y + (fixed ? ' · Fixed' : '')]), choice.n.id)}
    <div class="pair">${checkbox('space', 'Set edge gap', true)}${number('gap', 'Gap in drawing units', 24, 0, 5000)}</div>
    <div class="sharePreview"><img id="spacingPreview" alt="Preview of spacing and alignment"></div>
    <small>Uses object edges in their current order. Coordinates round to whole units. Docked objects move with their membrane.</small>`,
    'Apply layout', () => save(plan()));
  const form = document.querySelector('#modal form'), fields = form.elements;
  const plan = () => spacing(f, p, nodes, {
    reference: fields.reference.value, axis: fields.axis.value, align: fields.align.value,
    gap: fields.space.checked ? fields.gap.valueAsNumber : undefined,
  });
  form.oninput = () => {
    const vertical = fields.axis.value === 'y';
    fields.align.options[1].textContent = vertical ? 'Left edges' : 'Top edges';
    fields.align.options[2].textContent = vertical ? 'Right edges' : 'Bottom edges';
    fields.gap.disabled = !fields.space.checked;
    const submit = form.querySelector('.primary'), note = form.querySelector('.error');
    const img = document.getElementById('spacingPreview');
    try {
      const ops = plan();
      const figure = ops.length ? apply(f, ops) : f;
      const preview = contentPreview(figure, figure.panels.find((item) => item.id === p.id), nodes.map((n) => n.id));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(preview);
      img.hidden = false;
      note.textContent = '';
      submit.disabled = !ops.length;
      submit.textContent = ops.length ? 'Apply layout' : 'Already aligned';
    } catch (error) {
      note.textContent = error.message;
      img.hidden = true;
      submit.disabled = true;
    }
  };
  form.oninput();
}
