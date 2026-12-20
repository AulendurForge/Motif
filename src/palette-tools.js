import { esc } from './render.js';
import { isColor, readPalette, PaletteLibrary } from './palettes.js';

const swatches = (colors) => colors.map((c) =>
  `<button type="button" style="background:${c}" title="${c}" aria-label="Choose ${c}" data-hex="${c}"></button>`).join('');

export function paletteDialog({ modal, select, recent, targets, download, apply, sync }) {
  const library = new PaletteLibrary();
  let saved = [], colors = [], warning = '';
  try { saved = library.list(); } catch (e) { warning = e.message; }
  modal('Lab palettes',
    `<div id="palettes" class="stack">
      <div class="pair">
        ${select('target', 'Apply color to', targets.map(({ key, label }) => [key, label]), targets[0].key)}
        <label>Color
          <span class="row"><input type="color" id="palettePicker" aria-label="Choose color">
          <input name="hex" aria-label="Hex color" maxlength="7" spellcheck="false" autocomplete="off"></span>
        </label>
      </div>
      ${sync ? '<small>Changes affect copies with synchronized styles.</small>' : ''}
      <div class="availableColors">
        <div id="targetColor"></div>
        ${recent.length ? `<div><small>Recent</small><div class="chips" id="recentColors">${swatches(recent)}</div></div>` : ''}
      </div>
      <hr>
      <div class="row between"><strong>Palette</strong>
        <button id="importPalette" type="button">Import…</button>
        <input type="file" id="paletteFile" accept=".json,application/json" hidden>
        <button id="downloadPalette" type="button">Download</button></div>
      <div class="pair">
        <label>In this browser<select id="savedPalettes"></select></label>
        <label>Palette name<input name="paletteName" maxlength="48" placeholder="e.g. Conditions" autocomplete="off"></label>
      </div>
      <div id="paletteChips" class="chips"></div>
      <div class="row equal">
        <button type="button" class="outline" id="addColor">Add color</button>
        <button type="button" class="outline" id="removeColor">Remove color</button>
      </div>
      <div class="row between">
        <button type="button" class="outline" id="savePalette">Save in browser</button>
        <button type="button" id="removePalette">Delete saved palette</button>
      </div>
      <small id="paletteNote" role="status">${esc(warning)}</small>
      <small>Recent colors stay in this tab. Saving in the browser keeps the palette on this device. Downloads contain only the name, colors and file version.</small>
    </div>`, 'Apply color', async ({ hex, target }) => {
      if (!isColor(hex)) throw Error('Use six hexadecimal digits, for example #26a98f.');
      await apply(target, hex.toLowerCase());
    });
  const get = (id) => document.getElementById(id);
  const root = get('palettes'), form = root.closest('form');
  const { hex, paletteName, target } = form.elements;
  const picker = get('palettePicker'), choices = get('savedPalettes');
  get('cancel').textContent = 'Close';
  const note = get('paletteNote'), error = form.querySelector('.error');
  const button = form.querySelector('.primary');
  const current = () => hex.value.toLowerCase();
  const draft = () => readPalette({ version: 1, name: paletteName.value, colors });
  function refresh() {
    const valid = isColor(current());
    const exists = colors.includes(current());
    for (const chip of root.querySelectorAll('[data-hex]'))
      chip.setAttribute('aria-pressed', String(chip.dataset.hex === current()));
    get('addColor').disabled = !valid || exists || colors.length >= 24;
    get('removeColor').disabled = !exists;
    get('savePalette').disabled = !paletteName.value.trim() || !colors.length || !!warning;
    get('savePalette').textContent = saved.some((p) => p.name === paletteName.value.trim())
      ? 'Replace saved palette' : 'Save in browser';
    get('downloadPalette').disabled = !paletteName.value.trim() || !colors.length;
    get('removePalette').disabled = !choices.value;
    button.disabled = !valid;
    hex.setAttribute('aria-invalid', String(!valid));
    if (valid) picker.value = current();
  }
  function setColor(value) {
    hex.value = isColor(value) ? value : '#ffffff';
    refresh();
  }
  function draw() {
    get('paletteChips').innerHTML = swatches(colors) ||
      '<small>Choose a color above, then add it to this palette.</small>';
    refresh();
  }
  function listPalettes(savedName) {
    choices.innerHTML = '<option value="">New palette</option>' +
      saved.map((p) => `<option>${esc(p.name)}</option>`).join('');
    choices.value = savedName;
  }
  function load(palette, savedName = '') {
    colors = [...(palette?.colors || [])];
    paletteName.value = palette?.name || '';
    listPalettes(savedName);
    if (colors.length) setColor(colors[0]);
    draw();
  }
  const action = (fn) => async () => {
    error.textContent = '';
    note.textContent = warning;
    try { await fn(); } catch (e) { error.textContent = e.message; }
  };
  target.onchange = () => {
    const active = targets.find((t) => t.key === target.value);
    get('targetColor').innerHTML = `<small>${active.multiple ? 'First item' : 'Current'}</small>` +
      (isColor(active.value) ? `<div class="chips">${swatches([active.value.toLowerCase()])}</div>` : '<small>None</small>');
    refresh();
  };
  hex.oninput = paletteName.oninput = refresh;
  picker.oninput = () => setColor(picker.value);
  root.onclick = (event) => {
    if (event.target.dataset.hex) setColor(event.target.dataset.hex);
  };
  choices.onchange = action(() => load(saved.find((p) => p.name === choices.value), choices.value));
  get('addColor').onclick = action(() => { colors.push(current()); draw(); });
  get('removeColor').onclick = action(() => { colors = colors.filter((c) => c !== current()); draw(); });
  get('savePalette').onclick = action(() => {
    const next = library.save(draft());
    saved = library.list();
    listPalettes(next.name);
    refresh();
    note.textContent = 'Saved “' + next.name + '” in this browser.';
  });
  paletteName.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      paletteName.blur();
    }
  };
  get('removePalette').onclick = action(() => {
    if (!window.confirm('Delete “' + choices.value + '” from this browser?')) return;
    library.remove(choices.value);
    saved = library.list();
    load();
    note.textContent = 'Saved palette deleted. Your figure is unchanged.';
  });
  get('downloadPalette').onclick = action(() => {
    const data = draft();
    download('.motif-palette.json', 'application/json', JSON.stringify(data, null, 2), data.name);
  });
  const file = get('paletteFile');
  get('importPalette').onclick = () => file.click();
  file.onchange = action(async () => {
    const source = file.files[0];
    file.value = '';
    if (!source) return;
    if (source.size > 8192) throw Error('Choose a palette file up to 8 KB.');
    let data;
    try { data = JSON.parse(await source.text()); }
    catch { throw Error('Choose a Motif palette JSON file.'); }
    if (!root.isConnected) return;
    load(readPalette(data));
    note.textContent = 'Imported for this dialog. ' + (warning || 'Choose Save in browser to keep it.');
  });
  setColor(targets[0].value);
  load(saved[0], saved[0]?.name);
  target.onchange();
}
