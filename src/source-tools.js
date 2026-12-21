import { esc, render } from './render.js';
import { handoffFiles, referenceRows, referenceCSV } from './handoff.js';
import { citation } from './citations.js';
import { sharedProject, sharingSummary } from './sharing.js';
import { zip } from './archive.js';
import { maxPrintWidth } from './publication.js';

const el = (id) => document.getElementById(id);
const button = (id, name) => `<button class="outline" type="button" id="${id}">${name}</button>`;

export function sourceEditor({ modal, checkbox, edge, label, save }) {
  modal('Interaction sources',
    `<strong>${esc(label)}</strong>
      ${checkbox('proposed', 'Proposed interaction', edge.proposed)}
      <small>Describe what each source supports. Check the paper before sharing. Motif checks the identifier format locally.</small>
      <div id="sourceEntries" class="stack"></div>
      ${button('addReference', '+ Add another source')}
      <small>Save copy keeps these sources. Choose which to share in Export → References &amp; package. Keep working notes in the separate note field.</small>`,
    'Apply sources', async ({ proposed }) => {
      const sources = [...el('sourceEntries').children].map((row) => ({
        ref: row.querySelector('input').value.trim(),
        description: row.querySelector('textarea').value.replace(/\s+/g, ' ').trim(),
      })).filter((s) => s.ref || s.description);
      if (sources.some((s) => !citation(s.ref))) throw Error('Each source needs a DOI, PMID or web URL.');
      await save({ proposed: Boolean(proposed), sources });
    });
  const add = (entry = {}) => {
    const row = document.createElement('div');
    row.className = 'sourceCard stack';
    row.innerHTML = `<label>DOI, PMID or URL<input maxlength="600" spellcheck="false" placeholder="Paste an identifier or public link" value="${esc(entry.ref || '')}"></label>
      <label>Description to share<textarea rows="2" maxlength="600" placeholder="What does this reference support?">${esc(entry.description || '')}</textarea></label>
      <div class="row between"><small></small><button type="button" class="quiet">Remove</button></div>`;
    const input = row.querySelector('input'), status = row.querySelector('small');
    input.oninput = () => {
      const parsed = citation(input.value);
      status.textContent = parsed ? parsed.kind + ' · format recognized' :
        input.value.trim() ? 'Check this identifier' : '';
      status.classList.toggle('caution', !parsed);
    };
    input.oninput();
    row.querySelector('button').onclick = () => {
      row.remove();
      el('addReference').disabled = false;
    };
    el('sourceEntries').append(row);
    el('addReference').disabled = el('sourceEntries').childElementCount >= 20;
    return input;
  };
  for (const source of edge.sources || []) add(source);
  if (!edge.sources?.length) add().focus();
  el('addReference').onclick = () => add().focus();
}

export function exportHandoff({ f, modal, fields, number, select, checkbox, readImage, download, width, version }) {
  const rows = referenceRows(f), { images } = sharingSummary(f);
  const choices = [['package', 'Figure package · ZIP'], ['csv', 'Selected references · CSV']];
  modal('References & package',
    `<div id="handoff" class="stack">
      ${select('output', 'Download', choices, 'package')}
      <div class="stack" id="packageDetails">
        <div class="sharePreview"><img id="handoffPreview" alt="Artwork in this package"></div>
        <div class="pair">${fields('title', 'Title to share', f.title, 64)}${number('mm', 'Figure width (mm)', width || 180, 10, maxPrintWidth)}</div>
        ${images.length ? checkbox('includeImages', 'Include imported images and vector plots (' + images.length + ')', false) +
         '<small id="packageImages"></small>' : ''}
        <small>Includes the clean editable project, an SVG of all panels and artwork credits. Private notes are always excluded.</small>
      </div>
      ${rows.length ? `<div class="row between"><strong id="sourceCount"></strong>
        <div class="row">${button('chooseAll', 'Select all')}${button('chooseNone', 'Clear')}</div></div>
        <div id="reviewSources">${rows.map((r) => `<label class="sourceReview">
            <input type="checkbox" data-reference="${r.key}">
            <span><b>${esc(r.panel)} · ${r.interaction} &nbsp; ${esc(r.from)} → ${esc(r.to)}</b>
              <small>${esc(r.relation)} · ${r.proposed ? 'Proposed' : 'Not marked proposed'}</small>
              <small>${esc(r.kind + ' · ' + r.value)}</small>${esc(r.description)}</span>
          </label>`).join('')}</div>
        <small>Check the identifiers, links and descriptions. Only selected entries appear in the reference table and packaged project.</small>` :
        '<small>No interaction sources yet. Select an arrow, then choose Sources in Format to add one.</small>'}
    </div>`, 'Download package', (data) => {
      const references = picked();
      if (data.output === 'csv') {
        if (!references.size) throw Error('Choose at least one source.');
        return download('.csv', 'text/csv;charset=utf-8',
          referenceCSV(rows.filter((r) => references.has(r.key))), 'References');
      }
      const files = handoffFiles(f, { title: data.title.trim(), references,
        includeImages: Boolean(data.includeImages), mm: Number(data.mm) }, readImage, version);
      download('-package.zip', 'application/zip', zip(files), data.title);
    });
  const form = document.querySelector('#modal form');
  const submit = form.querySelector('.primary'), inputs = form.elements;
  inputs.mm.step = '0.1';
  const boxes = [...form.querySelectorAll('[data-reference]')];
  const picked = () => new Set(boxes.filter((b) => b.checked).map((b) => b.dataset.reference));
  const update = () => {
    const table = inputs.output.value === 'csv', n = picked().size;
    el('packageDetails').hidden = table;
    inputs.title.disabled = inputs.mm.disabled = table;
    if (el('sourceCount')) el('sourceCount').textContent = n + ' of ' + rows.length + ' sources';
    submit.textContent = table ? 'Download references' : 'Download package';
    submit.disabled = table ? n === 0 : !inputs.title.value.trim();
  };
  const preview = () => {
    const include = Boolean(inputs.includeImages?.checked);
    const content = include || !images.length ? f : sharedProject(f);
    el('handoffPreview').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(render(content));
    if (el('packageImages')) {
      el('packageImages').textContent = include
        ? 'Includes complete raster files with metadata and cropped pixels, plus vector plot data.'
        : 'Imported content becomes labeled placeholders in the project and SVG.';
      el('packageImages').classList.toggle('caution', include);
    }
  };
  if (inputs.includeImages) inputs.includeImages.onchange = preview;
  if (boxes.length) {
    for (const [id, value] of [['chooseAll', true], ['chooseNone', false]])
      el(id).onclick = () => { for (const box of boxes) box.checked = value; update(); };
  }
  form.oninput = update;
  preview();
  update();
}
