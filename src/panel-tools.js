import { apply, displayed, get } from './model.js';
import { render, esc, typeNames, legendTypes, edgeIcon } from './render.js';
import { linkedCopies, panelLetter, syncOperations } from './panels.js';
import { comparePanels, starterKeys } from './comparison.js';

const el = (id) => document.getElementById(id);
const form = () => document.querySelector('#modal form');
const preview = (f, focus) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(render(f, null, { focus }));
const panelName = (f, p, i) => (panelLetter(f, i) || String(i + 1)) + ' · ' + p.title;

export function linkDialog({ f, source, edit, modal }) {
  const all = linkedCopies(f, source);
  const panel = all.find((row) => row.node === source);
  const modes = ['syncPosition', 'syncStyle'];
  const check = (node, id, key, label) => {
    if (node === source) return '<span>Source</span>';
    const blocked = key === 'syncPosition' && (source.dock || node.dock || panel.p.id === all[id].p.id);
    return `<input type="checkbox" aria-label="${esc(label)}" name="${key}${id}" ${node[key] && source[key] ? 'checked' : ''} ${blocked ? 'disabled' : ''}>`;
  };
  modal('Synchronize copies',
    `<small>Use ${esc(displayed(f.entities, source).label)} in ${esc(panelName(f, panel.p, panel.index))} as the source. Checked copies will match it now. Future edits to checked values work in both directions.</small>
    <div class="linkGrid">
      <strong>Linked copy</strong><strong>Position</strong><strong>Style</strong>
      ${all.map(({ node, p, index }, i) => {
        const title = panelName(f, p, index);
        return `<div>${esc(title)}<small>${esc(displayed(f.entities, node).label)}${node.locked ? ' · locked' : node.dock ? ' · docked' : ''}</small></div>
          ${check(node, i, modes[0], title + ' position')}${check(node, i, modes[1], title + ' style')}`;
      }).join('')}
    </div>
    <small>Position links X and Y for one free copy per panel. Style links colors, strokes, opacity, type and label placement. State marks, condition labels and arrows stay independent. These choices replace previous sync settings for this molecule.</small>`,
    'Apply links',
    async (data) => {
      const chosen = Object.fromEntries(modes.map((key) => [key,
        all.filter(({ node }, i) => node === source || data[key + i]).map(({ node }) => node)]));
      const ops = syncOperations(f, source, chosen);
      if (ops.length) await edit(ops);
    });
  const action = form().querySelector('.primary');
  action.disabled = true;
  form().onchange = () => { action.disabled = false; };
}

export function compareDialog({ f, active, modal, select, choose }) {
  const values = f.panels.map((p, i) => [p.id, panelName(f, p, i)]);
  const other = values.find(([id]) => id !== active)[0];
  const first = active === values[0][0];
  modal('Compare panels',
    `<div id="comparison" class="stack">
      <div class="pair">${select('left', 'Reference', values, first ? active : other)}
        ${select('right', 'Compare with', values, first ? other : active)}</div>
      <div class="pair"><img id="leftPreview" alt="Reference panel"><img id="rightPreview" alt="Comparison panel"></div>
      <strong id="differenceCount" role="status"></strong>
      <div id="differences"></div>
      <small>Matches use linked molecules. Select a difference to edit that panel. Position, appearance and private notes are excluded.</small>
    </div>`);
  const update = () => {
    const a = get(f.panels, form().elements.left.value), b = get(f.panels, form().elements.right.value);
    el('leftPreview').src = preview(f, a.id);
    el('rightPreview').src = preview(f, b.id);
    const rows = comparePanels(f, a, b);
    el('differenceCount').textContent = a === b ? 'Choose two different panels.' : rows.length
      ? rows.length + ' difference' + (rows.length === 1 ? '' : 's') : 'No differences in labels, states or connections.';
    el('differences').innerHTML = rows.map((row, i) =>
      `<button type="button" data-difference="${i}"><strong>${row.kind} · ${esc(row.label)}</strong>
        <span>${esc(row.before)}</span><span>→ ${esc(row.after)}</span></button>`).join('');
    for (const b of el('differences').querySelectorAll('button')) b.onclick = () => choose(rows[b.dataset.difference]);
  };
  form().onchange = update;
  update();
}

export function arrangementDialog({ f, modal, select, number, edit, overview }) {
  const { columns = 2, gap = 24, letters = 'upper' } = f.arrangement || {};
  const order = [...f.panels];
  const operations = (data) => {
    const ops = [];
    if (order.some((p, i) => p !== f.panels[i])) ops.push({ op: 'orderPanels', order: order.map((p) => p.id) });
    const arrangement = { columns: Number(data.columns), gap: Number(data.gap), letters: data.letters };
    if (arrangement.columns !== columns || arrangement.gap !== gap || arrangement.letters !== letters)
      ops.push({ op: 'arrangePanels', arrangement });
    for (const p of f.panels) {
      const changes = {};
      if (!!p.span !== !!data['span_' + p.id]) changes.span = !!data['span_' + p.id];
      if (p.header !== !!data['heading_' + p.id]) changes.header = !!data['heading_' + p.id];
      if (Object.keys(changes).length) ops.push({ op: 'editPanel', panel: p.id, changes });
    }
    return ops;
  };
  modal('Arrange panels',
    `<div class="sharePreview"><img id="arrangePreview" alt="Panel arrangement"></div>
    <div class="triple">
    ${select('columns', 'Layout', [['16', 'One row'], ['1', 'Stack'], ...Array.from({ length: 14 }, (_, i) => [String(i + 2), (i + 2) + ' columns'])], String(columns))}
    ${number('gap', 'Gutter', gap, 0, 500)}
    ${select('letters', 'Labels', [['upper', 'A, B, C'], ['lower', 'a, b, c'], ['number', '1, 2, 3'], ['none', 'Titles only']], letters)}
    </div>
    <div class="arrangeRow"><strong>Order</strong><strong>Heading</strong><strong>Full row</strong><strong>Move</strong></div>
    <div id="panelRows">${order.map((p, i) =>
      `<div class="arrangeRow" data-arrange="${p.id}">
      <span><b></b> ${esc(p.title)}</span>
      <input type="checkbox" name="heading_${p.id}" aria-label="Heading for ${esc(p.title)}" ${p.header ? 'checked' : ''}>
      <input type="checkbox" name="span_${p.id}" aria-label="Full row for ${esc(p.title)}" ${p.span ? 'checked' : ''}>
      <div><button type="button" data-dir="-1" aria-label="Move ${esc(p.title)} earlier">↑</button><button type="button" data-dir="1" aria-label="Move ${esc(p.title)} later">↓</button></div></div>`
    ).join('')}</div>
    <small>Full rows scale a panel proportionally to the width of the grid. Panel order controls lettering. You can also drag the tabs below the canvas.</small>`,
    'Apply layout',
    async (data) => {
      const ops = operations(data);
      if (ops.length) await edit(ops);
      overview();
    });
  const list = el('panelRows');
  const update = () => {
    const target = form();
    const ops = operations(Object.fromEntries(new FormData(target)));
    if (!target.checkValidity()) return;
    const result = ops.length ? apply(f, ops) : f;
    el('arrangePreview').src = preview(result);
    for (const [i, row] of Array.from(list.children).entries()) {
      row.querySelector('b').textContent = panelLetter(result, i);
      row.querySelector('[data-dir="-1"]').disabled = i === 0;
      row.querySelector('[data-dir="1"]').disabled = i === order.length - 1;
    }
  };
  list.onclick = (event) => {
    const button = event.target.closest('[data-dir]');
    if (!button) return;
    const row = button.closest('[data-arrange]'), i = order.findIndex((p) => p.id === row.dataset.arrange);
    const dest = i + Number(button.dataset.dir);
    order.splice(dest, 0, ...order.splice(i, 1));
    if (dest < i) row.previousElementSibling.before(row);
    else row.nextElementSibling.after(row);
    update();
    button.focus();
  };
  form().oninput = update;
  update();
}

export function legendDialog({ f, modal, checkbox, fields, edit, enable }) {
  const types = legendTypes(f.panels);
  const keys = starterKeys(f);
  const operations = (data) => {
    const labels = {};
    for (const r of types) {
      const label = data['legend_' + r].trim();
      if (label && label !== (typeNames[r] || r)) labels[r] = label;
    }
    return [
      ...(data.visible && data.removeKeys ? keys : []),
      { op: 'setLegend', visible: !!data.visible, labels },
    ];
  };
  modal('Figure legend',
    `<div class="sharePreview"><img id="legendPreview" alt="Figure with legend"></div>
    ${checkbox('visible', 'Show one legend for the exported panels', enable || f.legend)}
    ${keys.length ? checkbox('removeKeys', 'Replace the original MAPK keys (' + keys.length / 4 + ')', true) +
      '<small>Removes the starter’s four key objects per matching panel. Undo restores them.</small>' : ''}
    <div id="legendFields">${types.length ? types.map((r) =>
      `<div>${r in typeNames ? edgeIcon(r) : '<strong>' + (r === 'Proposed' ? '– – –' : 'P') + '</strong>'}
        ${fields('legend_' + r, typeNames[r] || r, f.legendLabels?.[r] || typeNames[r] || r, 60)}</div>`
    ).join('') : '<small>Add an interaction or phosphorylation mark to populate the key.</small>'}</div>`,
    'Apply legend',
    (data) => edit(operations(data)));
  const update = () => {
    const target = form();
    if (!target.checkValidity()) return;
    const next = apply(f, operations(Object.fromEntries(new FormData(target))));
    el('legendPreview').src = preview(next);
    target.querySelector('.primary').disabled = JSON.stringify(next) === JSON.stringify(f);
  };
  form().oninput = update;
  update();
}
