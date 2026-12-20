import { apply, fonts } from './model.js';
import { esc, layout, render } from './render.js';
import { toggleStyle, reflowStyles, styledLabel } from './lettering.js';

const el = (id) => document.getElementById(id);
const alphabet = 'αβγδεζηθικλμνξοπρστυφχψωΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ';
const button = (action, title, text) =>
  `<button type="button" class="outline" data-style="${action}" title="${title}" aria-label="${title}">${text}</button>`;

export function labelEditor({ modal, select, item, label, styles, copies, anchor, save }) {
  const local = !!item.labelOverride, node = !!item.entity;
  let runs = styles || [], previous = label;
  const scope = node && (copies > 1 || local)
    ? select('scope', 'Change', [
        ['shared', `All linked copies (${copies})`], ['local', 'Only this copy'],
      ], local ? 'local' : 'shared')
    : '';
  modal(
    node ? 'Edit label' : 'Edit connection label',
    `<div class="inlineLabel">
      ${node
        ? `<textarea aria-label="Label" rows="${Math.min(4, label.split('\n').length)}" name="label" maxlength="240" required>${esc(label)}</textarea>`
        : `<input aria-label="Arrow label" name="label" maxlength="240" value="${esc(label)}" placeholder="Automatic">`}
      <div class="formatTools">
        ${button('italic', 'Italic', '<em>I</em>')}
        ${button('super', 'Superscript', 'x²')}
        ${button('sub', 'Subscript', 'x₂')}
        ${button('clear', 'Clear formatting', 'Clear')}
        <select id="greek" aria-label="Insert a Greek letter">
          <option value="">αβ · Greek</option>
          ${Array.from(alphabet, (c) => `<option>${c}</option>`).join('')}
        </select>
      </div>
      <div id="labelSample" aria-label="Formatted label"></div>
      ${scope}
      <small id="labelTip">Enter to apply · Esc to cancel${node ? ' · Shift+Enter for a line break' : ''}</small>
    </div>`,
    'Apply',
    (data) => save(data.label.trim(), data.scope || 'shared', reflowStyles(data.label, data.label.trim(), runs)),
  );
  const dialog = el('dialog'), form = dialog.querySelector('form'), input = form.elements.label;
  const sample = el('labelSample');
  sample.style.fontFamily = input.style.fontFamily = item.font || 'Arial';
  sample.style.fontWeight = input.style.fontWeight = item.bold ? '700' : '400';
  sample.style.fontStyle = input.style.fontStyle = item.italic ? 'italic' : 'normal';
  const position = () => {
    if (!anchor) return;
    const bounds = input.getBoundingClientRect();
    const dialogBox = dialog.getBoundingClientRect();
    const centered = (start, length, limit) => Math.max(8, Math.min(start - length / 2, limit - length - 8));
    dialog.style.left = centered(anchor.x + anchor.width / 2, dialogBox.width, innerWidth) + 'px';
    const top = anchor.y + anchor.height / 2 - bounds.height / 2 - (bounds.y - dialogBox.y);
    dialog.style.top = Math.max(8, Math.min(top, innerHeight - dialogBox.height - 8)) + 'px';
  };
  const preview = () => {
    sample.innerHTML = styledLabel(input.value, runs, 0, true);
    if (!input.value) sample.textContent = node ? 'Enter a label' : 'Automatic label';
    for (const b of form.querySelectorAll('[data-style]')) b.disabled = input.selectionStart === input.selectionEnd;
    position();
  };
  input.oninput = () => {
    runs = reflowStyles(previous, input.value, runs);
    previous = input.value;
    if (node) input.rows = Math.min(4, input.value.split('\n').length);
    preview();
  };
  input.onselect = input.onkeyup = input.onpointerup = preview;
  input.onkeydown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'i') {
      event.preventDefault();
      form.querySelector('[data-style=italic]').click();
    }
  };
  for (const b of form.querySelectorAll('[data-style]')) {
    b.onmousedown = (event) => event.preventDefault();
    b.onclick = () => {
      const { selectionStart: start, selectionEnd: end } = input;
      runs = toggleStyle(input.value, runs, start, end, b.dataset.style);
      input.focus();
      input.setSelectionRange(start, end);
      preview();
    };
  }
  el('greek').onchange = (event) => {
    const sel = event.target;
    const { selectionStart: start, selectionEnd: end } = input;
    if (sel.value && input.value.length - (end - start) < 240) {
      input.setRangeText(sel.value, start, end, 'end');
      input.oninput();
    }
    sel.value = '';
    input.focus();
  };
  const observer = new ResizeObserver(position);
  observer.observe(dialog);
  dialog.addEventListener('close', () => {
    observer.disconnect();
    dialog.style.removeProperty('left');
    dialog.style.removeProperty('top');
  }, { once: true });
  input.focus();
  input.select();
  preview();
}

export function textStyles({ modal, select, checkbox, figure, focus, settings, edit, back }) {
  const mm = settings.mm || 180;
  const scale = mm * 72 / (25.4 * layout(figure, focus).w);
  const roles = [['labels', 'Object labels'], ['arrows', 'Arrow labels'], ['marks', 'State marks'],
    ['headings', 'Panel headings'], ['legend', 'Automatic legend']];
  const operation = (data) => {
    const op = { op: 'styleText' };
    if (data.font) op.font = data.font;
    if (data.method !== 'keep') {
      op.enlargeOnly = data.method === 'min';
      const units = Math.max(5, Math.ceil(Number(data.points) / scale - 1e-6));
      if (units > 200) throw Error('This size exceeds 200 drawing units. Increase the export width.');
      for (const [key] of roles) if (data[key]) op[key] = units;
    }
    return op;
  };
  modal(
    'Figure text styles',
    `<div class="sharePreview"><img id="stylePreview" alt="Preview with new text styles"></div>
    ${select('font', 'Typeface across the figure', [['', 'Keep current fonts'], ...fonts], '')}
    <div class="pair">
      ${select('method', 'Size adjustment', [['min', 'Enlarge smaller text'], ['exact', 'Set all selected sizes'], ['keep', 'Keep current sizes']], 'min')}
      <label>Target (pt)<input name="points" type="number" min="1" max="100" step="0.1" required value="${settings.size || 5}"></label>
    </div>
    <small id="unitHint"></small>
    <div class="pair" id="typeRoles">${roles.map(([k, v]) => checkbox(k, v, true)).join('')}</div>
    <small>Applies to all panels as one undoable edit. Check spacing afterwards. Fitted legends and raised or lowered characters may still be smaller.</small>`,
    'Apply to figure',
    (data) => edit([operation(data)]),
  );
  const dialog = el('dialog'), form = dialog.querySelector('form'), action = form.querySelector('.primary');
  const update = () => {
    const keep = form.elements.method.value === 'keep';
    form.elements.points.disabled = keep;
    for (const i of el('typeRoles').querySelectorAll('input')) i.disabled = keep;
    const pts = form.elements.points.valueAsNumber;
    el('unitHint').textContent = keep ? '' :
      `At ${mm} mm (${focus ? 'one panel' : 'whole figure'}), ${pts || '–'} pt requires ${Math.max(5, Math.ceil(pts / scale)) || '–'} drawing units.`;
    action.disabled = true;
    form.querySelector('.error').textContent = '';
    try {
      if (!form.checkValidity()) return;
      const op = operation(Object.fromEntries(new FormData(form)));
      const after = apply(figure, [op]);
      el('stylePreview').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(render(after, null, { focus }));
      action.disabled = JSON.stringify(figure) === JSON.stringify(after);
    } catch (e) {
      form.querySelector('.error').textContent = e.message;
    }
  };
  form.oninput = update;
  update();
  if (back) dialog.addEventListener('close', back, { once: true });
}
