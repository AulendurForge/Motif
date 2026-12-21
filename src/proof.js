import { esc, render } from './render.js';
import { maxPrintWidth, publicationSize, resolutions } from './publication.js';
import { panelLetter } from './panels.js';
import { audit, imageDimensions, issueNames, limits, measureArtwork } from './preflight.js';
import { printTargets, targetSettings } from './print-targets.js';
import { tiffSize } from './tiff.js';

const el = (id) => document.getElementById(id);
const defaults = { mm: 180, format: 'svg', dpi: 300, ...limits };

// Machado, Oliveira & Fernandes (2009), severity 1.0, linear RGB.
// See docs/architecture.md. These filters live only in the preview shadow tree.
const vision = {
  gray: '0.2126 0.7152 0.0722 0 0 '.repeat(3),
  red: '0.152286 1.052583 -0.204868 0 0 0.114503 0.786281 0.099216 0 0 -0.003882 -0.048116 1.051998 0 0',
  green: '0.367322 0.860646 -0.227968 0 0 0.280085 0.672501 0.047413 0 0 -0.011820 0.042940 0.968881 0 0',
  blue: '1.255528 -0.076749 -0.178779 0 0 -0.078411 0.930809 0.147602 0 0 0.004733 0.691367 0.303900 0 0',
};

export function proofDialog({ modal, number, select, getFigure, active, settings, choose, edit, exportFile, styles, initialScope }) {
  const saved = { ...defaults, ...settings };
  const content = getFigure().panels;
  const index = content.findIndex((p) => p.id === active);
  const scope = content.length > 1 ?
    [['all', 'All panels'], ['panel', 'Panel ' + (panelLetter(getFigure(), index) || (index + 1)) + ' only']] :
    [['all', 'Figure']];
  let source, current, svg, measurement, spec, filter = '', overlay;
  modal(
    'Publication export',
    `<div id="proof">
      <div class="proofColumn">
        <div class="proofTools">
          <strong>Preview</strong>
          <select id="proofVision" aria-label="Preview colors">
            <option value="">Original colors</option>
            <option value="gray">Grayscale</option>
            <option value="red">Protanopia</option>
            <option value="green">Deuteranopia</option>
            <option value="blue">Tritanopia</option>
          </select>
          <select id="proofZoom" aria-label="Preview zoom">
            <option value="">Fit</option><option value="1">Print size</option><option value="2">200%</option>
          </select>
        </div>
        <div id="proofStage"><div id="proofGraphic"></div></div>
        <div id="proofLabel"></div>
        <div class="proofTools">
          <strong id="proofTotal" role="status">Checks</strong>
          <select id="proofFilter" aria-label="Show checks"></select>
        </div>
        <div id="proofIssues"></div>
        <small>Choose a warning to edit that item. Contrast and overlap checks are estimates. Review the exported artwork at full size.</small>
      </div>
      <div class="stack proofOptions">
        <div>
          ${select('journal', 'Figure size preset', [['', 'Custom'], ...Array.from(printTargets, ([key, j]) => [key, j.preset])], saved.journal)}
          <small id="proofGuide" hidden></small>
        </div>
        <div class="pair">
          ${select('scope', 'Content', scope, initialScope)}
          ${select('format', 'File type', [['svg', 'Editable SVG'], ['png', 'PNG image'], ['tiff', 'TIFF · RGB'], ['pdf', 'Print / PDF']], saved.format)}
          ${number('mm', 'Width (mm)', saved.mm, 10, maxPrintWidth)}
          ${select('dpi', 'Resolution (dpi)', resolutions.map(String), String(saved.dpi))}
        </div>
        <div class="proofWidths">
          ${[85, 89, 120, 180, 183].map((v) => `<button type="button" class="outline" data-mm="${v}">${v}</button>`).join('')}
          <small>mm</small>
        </div>
        <div id="paperSize" role="status"></div>
        <div class="section stack">
          <strong>Minimums for this figure</strong>
          <div class="pair">
            ${number('size', 'Text (pt)', saved.size, 1, 100)}
            ${number('line', 'Stroke (pt)', saved.line, 0, 20)}
            ${number('ppi', 'Originals (ppi)', saved.ppi, 0, 2400)}
            ${number('contrast', 'Contrast (ratio)', saved.contrast, 1, 21)}
          </div>
          <small>Warnings won’t prevent export. Color simulations only affect this preview.</small>
          ${styles ? '<button type="button" id="proofStyles" class="outline">Figure text styles…</button>' : ''}
        </div>
      </div>
    </div>`,
    'Export',
    (data) => exportFile(data, spec),
  );
  const form = document.querySelector('#modal form'), fields = form.elements;
  const graphic = el('proofGraphic'), shadow = graphic.attachShadow({ mode: 'open' });
  const summary = el('paperSize'), error = form.querySelector('.error'), action = form.querySelector('.primary');
  const list = el('proofIssues'), filters = el('proofFilter');
  fields.mm.step = fields.size.step = fields.contrast.step = '0.1';
  fields.line.step = '0.01';
  if (styles) el('proofStyles').onclick = () => styles(fields.scope.value === 'panel' ? active : null);

  function view() {
    const zoom = Number(el('proofZoom').value);
    graphic.style.width = zoom && spec ? spec.width * zoom + 'mm' : '100%';
    graphic.style.height = zoom && spec ? spec.height * zoom + 'mm' : '100%';
    const matrix = vision[el('proofVision').value];
    const drawing = shadow.querySelector('#proofContent');
    if (matrix) {
      shadow.querySelector('feColorMatrix').setAttribute('values', matrix + ' 0 0 0 1 0');
      drawing.setAttribute('filter', 'url(#proofVisionFilter)');
    } else drawing.removeAttribute('filter');
  }

  function load() {
    current = fields.scope.value;
    const focus = current === 'panel' ? active : null;
    const f = getFigure();
    const panels = f.panels.map((p, i) => (panelLetter(f, i) || (i + 1)) + ' · ' + p.title);
    const caption = el('proofLabel');
    caption.title = caption.textContent = f.title + '   /   ' + (focus ? panels[index] : panels.join('   /   '));
    source = render(f, null, { focus });
    shadow.innerHTML = source;
    svg = shadow.querySelector('svg');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    const measured = measureArtwork(svg, f, focus);
    measurement = measured;
    if (svg.querySelector('image')) {
      measured.pending = true;
      imageDimensions(svg, f, focus).then((images) => {
        if (!graphic.isConnected || measurement !== measured) return;
        measured.images = images;
        measured.pending = false;
        update();
      });
    }
    const group = document.createElementNS(svg.namespaceURI, 'g');
    group.id = 'proofContent';
    group.append(...Array.from(svg.childNodes));
    svg.append(group);
    svg.insertAdjacentHTML('beforeend', `<defs><filter id="proofVisionFilter" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix"/></filter></defs>
      <rect id="proofHighlight" fill="#ffbd471f" stroke="#cb630b" stroke-width="2" vector-effect="non-scaling-stroke" visibility="hidden"/>`);
    overlay = shadow.querySelector('#proofHighlight');
    view();
  }

  function highlight(box) {
    if (box) {
      for (const [key, v] of Object.entries({ x: box.x - 5, y: box.y - 5,
        width: box.r - box.x + 10, height: box.b - box.y + 10 })) overlay.setAttribute(key, v);
    }
    overlay.setAttribute('visibility', box ? 'visible' : 'hidden');
  }

  function showIssues(issues) {
    const kinds = Object.keys(issueNames).filter((k) => issues.some((t) => t.kind === k));
    if (!kinds.includes(filter)) filter = '';
    filters.innerHTML = '<option value="">All checks</option>' +
      kinds.map((k) => `<option value="${k}">${issueNames[k]} (${issues.filter((t) => t.kind === k).length})</option>`).join('');
    filters.value = filter;
    filters.disabled = !issues.length;
    el('proofTotal').textContent = measurement.pending ? 'Checking images…'
      : issues.length + (issues.length === 1 ? ' warning' : ' warnings');
    const shown = filter ? issues.filter((t) => t.kind === filter) : issues;
    highlight();
    list.replaceChildren();
    if (!shown.length) {
      list.innerHTML = measurement.pending ? '' : '<div class="proofClear">No issues found for these settings.</div>';
      return;
    }
    for (const t of shown) {
      const row = document.createElement('div');
      row.className = 'proofIssue';
      row.dataset.issue = t.kind;
      const title = [t.letter, t.role, t.name !== t.role && t.name].filter(Boolean).join(' · ');
      row.innerHTML = `<button type="button" class="proofTarget" title="${esc(title)}">
        <strong>${esc(title)}</strong><small>${esc(t.detail)}</small></button>
        ${t.fix ? '<button type="button" class="outline proofFix">Move inside</button>' : ''}`;
      const target = row.firstChild;
      target.onclick = () => t.field ? fields[t.field].focus() : choose(t);
      row.onpointerenter = row.onfocusin = () => highlight(t.box);
      row.onpointerleave = row.onfocusout = () => highlight();
      if (t.fix) row.lastElementChild.onclick = async () => {
        try {
          row.lastElementChild.disabled = true;
          await edit([t.fix]);
          if (!graphic.isConnected) return;
          load();
          update();
          el('proofTotal').textContent += ' · Moved label. Undo in editor.';
        } catch (e) {
          error.textContent = e.message;
          row.lastElementChild.disabled = false;
        }
      };
      list.append(row);
    }
  }

  function update() {
    const raster = ['png', 'tiff'].includes(fields.format.value);
    fields.dpi.disabled = !raster;
    const format = fields.format.value, mm = fields.mm.valueAsNumber, dpi = Number(fields.dpi.value);
    const key = fields.journal.value, journal = printTargets.get(key);
    const guide = el('proofGuide');
    guide.hidden = !journal;
    if (journal) {
      guide.innerHTML = `${esc(journal.guide)} <a href="${journal.url}" target="_blank" rel="noreferrer">Guidelines ↗</a>`;
    }
    action.textContent = format === 'pdf' ? 'Print / PDF' : 'Export';
    action.disabled = true;
    error.textContent = '';
    summary.textContent = '';
    try {
      if (current !== fields.scope.value) load();
      if (!form.checkValidity()) throw Error('Enter a valid width and minimums to update the checks.');
      const min = Object.fromEntries(Object.keys(limits).map((k) => [k, fields[k].valueAsNumber]));
      spec = publicationSize(source, mm, dpi);
      Object.assign(settings, min, { format, mm, dpi, journal: key });
      const { issues, smallest } = audit(measurement, mm, min, journal);
      if (journal?.ratio && Math.abs(mm / journal.ratio - spec.height) > 0.1)
        issues.unshift({ kind: 'ratio', role: 'Page proportions', field: 'journal',
          detail: 'Adjust the canvas to ' + (key === 'slide' ? '16∶9' : '4∶3') + ' or choose a custom size' });
      if (journal?.height && spec.height > journal.height)
        issues.unshift({ kind: 'height', role: 'Figure height', field: 'mm',
          detail: spec.height.toFixed(1) + ' mm exceeds ' + journal.height + ' mm' });
      if (journal?.fileLimit && format === 'tiff' && tiffSize(spec.px, spec.py) >= journal.fileLimit)
        issues.unshift({ kind: 'file', role: 'TIFF over 10 MB', field: 'dpi',
          detail: 'Reduce resolution or height before submission' });
      const n = measurement.texts.length;
      const densities = measurement.images?.map((row) => row.density * 25.4 * measurement.width / mm);
      summary.innerHTML = `<strong>${mm} × ${spec.height.toFixed(1)} mm</strong>
        ${densities?.length ? `<p>Lowest image detail · ${Math.min(...densities).toFixed(1)} effective ppi</p>` : ''}
        ${raster ? `<p>${spec.px} × ${spec.py} pixels at ${dpi} dpi</p>` : ''}
        ${format === 'tiff' ? '<p>Uncompressed RGB · white background</p>' : ''}
        ${smallest ? `<p>${n} text element${n === 1 ? '' : 's'} · smallest ${smallest.toFixed(2)} pt</p>` : ''}
        ${format === 'pdf' ? '<p>Choose Save as PDF. Check paper size, margins and scaling in the print dialog.</p>' : ''}`;
      showIssues(issues);
      if (styles) el('proofStyles').textContent = issues.some((t) => t.kind === 'size')
        ? 'Enlarge small text…' : 'Figure text styles…';
      for (const b of form.querySelectorAll('[data-mm]')) b.setAttribute('aria-pressed', Number(b.dataset.mm) === mm);
      view();
      if (raster && !spec.rasterOK)
        throw Error('The ' + format.toUpperCase() + ' exceeds the canvas limit. Reduce its width or resolution, or choose SVG.');
      if (format === 'pdf' && (spec.height > 1500 || spec.height < 10))
        throw Error('The print page is outside the supported size. Choose one panel or adjust the width.');
      action.disabled = false;
    } catch (e) {
      error.textContent = e.message;
    }
  }

  form.oninput = (event) => {
    const name = event.target.name;
    if (!name) return;
    const key = fields.journal.value;
    if (name === 'journal' && printTargets.has(key)) {
      const { mm, size, format, dpi } = targetSettings(key);
      for (const [field, value] of Object.entries({ mm, size, format, dpi })) fields[field].value = value;
    } else if (['mm', 'size', 'format', 'dpi'].includes(name) &&
      !(key === 'plos' && name === 'dpi' && ['300', '600'].includes(fields.dpi.value)) &&
      !(key === 'poster' && name === 'format' && ['svg', 'pdf'].includes(fields.format.value))) {
      fields.journal.value = '';
    }
    update();
  };
  filters.onchange = () => {
    filter = filters.value;
    update();
    list.scrollTop = 0;
  };
  el('proofZoom').onchange = el('proofVision').onchange = view;
  for (const b of form.querySelectorAll('[data-mm]'))
    b.onclick = () => {
      if (fields.mm.value !== b.dataset.mm) fields.journal.value = '';
      fields.mm.value = b.dataset.mm;
      update();
    };
  update();
}
