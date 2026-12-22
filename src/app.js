import { creditRecord } from './credits.js';
import { onlineTools } from '../hosted/editor.js';
import { exportHandoff, sourceEditor } from './source-tools.js';
import { sampleStyle, pasteStyle, spacingDialog } from './arrange.js';
import { editingTip, shortcutDialog, modifiers } from './guidance.js';
import { colorTargets, recentColors, recolorDetail } from './palettes.js';
import { paletteDialog } from './palette-tools.js';
import { artworkSVG, sharedProject, sharingSummary } from './sharing.js';
import { rasterBlob } from './raster-export.js';
import { proofDialog } from './proof.js';
import { measureText, labelOverlaps } from './preflight.js';
import { labelEditor, textStyles } from './text-tools.js';
import { reflowStyles } from './lettering.js';
import { changed, documentState, Recovery } from './recovery.js';
import { recoveryDialog, when } from './recovery-dialog.js';
import { panelLetter, linkedCopies, reordered } from './panels.js';
import { unlinkCopy, starterKeys } from './comparison.js';
import { arrangementDialog, compareDialog, linkDialog, legendDialog } from './panel-tools.js';
import { planSketch, sketchFigure, continuationOptions } from './sketch.js';
import {
  placementChoices, findSpace, fitPanel, contentBox, edgeBox, clearBend, routeNewEdges, extent,
} from './placement.js';
import { selectionProject, placement } from './fragments.js';
import { AssemblyShelf } from './shelf.js';
import { shelfDialog, saveAssemblyDialog } from './shelf-tools.js';
import { media, checkImage, verifyImages } from './media.js';
import { proportional } from './raster.js';
import { cropDialog, barDialog } from './image-tools.js';
import { importPlot } from './plot-import.js';
import { isPlot, readPlot, encodePlot, plotPreview } from './plot.js';
import { motifs, expandMotif, motifFigure } from './motifs.js';
import { cellBiology, collection } from './illustrations/catalog.js';
import {
  get,
  validate,
  apply,
  displayed,
  diff,
  explain,
  examples,
  nextId,
  fonts,
  colors,
  relations,
  ports,
  syncDocks,
} from './model.js';
import {
  render,
  esc,
  warnings,
  selectionBox,
  dimensions,
  layout,
  figureLegend,
  thumb,
  edgeIcon,
  glyphs,
  typeNames,
  sorted,
  bounds,
  geometry,
  rotate,
  portPoint,
} from './render.js';
import { initial, current, update } from './history.js';
import { blank, signaling, templates } from './templates.js';
import { webStart } from './web-start.js';
import { sampleLink } from './format-example.js';
import { printTargets, targetSettings } from './print-targets.js';
import { feedbackURL } from './feedback-link.js';
import {
  byId,
  assets,
  categoriesList,
  searchAssets,
  normalize,
  matchesLabel,
  offerProtein,
  backShape,
  canDock,
  acceptsMark,
  isTrack,
  dockPoint,
  membraneY,
} from './library.js';
import { palette, theme, embeddedColors, detailColors, colorMap } from './art.js';
import { icon } from './icons.js';
const main = document.querySelector('main'),
  canvas = document.getElementById('canvas');
const mac = /Mac|iPhone|iPad|iPod/i.test(navigator.userAgentData?.platform || navigator.platform || '');
const showShortcuts = () => shortcutDialog(modal, mac);
let focus = null,
  scale = 1,
  tool = 'select',
  snap = true,
  grid = false,
  relation = 'activates',
  space = false,
  clipboard = null,
  formatSample = null,
  priorView = null,
  showTips = true,
  lastClick,
  tab = 'assets',
  layerFilter = '',
  favorites = new Set();
const narrow = () => innerWidth <= 980,
  small = () => innerWidth <= 720;
function collapsePanels() {
  main.classList.toggle('noLib', small());
  main.classList.toggle('noRight', narrow());
}
collapsePanels();
for (const query of ['(max-width:980px)', '(max-width:720px)'])
  matchMedia(query).addEventListener('change', collapsePanels);
function showRight() {
  main.classList.remove('noRight');
  if (small()) main.classList.add('noLib');
}
function showLeft() {
  main.classList.remove('noLib');
  if (small()) main.classList.add('noRight');
}
const $ = (s) => document.querySelector(s),
  el = (id) => document.getElementById(id);
const live =
  document.documentElement.dataset.mode === 'workspace' &&
  location.protocol === 'http:' &&
  location.hostname === '127.0.0.1';
// Read the link only on startup. A hash change must never replace ongoing work.
const hosted = document.documentElement.dataset.mode === 'web';
const recovering = __MOTIF_ONLINE__ && hosted && location.search === '?recover=local';
const cloud = __MOTIF_ONLINE__ && hosted && !recovering ? onlineTools() : null;
const startingFigure = hosted && webStart(location.hash);
let local = initial(startingFigure || signaling()),
  state = current(local),
  selected = null,
  preview = null,
  mode = 'inspect',
  drag = null,
  connect = null,
  zoom = 1;
let focusQueue = Promise.resolve();
const recovery = live ? null : new Recovery();
const sessions = new WeakMap();
let session = documentState(state.figure);
let exportSettings = session.settings;
const sampleView = hosted && sampleLink(location.hash);
if (printTargets.has(sampleView?.key)) Object.assign(exportSettings, targetSettings(sampleView.key));
let busy = false,
  offline = false,
  timer,
  dirty = false,
  active = 'A';
const sheet = el('sheet'),
  side = el('sidebar'),
  dialog = el('dialog');
dialog.addEventListener('close', () => {
  if (!dialog.open) el('modal').replaceChildren();
});
function toast(msg) {
  el('toast').hidden = false;
  el('toast').textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => (el('toast').hidden = true), 4400);
}
function options(values, value) {
  return values
    .map((v) => {
      const [id, label] = Array.isArray(v) ? v : [v, v];
      return `<option value="${esc(id)}" ${id === value ? 'selected' : ''}>${esc(label)}</option>`;
    })
    .join('');
}
const fields = (name, title, value, max) =>
  `<label>${title}<input name="${name}" required maxlength="${max}" value="${esc(value)}"></label>`;
const select = (name, title, values, value) =>
  `<label>${title}<select name="${name}">${options(values, value)}</select></label>`;
const checkbox = (name, title, value) =>
  `<label><input type="checkbox" name="${name}" ${value ? 'checked' : ''}>${title}</label>`;
const number = (name, title, value, min, max) =>
  `<label>${title}<input name="${name}" type="number" min="${min}" max="${max}" value="${esc(value)}" required></label>`;
function modal(title, body, submit, fn) {
  closeMenu();
  el('toast').hidden = true;
  el('modal').innerHTML =
    `<h2>${esc(title)}</h2><form class="stack">${body}<div class="error" role="alert"></div><div class="row"><button type="button" id="cancel">${fn ? 'Cancel' : 'Close'}</button>${fn ? `<button class="primary">${esc(submit)}</button>` : ''}</div></form>`;
  el('cancel').onclick = () => dialog.close();
  $('#modal form').onsubmit = async (event) => {
    event.preventDefault();
    try {
      if (fn) await fn(Object.fromEntries(new FormData(event.target)));
      if (event.target.isConnected) dialog.close();
    } catch (e) {
      if (event.target.isConnected) $('#modal .error').textContent = explain(e);
      else toast(explain(e));
    }
  };
  dialog.showModal();
  const input = $('#modal input');
  if (input && input.type === 'text') {
    input.focus();
    input.select();
  }
}
async function rpc(request, rev) {
  const headers = { 'X-Motif': '1' };
  if (media.size) headers['X-Local-Images'] = [...media.keys()].slice(-120).join(',');
  if (rev) {
    headers['X-Revision'] = String(rev);
    headers['X-Suggestion'] = state.suggestion?.id ?? '-';
  }
  if (request) headers['Content-Type'] = 'application/json';
  const response = await fetch('/state', {
    headers,
    method: request ? 'POST' : 'GET',
    body: request ? JSON.stringify(request) : undefined,
  });
  if (response.status === 204) return;
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}
const panel = () => state.figure.panels.find((p) => p.id === active) ?? state.figure.panels[0];
function shareSelection() {
  if (!live) return;
  const request = { action: 'select', target: selected, baseRevision: state.revision };
  focusQueue = focusQueue
    .then(() => rpc(request))
    .catch(() => toast('Could not share the selection with MCP.'));
}
async function poll(first = false) {
  if (
    busy ||
    drag ||
    dialog.open ||
    preview ||
    dirty ||
    side.querySelector('input:focus,textarea:focus,select:focus')
  )
    return;
  try {
    const incoming = await rpc(null, first ? null : state.revision);
    if (offline) {
      offline = false;
      status();
    }
    if (
      !incoming ||
      busy ||
      drag ||
      dialog.open ||
      preview ||
      dirty ||
      side.querySelector('input:focus,textarea:focus,select:focus') ||
      (!first && incoming.revision < state.revision)
    )
      return;
    if (!first && incoming.revision !== state.revision)
      toast(incoming.source + ' · ' + incoming.summary);
    refresh(incoming);
  } catch {
    if (!offline) toast('Local workspace unavailable. Reconnect before editing.');
    offline = true;
    status();
  }
}
async function commit(request, source = 'new', restored) {
  if (busy) throw Error('Another change is saving. Try again.');
  busy = true;
  try {
    let next;
    if (live) {
      next = await rpc(request);
      offline = false;
    } else {
      const candidate = update(local, request, 'Editor');
      const results = verifyImages(candidate.figure, (key) => request.images?.[key] || media.get(key));
      for (const [key, value] of Object.entries(results)) {
        if (media.has(key) && media.get(key) !== value) throw Error('Image ID conflict');
        media.set(key, value);
      }
      local = candidate;
      next = current(local);
    }
    preview = null;
    connect = null;
    if (tool === 'connect') tool = 'select';
    if (request.action === 'load') {
      priorView = null;
      session = documentState(next.figure, source, restored);
      layerFilter = '';
      selected = null;
      mode = 'inspect';
      focus = null;
      zoom = 1;
      active = next.figure.panels[0].id;
    }
    if (request.action === 'load') clipboard = null;
    refresh(next);
    if (request.action === 'apply') cloud?.count('edit');
    if (!live && source !== 'restore') captureDraft();
    shareSelection();
    if (next.summary.endsWith('merged')) toast('Merged with a newer edit.');
  } finally {
    busy = false;
  }
}
const edit = (ops, baseRevision = state.revision) =>
  commit({ action: 'apply', baseRevision, operations: ops });
const run = (fn) => async (event) => {
  try {
    await fn(event);
  } catch (e) {
    toast(explain(e));
    draw();
  }
};
const click = (id, fn) => (el(id).onclick = run(fn));

const fileName = (title, suffix) =>
  (title.trim().replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'Figure') + suffix;
function download(suffix, type, content, title = state.figure.title) {
  const a = document.createElement('a');
  if (type === 'image/svg+xml') content = artworkSVG(content);
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = fileName(title, suffix);
  a.click();
  if (type === 'application/json' && suffix === '.motif.json') cloud?.count('save');
  if (type.startsWith('image/')) cloud?.count('export');
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function saveFile() {
  download('.motif.json', 'application/json', JSON.stringify(projectData(), null, 2));
  session.saved = state.figure;
  session.changed = false;
  session.downloaded = Date.now();
  status();
  return captureDraft();
}
click('save', saveFile);

async function captureDraft(name) {
  if (!recovery?.enabled || (session.sample && !session.changed && !session.token && !session.pending && !name)) return;
  const doc = session;
  doc.pending = (doc.pending || 0) + 1;
  status();
  try {
    await recovery.write(doc, projectData(), name);
  } catch (error) {
    if (name) throw error;
    toast(error.message);
  } finally {
    doc.pending--;
    status();
  }
}
function showRecovery() {
  recoveryDialog({
    modal, storage: recovery, session, unpack, saveFile, capture: captureDraft,
    restore: async (data, entry) => {
      const revision = state.revision, control = el('recovery');
      const project = await checkedDocument(data);
      if (control.isConnected) await openDocument(project, revision, entry);
    },
    changed: status,
  });
}
if (live) {
  el('sync').disabled = true;
  el('sync').title = 'This local workspace saves edits to its database.';
} else {
  click('sync', showRecovery);
  recovery.watch(status);
}

function shareCopy() {
  const f = state.figure;
  const { notes, unused, images } = sharingSummary(f);
  const suffix = '-shared.motif.json';
  modal(
    'Share a clean copy',
    `<small>Download a separate editable project. Your working copy stays unchanged.</small>
    <div class="sharePreview"><img id="sharePreview" alt="Preview of the shared figure"></div>
    ${fields('title', 'Title for this copy', f.title, 64)}
    <div class="downloadName">${icon('save')}<output id="shareName"></output></div>
    <div class="shareContents">
      <strong>${f.panels.length} panel${f.panels.length === 1 ? '' : 's'} · Editable links and artwork</strong>
      <small>Replaces internal IDs and hidden panel names. Removes hidden labels${unused ? ' and ' + unused + ' unused record' + (unused === 1 ? '' : 's') : ''}.</small>
      ${notes ? checkbox('includeNotes', 'Include working notes (' + notes + ')', false) : ''}
      ${images.length ? checkbox('includeImages', 'Include images and plots (' + images.length + ')', false) +
        '<div id="shareImages"></div><small id="imageMessage"></small>' : ''}
    </div>
    ${f.panels.some((p) => p.edges.some((e) => e.sources?.length)) ? '<small>Interaction sources are excluded. Use References &amp; package to share selected sources.</small>' : ''}
    <small>Check visible text, drawings and the title for private details before sharing. Nothing is uploaded.</small>`,
    'Download copy',
    (data) => {
      const copy = sharedProject(f, data, (key) => media.get(key));
      download(suffix, 'application/json', JSON.stringify(copy, null, 2), copy.title);
    },
  );
  const form = $('#modal form');
  const name = form.elements.title;
  name.oninput = () => {
    el('shareName').textContent = fileName(name.value, suffix);
    $('#modal .primary').disabled = !name.value.trim();
  };
  name.oninput();
  const preview = () => {
    const include = form.elements.includeImages?.checked;
    if (images.length) {
      el('imageMessage').textContent = include
        ? 'Includes original raster files with cropped pixels and metadata, plus imported plot content.'
        : 'Images and plots will be replaced with labeled placeholders.';
      el('imageMessage').classList.toggle('caution', include);
    }
    const display = images.length && !include ? sharedProject(f) : f;
    el('sharePreview').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(render(display));
  };
  if (images.length) {
    for (const [i, key] of images.entries()) {
      const img = new Image();
      const src = media.get(key);
      img.src = isPlot(src) ? plotPreview(src) : src;
      img.alt = 'Original image ' + (i + 1);
      el('shareImages').append(img);
    }
    form.elements.includeImages.onchange = preview;
  }
  preview();
}

function unpack({ images = {}, ...doc }) {
  const figure = validate(doc);
  return { figure, images: verifyImages(figure, (key) => images[key]) };
}
async function readProject(file) {
  if (file.size > 40000000) throw Error('Choose a project under 40 MB.');
  return checkedDocument(JSON.parse(await file.text()));
}
async function checkedDocument(data) {
  const doc = unpack(data);
  for (const [key, src] of Object.entries(doc.images)) {
    if (isPlot(src)) continue;
    const pixels = await sourceSize(src);
    for (const e of doc.figure.entities.filter((e) => e.media === key))
      if (e.pixels && (e.pixels.w !== pixels.w || e.pixels.h !== pixels.h))
        throw Error('The stored image dimensions do not match the file. Check the original before calibrating.');
  }
  return doc;
}
const replaceWarning = () =>
  `<div class="replaceWarning" id="replaceWarning"><strong>Unsaved changes in “${esc(state.figure.title)}”</strong>
  <small>Save a project file before replacing the canvas. You can undo the switch in this tab.</small>
  <button type="button" id="saveBefore" class="outline">Save a copy first</button></div>`;
function offerDownload() {
  if (el('saveBefore')) click('saveBefore', async () => {
    const notice = el('replaceWarning');
    await saveFile();
    notice.textContent = 'Download requested. Check your files before continuing.';
  });
}
async function openDocument({ figure, images }, baseRevision, restored) {
  const open = () => commit({ action: 'load', baseRevision, figure, images },
    restored ? 'restore' : 'file', restored);
  if (!live && session.changed) {
    modal('Replace the current figure?', replaceWarning() +
      `<p>Open “${esc(restored?.name || figure.title)}” in this tab?</p>`,
      restored ? 'Restore' : 'Open project', open);
    offerDownload();
    return;
  }
  await open();
  if (dialog.open) dialog.close();
}
el('file').onchange = run(async () => {
  const file = el('file').files[0];
  el('file').value = '';
  if (!file) return;
  const baseRevision = state.revision;
  await openDocument(await readProject(file), baseRevision);
});
click('title', () =>
  modal(
    'Rename figure',
    fields('title', 'Figure title', state.figure.title, 64),
    'Rename',
    ({ title }) => edit([{ op: 'setTitle', title }]),
  ),
);
function openPreview(ops, title, suggestionId) {
  const figure = apply(state.figure, ops),
    changes = diff(state.figure, figure);
  if (!changes.length) throw Error('No changes to preview.');
  preview = { figure, changes, ops, title, base: state.revision, suggestionId };
  connect = null;
  focus = null;
  mode = 'assistant';
  showRight();
  draw();
  sidebar();
}
function cancelPreview() {
  preview = null;
  draw();
  sidebar();
}
function describeChange(row) {
  const value = (x) =>
    typeof x === 'object'
      ? x.label || x.title || x.entity || (x.from ? [x.from, x.relation, x.to].join(' ') : JSON.stringify(x))
      : String(x);
  const text =
    row.before === undefined
      ? '+ ' + value(row.after)
      : row.after === undefined
        ? '− ' + value(row.before)
        : value(row.before) + ' → ' + value(row.after);
  return '<div class="change"><small>' + esc(row.path) + '</small>' + esc(text) + '</div>';
}
function sidebar() {
  el('pending').innerHTML = '';
  const suggestion = state.suggestion;
  el('pending').hidden = !suggestion || !!preview;
  if (suggestion && !preview) {
    el('pending').innerHTML =
      `<div class="caption">From MCP</div><strong>${esc(suggestion.title)}</strong>
      ${suggestion.error ? '<small>' + esc(suggestion.error) + '</small>' : ''}
      <div class="row equal"><button id="dismiss">Dismiss</button><button class="primary" id="review" ${suggestion.error ? 'disabled' : ''}>Review</button></div>`;
    click('review', () => openPreview(suggestion.operations, suggestion.title, suggestion.id));
    click('dismiss', () => commit({ action: 'dismiss', id: suggestion.id }));
  }
  for (const key of ['aiTab', 'layers', 'inspect', 'assistant'])
    el(key).classList.toggle('active', (key === 'aiTab' ? 'assistant' : key) === mode);
  if (suggestion) showRight();
  if (mode === 'layers' && !preview) return layers();
  if (preview) {
    const { title, changes, ops } = preview;
    side.innerHTML = `<div class="caption">Preview · ${changes.length} change${changes.length === 1 ? '' : 's'}</div><h2>${esc(title)}</h2>
    <div class="changes">${changes.map(describeChange).join('')}</div>
    <p>Only the listed properties will change. Biological effects are never inferred.</p>
    <div class="stack"><button class="full" id="compare">Show original</button>
    <div class="row equal"><button id="discard">Cancel</button><button class="primary" id="apply">Apply edits</button></div></div>
    <details><summary>View operations</summary><pre>${esc(JSON.stringify(ops, null, 2))}</pre></details>`;
    click('compare', () => {
      const orig = el('compare').textContent === 'Show original';
      draw(orig ? state.figure : preview.figure);
      el('compare').textContent = orig ? 'Show preview' : 'Show original';
    });
    click('discard', cancelPreview);
    click('apply', () =>
      preview.suggestionId
        ? commit({ action: 'accept', id: preview.suggestionId })
        : edit(ops, preview.base),
    );
    return;
  }
  if (mode === 'inspect') {
    inspector();
    return;
  }
  const presets = examples(state.figure);
  if (!presets.length)
    presets.push({
      title: 'Show legend',
      summary: 'Generate a legend from the current interactions.',
      ops: [...(state.figure.legend ? [] : starterKeys(state.figure)),
        { op: 'setLegend', visible: !state.figure.legend }],
    });
  side.innerHTML = `<div class="caption">MCP examples</div><h2>Try a targeted edit</h2>
    <p>Preview a scripted request using the same commands an AI assistant can send.</p>
    ${presets.map((p, i) => `<button class="card" data-preset="${i}"><span>${esc(p.title)}${icon('right')}</span><small>${esc(p.summary)}</small></button>`).join('')}
    <button class="full" id="custom">Edit commands</button><hr>
    <h3>${live ? 'Shared local document' : 'Offline mode'}</h3>
    <p>${live ? 'Select a molecule or arrow, then ask your connected assistant to edit “this”. The client can read the figure and your last selection.' : 'No model is connected. Open the local workspace to collaborate with an MCP client.'}</p>
    <button id="setup" class="quiet">How it works ${icon('right')}</button>`;
  for (const btn of side.querySelectorAll('[data-preset]'))
    btn.onclick = run(() => {
      const p = presets[+btn.dataset.preset];
      openPreview(p.ops, p.title);
    });
  click('setup', () => help());
  click('custom', () =>
    modal(
      'Edit commands',
      `<p>Preview a JSON array of operations against revision ${state.revision}.</p>
    <textarea name="ops" class="mono" rows="12" spellcheck="false">${esc(JSON.stringify(presets[0]?.ops ?? [], null, 2))}</textarea>
    <details><summary>Current document</summary><pre>${esc(JSON.stringify(state.figure, null, 2))}</pre></details>`,
      'Preview',
      ({ ops }) => openPreview(JSON.parse(ops), 'Custom edit'),
    ),
  );
}
for (const element of document.querySelectorAll('[data-icon]')) {
  if (element.title) element.title = modifiers(element.title, mac);
  element.insertAdjacentHTML(
    'afterbegin',
    icon(element.dataset.icon, element.tagName === 'I' ? 15 : 18),
  );
  if (element.title) element.setAttribute('aria-label', element.title);
}
const pop = el('popover');
function closeMenu() {
  pop.hidden = true;
  pop.innerHTML = '';
}
function menu(target, rows) {
  const box = target.getBoundingClientRect?.() || target;
  closeMenu();
  for (const row of rows) {
    if (!row) {
      pop.append(document.createElement('hr'));
      continue;
    }
    const [name, fn, key = '', disabled = false, art = ''] = row;
    const b = document.createElement('button');
    b.disabled = disabled;
    b.innerHTML = art + esc(name) + '<small>' + esc(modifiers(key, mac)) + '</small>';
    b.onclick = run(async () => {
      closeMenu();
      await fn();
    });
    pop.append(b);
  }
  pop.hidden = false;
  pop.style.left = Math.max(4, Math.min(box.left, innerWidth - pop.offsetWidth - 6)) + 'px';
  pop.style.top = Math.max(4, Math.min(box.bottom + 4, innerHeight - pop.offsetHeight - 6)) + 'px';
}
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!pop.contains(e.target)) closeMenu();
    if (!canvas.contains(e.target)) lastClick = null;
  },
  true,
);
const ids = () => selected?.ids || [];
const nodes = () => panel().nodes.filter((n) => ids().includes(n.id));
const edgeSelected = () => panel().edges.find((e) => e.id === selected?.id);
const allItems = (p) => [...p.nodes, ...p.edges];
const selectedEntity = (n) => displayed(state.figure.entities, n);
const changeNode = (n, changes, p = panel()) => ({ op: 'editNode', panel: p.id, id: n.id, changes });
const changeEdge = (e, changes, p = panel()) => ({ op: 'editEdge', panel: p.id, id: e.id, changes });
const changePanel = (changes) => ({ op: 'editPanel', panel: panel().id, changes });
const setNodes = (changes) =>
  edit(nodes().map((n) => changeNode(n, typeof changes === 'function' ? changes(n) : changes)));
function choose(list = [], p = panel(), redraw = true) {
  active = p.id;
  const unique = [...new Set(list)].filter((id) => allItems(p).some((i) => i.id === id));
  selected = unique.length ? { panel: active, id: unique[0], ids: unique } : null;
  if (redraw) {
    mode = 'inspect';
    dirty = false;
    shareSelection();
    draw();
    sidebar();
    side.scrollTop = 0;
  }
}
function refresh(next) {
  lastClick = null;
  for (const [k, value] of Object.entries(next.images || {})) {
    checkImage(k, value);
    media.set(k, value);
  }
  session = sessions.get(next.figure) || session;
  sessions.set(next.figure, session);
  exportSettings = session.settings;
  session.changed = !live && changed(session, next.figure);
  state = next;
  if (el('projectHits')) projectHits();
  active = panel().id;
  if (!state.figure.panels.some((p) => p.id === focus)) focus = null;
  choose(ids(), panel(), false);
  dirty = false;
  draw();
  sidebar();
}
function status() {
  const draft = recovery?.enabled;
  const localOnly = cloud && session.online && !session.changed && changed(session.online, state.figure);
  const fileState = session.changed ? 'Unsaved changes' : localOnly ? 'Local copy' :
    session.online ? 'Online copy' : hosted ? 'In this browser' : 'Offline';
  if (!live) {
    const last = session.downloaded ? 'Last project download requested ' + when(session.downloaded) + '. ' : '';
    const hint = localOnly ? cloud.localHint : '';
    el('sync').title = last + hint + (recovery.problem || (draft && session.savedAt
      ? 'Draft saved in this browser ' + when(session.savedAt) + '. '
      : draft ? 'Recovery enabled. ' : 'Session only. ')) + 'Open recovery & recent projects.';
    el('save').title = last + 'Download an editable project file.';
  }
  el('sync').innerHTML =
    icon(live && !offline ? 'check' : 'local', 15) +
    (live
      ? offline
        ? 'Disconnected'
        : 'Saved locally'
      : draft && recovery.problem ? 'Draft failed · Save copy'
      : draft && session.pending ? 'Saving draft…'
      : draft && session.savedAt ? 'Draft saved' + (session.changed ? ' · File unsaved' : '')
      : fileState + (draft ? ' · Recovery on' : session.online ? ' · Manual save' : ' · Session only'));
  el('revision').textContent = 'Revision ' + state.revision;
  el('revision').title = state.source + ' · ' + state.summary;
}
function setTool(name) {
  tool = name;
  connect = name === 'connect' ? {} : null;
  updateTools();
}
function updateTools() {
  const many = nodes(),
    has = many.length > 0,
    edge = edgeSelected();
  for (const key of ['connect', 'pan', 'select', 'text', 'pen'])
    el(key).classList.toggle('active', key === tool);
  el('relation').innerHTML =
    edgeIcon(edge?.relation || relation) + esc(typeNames[edge?.relation || relation]) + icon('down', 13);
  el('snap').classList.toggle('active', snap);
  el('grid').classList.toggle('active', grid);
  el('group').disabled = many.length < 2;
  el('delete').disabled = !has && !edge;
  for (const id of ['duplicate', 'lock', 'align', 'front', 'back']) el(id).disabled = !has;
  el('lock').innerHTML = icon(has && many.every((n) => n.locked) ? 'lock' : 'unlock');
  el('undo').disabled = !!preview || !state.canUndo;
  el('redo').disabled = !!preview || !state.canRedo;
  el('restoreView').hidden = !priorView;
  const selectedItem = edge || many[0], shape = many.length && selectedEntity(many[0]).shape;
  const hint = !showTips || preview || tool !== 'select' || mode === 'assistant' ? '' :
    editingTip({ item: selectedItem, shape, mac, many: many.length > 1, canDock: canDock(shape),
      track: isTrack(shape), linked: many.length === 1 && linkedCopies(state.figure, many[0]).length > 1 });
  el('editTip').hidden = !hint;
  $('#editTip small').textContent = hint;
  el('hint').textContent = preview
    ? 'Preview only · Apply or cancel in AI edits'
    : !showTips ? ''
    : connect
      ? connect.from
        ? 'Choose a target · Esc to cancel'
        : 'Select a source, then a target · ' + typeNames[relation]
      : tool === 'pen'
        ? 'Drag on the page to draw · Esc to cancel'
        : tool === 'text'
          ? 'Click on the page to add text'
          : tool === 'pan'
            ? 'Drag to pan · V to select'
            : '';
  canvas.className =
    space || tool === 'pan'
      ? 'pan'
      : connect
        ? 'connect'
        : ['text', 'pen'].includes(tool)
          ? 'place'
          : '';
  for (const key of [
    'ribbon',
    'welcome',
    'library',
    'bottom',
    'menus',
    'title',
    'save',
    'export',
    'inspect',
    'layers',
  ])
    el(key).inert = !!preview;
}
function paint(f = preview?.figure ?? state.figure) {
  sheet.innerHTML = render(f, preview ? null : selected, { focus, scale, interactive: true });
}
let shown = null, measured, layoutProblems = [], clipped = [], overlapping = [];
function fit() {
  if (!shown || !canvas.clientWidth) return;
  const { w, h, boxes } = layout(shown, focus),
    pad = parseFloat(getComputedStyle(canvas).paddingLeft) * 2;
  const H = h + figureLegend(shown, { w, h, boxes }).height;
  scale = Math.min(1.8, (canvas.clientWidth - pad) / w, (canvas.clientHeight - pad) / H) * zoom;
  scale = Math.max(0.03, scale);
  sheet.style.width = w * scale + 'px';
  sheet.style.height = H * scale + 'px';
  sheet.style.setProperty('--step', 20 * scale + 'px');
  el('fit').textContent = Math.round(scale * 100) + '%';
  paint(shown);
}
new ResizeObserver(fit).observe(canvas);
function starter() {
  return live ? state.source === 'Example' && state.revision === 1 :
    !startingFigure && session.sample && !session.changed && state.figure === localStarter;
}
const localStarter = local.figure;
let explored = false;
click('startSketch', sketchDialog);
click('startBlank', () => starter()
  ? commit({ action: 'load', baseRevision: state.revision, figure: blank() }, 'blank')
  : newFigure('plain'));
click('startTemplates', () => { showLeft(); libraryTab('templates'); });
click('startOpen', () => el('file').click());
click('explore', () => {
  explored = true;
  el('welcome').hidden = true;
  fit();
});
if (!live) {
  click('startRecent', showRecovery);
  if (recovery.enabled) recovery.list().then((items) => {
    if (!items.length) return;
    el('startRecent').hidden = false;
    el('startRecent').textContent = 'Recent (' + items.length + ')';
  }).catch(() => status());
}
function draw(f = preview?.figure ?? state.figure) {
  shown = f;
  el('welcome').hidden = explored || !starter() || !!preview;
  sheet.classList.toggle('preview', !!preview);
  sheet.classList.toggle('grid', grid);
  fit();
  status();
  updateTools();
  el('title').textContent = f.title;
  document.title = f.title + ' · Motif';
  if (measured?.figure !== f || measured.focus !== focus) {
    measured = { figure: f, focus };
    layoutProblems = warnings(f);
    const texts = measureText(sheet.querySelector('svg'), f, focus);
    clipped = texts.filter((t) => t.outside > 0.05);
    overlapping = labelOverlaps(texts);
  }
  const count = layoutProblems.length + clipped.length + overlapping.length;
  el('check').classList.toggle('warn', !!count);
  el('check').innerHTML = count
    ? count + ' warning' + (count > 1 ? 's' : '')
    : icon('check', 14) + ' Layout';
  el('pages').innerHTML = f.panels
    .map(
      (p, i) =>
        `<button class="${p.id === active ? 'active' : ''}" data-page="${p.id}" draggable="${f.panels.length > 1}" title="${esc(p.title)}">${panelLetter(f, i) || i + 1} · ${esc(p.title)}</button>`,
    )
    .join('');
  el('overview').classList.toggle('active', !focus && f.panels.length > 1);
}
el('pages').onclick = (e) => {
  const id = e.target.dataset.page;
  if (id) {
    focus = id;
    zoom = 1;
    choose([], get(state.figure.panels, id));
  }
};
let panelDrag;
el('pages').ondragstart = (event) => {
  panelDrag = event.target.closest('[data-page]')?.dataset.page;
  if (!panelDrag) return;
  event.dataTransfer.setData('application/x-motif-panel', panelDrag);
  event.dataTransfer.effectAllowed = 'move';
};
el('pages').ondragover = (event) => {
  if (!panelDrag) return;
  event.preventDefault();
  for (const b of el('pages').children)
    b.classList.toggle('dropPanel', b === event.target && b.dataset.page !== panelDrag);
};
el('pages').ondragend = () => {
  panelDrag = null;
  for (const b of el('pages').children) b.classList.remove('dropPanel');
};
el('pages').ondrop = run(async (event) => {
  if (!panelDrag) return;
  event.preventDefault();
  const ops = reordered(state.figure.panels, panelDrag, event.target.closest('[data-page]')?.dataset.page);
  el('pages').ondragend();
  if (ops.length) await edit(ops);
});
function panelLayout() {
  arrangementDialog({ f: state.figure, modal, select, number, edit, overview: () => el('overview').click() });
}
function compare() {
  compareDialog({ f: state.figure, active, modal, select, choose: proofTarget });
}
function editLegend(enable = false) {
  legendDialog({ f: state.figure, modal, checkbox, fields, edit, enable });
}
click('overview', () => {
  focus = null;
  zoom = 1;
  draw();
});
function zoomToSelection() {
  if (!ids().length) return toast('Select an object or arrow first.');
  const f = state.figure, p = panel(), edge = edgeSelected();
  const area = edge ? edgeBox(f, p, edge) : contentBox(f, p, nodes().map((n) => n.id));
  const page = layout(f, focus).boxes.find((b) => b.p.id === p.id);
  if (!area || !page) return;
  priorView = { zoom, focus, active, left: canvas.scrollLeft, top: canvas.scrollTop };
  const target = Math.min((canvas.clientWidth - 76) / (area.w * page.k),
    (canvas.clientHeight - 76) / (area.h * page.k));
  zoom = Math.max(0.25, Math.min(40, zoom * target / scale));
  fit();
  const paper = sheet.getBoundingClientRect(), viewport = canvas.getBoundingClientRect();
  canvas.scrollBy(paper.left + (page.x + area.cx * page.k) * scale - viewport.left - canvas.clientWidth / 2,
    paper.top + (page.y + area.cy * page.k) * scale - viewport.top - canvas.clientHeight / 2);
  updateTools();
}
function restoreView() {
  if (!priorView) return;
  const position = priorView;
  priorView = null;
  zoom = position.zoom;
  focus = state.figure.panels.some((p) => p.id === position.focus) ? position.focus : null;
  if (focus && active !== position.active) choose([], get(state.figure.panels, focus), false);
  draw();
  sidebar();
  canvas.scrollTo(position.left, position.top);
}
click('restoreView', restoreView);
click('dismissTip', () => { showTips = false; updateTools(); });
function zoomAt(factor, point) {
  const box = sheet.getBoundingClientRect(),
    cb = canvas.getBoundingClientRect();
  const x = point?.clientX ?? cb.left + cb.width / 2,
    y = point?.clientY ?? cb.top + cb.height / 2;
  const px = (x - box.left) / scale,
    py = (y - box.top) / scale;
  zoom = Math.max(0.25, Math.min(40, zoom * factor));
  fit();
  const after = sheet.getBoundingClientRect();
  canvas.scrollBy(after.left + px * scale - x, after.top + py * scale - y);
}
canvas.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * 0.012), e);
    }
  },
  { passive: false },
);
click('minus', () => zoomAt(1 / 1.2));
click('plus', () => zoomAt(1.2));
click('fit', () => {
  zoom = 1;
  fit();
});
click('libraryToggle', () =>
  main.classList.contains('noLib') ? showLeft() : main.classList.add('noLib'),
);
click('rightToggle', () =>
  main.classList.contains('noRight') ? showRight() : main.classList.add('noRight'),
);
click('grid', () => {
  grid = !grid;
  draw();
});
click('snap', () => {
  snap = !snap;
  updateTools();
  toast(snap ? 'Snapping enabled · Hold Alt to bypass' : 'Snapping off');
});
click('check', () => {
  modal(
    'Layout check',
    clipped.map((t, i) => `<button type="button" class="proofTarget outline" data-clip="${i}">${esc((t.letter || t.role) + ' · ' + t.name)} is clipped</button>`).join('') +
    overlapping.map((t, i) => `<button type="button" class="proofTarget outline" data-overlap="${i}">${esc((t.letter || t.role) + ' · ' + t.name + ' may overlap ' + t.other)}</button>`).join('') +
    layoutProblems
      .map((x) => '<p>' + esc(x) + '</p>')
      .join('') +
      '<small>Checks object bounds and possible overlaps, plus clipped or overlapping labels in the current view. Check all panels at print size before submitting.</small>' +
      '<button type="button" id="layoutProof" class="outline">Publication export…</button>',
  );
  for (const button of dialog.querySelectorAll('[data-clip]'))
    button.onclick = () => proofTarget(clipped[Number(button.dataset.clip)]);
  for (const button of dialog.querySelectorAll('[data-overlap]'))
    button.onclick = () => proofTarget(overlapping[Number(button.dataset.overlap)]);
  click('layoutProof', () => publicationDialog());
});
for (const action of ['undo', 'redo'])
  click(action, () => commit({ action, baseRevision: state.revision }));
for (const name of ['select', 'pan', 'text', 'pen']) click(name, () => setTool(name));
click('addImage', () => el('photo').click());
click('connect', () => setTool(connect ? 'select' : 'connect'));
click('relation', () =>
  menu(
    el('relation'),
    relations.map((r) => [
      typeNames[r],
      async () => {
        const edge = edgeSelected();
        relation = r;
        if (edge && edge.relation !== r) await edit([changeEdge(edge, { relation: r })]);
        else if (!edge) setTool('connect');
        updateTools();
      },
      '',
      false,
      edgeIcon(r),
    ]),
  ),
);
for (const key of ['assistant', 'aiTab', 'inspect', 'layers'])
  click(key, () => {
    if (preview) return;
    mode = ['assistant', 'aiTab'].includes(key) ? 'assistant' : key;
    showRight();
    updateTools();
    sidebar();
    side.scrollTop = 0;
  });
function newFigure(key) {
  const def = templates.find((t) => t[0] === key);
  modal(
    'New figure',
    (!live && session.changed ? replaceWarning() :
      '<p>Start from a template or a blank canvas. You can undo this change.</p>') +
      select(
        'backdrop',
        'Start with',
        templates.map(([id, label]) => [id, label]),
        def?.[0] || 'plain',
      ),
    'Create',
    async ({ backdrop }) => {
      setTool('select');
      await commit({
        action: 'load',
        baseRevision: state.revision,
        figure: templates.find((t) => t[0] === backdrop)[2](),
      });
      if (small()) main.classList.add('noLib');
    },
  );
  offerDownload();
}
function help() {
  modal(
    'Motif',
    `<p>Search Assets with /. Drag an illustration onto the page. Under Templates, sketch a pathway with arrows, add an assembly or open a starting figure. Use ${modifiers('⇧⌘G', mac)} to ungroup a placed assembly.</p>
 <p>Drag a blue dot onto another object to connect them or into empty space to add the next molecule. Drag the middle handle of an arrow to bend it. Double-click an object to edit its label. ${mac ? 'Option' : 'Alt'}-drag its text to reposition just the label.</p>
 <p>With snapping enabled, drop a receptor, channel or transporter on a bilayer. Move or resize the membrane and its attachments follow. Drag an attachment away to detach it. Drop a phosphate or other mark directly onto a protein. Select Add state to create a linked copy and a transition.</p>
 <p>Shift-click to select several objects, or drag over an empty area. Use ${modifiers('⌘G', mac)} to group, ${modifiers('⌘D', mac)} to duplicate and arrow keys to nudge. Hold Space to pan and use ${mac ? 'Command' : 'Ctrl'} + scroll to zoom. Press ? for all shortcuts.</p>
 <p>Save copy keeps editable project JSON, including working notes and imported images. Save a selection from File, then insert it in another figure with Insert → Saved assembly. SVG embeds original images, including cropped areas. Use Export → Share a clean copy to review the editable handoff. The assistant tab includes scripted examples. MCP lets a connected assistant see the figure and notes and propose or apply changes. Imported images appear as placeholders through MCP. A hosted model may receive your data.</p>
 <p>Includes original symbols and local CC0 artwork from Bioicons. View asset details under File. Diagrams are schematic. Review the biology before use.</p>`,
  );
}
click('panel', () => {
  const f = state.figure,
    p = panel();
  if (f.panels.length >= 16) throw Error('This document already contains 16 panels.');
  const id = nextId(
    f.panels,
    'ABCDEFGHIJKLMNOP'.split('').find((c) => !f.panels.some((q) => q.id === c)),
  );
  modal(
    'Add panel',
    fields('title', 'Name', 'Panel ' + (f.panels.length + 1), 32) +
      select(
        'base',
        'Content',
        [...f.panels.map((q) => [q.id, 'Copy ' + q.title]), [':blank', 'Blank panel']],
        p.id,
      ),
    'Add panel',
    async ({ title, base }) => {
      await edit([
        base === ':blank'
          ? {
              op: 'addPanel',
              id,
              title,
              width: p.width,
              height: p.height,
              header: p.header,
              backdrop: 'plain',
            }
          : { op: 'duplicatePanel', panel: base, id, title },
      ]);
      focus = id;
      zoom = 1;
      choose([], get(state.figure.panels, id));
    },
  );
});
function rasterFile(currentOnly, spec, format = 'png') {
  const svg = spec?.svg ?? render(state.figure, null, { focus: currentOnly ? active : null });
  return rasterBlob(artworkSVG(svg), spec, format);
}
async function exportRaster(currentOnly = false, spec = null, format = 'png') {
  const blob = await rasterFile(currentOnly, spec, format);
  const name = spec ? '-' + spec.width + 'mm-' + spec.dpi + 'dpi' : currentOnly ? '-panel' : '';
  download(name + '.' + format, blob.type, blob);
}
async function copyFigure(currentOnly) {
  const pending = rasterFile(currentOnly);
  try {
    // Keep the clipboard call in the original user gesture.
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pending })]);
    toast(currentOnly ? 'Panel copied as PNG' : 'Figure copied as PNG');
  } catch {
    const png = await pending;
    modal('Download the image instead?',
      '<p>Clipboard access is unavailable. Save this PNG to insert it in another app.</p>',
      'Download PNG', () => download(currentOnly ? '-panel.png' : '.png', png.type, png));
  }
}
const projectURL = 'https://github.com/AulendurForge/Motif';
const feedback = feedbackURL(live ? 'local' : hosted ? 'web' : 'offline', __MOTIF_VERSION__);
function aboutMotif() {
  modal(
    'About Motif',
    `<div class="motifAbout">${el('about').querySelector('svg').outerHTML}<div>Motif ${__MOTIF_VERSION__}<br>Open-source software by Aulendur LLC</div></div>
 <p>Draw, revise, and share editable biology figures. ${live ? 'This workspace saves to a local database.' : 'Save a copy before closing this tab to keep your edits.'}</p>
 ${hosted ? `<p>${__MOTIF_ONLINE__ && cloud ? 'Only Save online uploads a project.' : 'Edits stay in this browser.'} Recovery stores drafts on this device only. <a href="../#examples" target="_blank" rel="noreferrer">More examples</a> · <a href="../privacy/" target="_blank" rel="noreferrer">Privacy and storage</a></p>` : ''}
 <p>Motif’s code is MIT licensed. The original figure artwork and examples are CC0. See File → Artwork sources for the credits for this figure.</p>
 <p><a href="${projectURL}" target="_blank" rel="noreferrer">GitHub project</a> · <a href="${projectURL}/blob/main/docs/guide.md" target="_blank" rel="noreferrer">Guide</a> · <a href="${feedback}" target="_blank" rel="noreferrer">Send feedback</a></p>
 <small>Feedback opens a separate online form. No figure is attached. Keep unpublished data out of reports.</small>`,
  );
}
click('about', aboutMotif);
function credits() {
  const record = creditRecord(state.figure, __MOTIF_VERSION__);
  modal(
    'Artwork sources',
    `<p>Motif’s original artwork and examples are CC0. Bioicons sources and creators are listed for each illustration used in this figure.</p>
   ${record.imported ? '<p class="error">Check permissions for ' + record.imported + ' imported image placement' + (record.imported === 1 ? '' : 's') + '.</p>' : ''}
   <pre>${esc(record.text)}</pre>
   <small>Optional credits cover the current project. They exclude working notes and image pixels.</small>`,
    'Save credits',
    () => download('-credits.txt', 'text/plain', record.text),
  );
}
function exportMenu() {
  return [
    ['Editable SVG', () => download('.svg', 'image/svg+xml', render(state.figure)), 'All panels'],
    ['PNG image', () => exportRaster(), 'Up to 3×'],
    ['Copy figure', () => copyFigure(false), 'PNG'],
    ...(state.figure.panels.length > 1
      ? [
          [
            'Current panel SVG',
            () => download('-panel.svg', 'image/svg+xml', render(state.figure, null, { focus: active })),
          ],
          ['Current panel PNG', () => exportRaster(true)],
          ['Copy current panel', () => copyFigure(true), 'PNG'],
        ]
      : []),
    ['Publication export…', publicationDialog, 'mm / dpi'],
    ['Print / PDF', () => window.print()],
    null,
    ['Project JSON', () => el('save').click(), '⌘S'],
    ['Share a clean copy…', shareCopy, 'Editable'],
    ['References & package…', () => exportHandoff({ f: state.figure, modal, fields, number, select,
      checkbox, readImage: (key) => media.get(key), download, width: exportSettings.mm, version: __MOTIF_VERSION__ }), 'CSV / ZIP'],
    ['Artwork sources', credits],
  ];
}
click('export', () => menu(el('export'), exportMenu()));

const cache = new Map();
function thumbnail(a) {
  if (!cache.has(a.id)) cache.set(a.id, thumb(a));
  return cache.get(a.id);
}
try {
  favorites = new Set(JSON.parse(localStorage.getItem('motif-stars') || '[]'));
} catch {}
const categories = categoriesList.filter((c) => c !== 'Shapes');
el('category').innerHTML = options(
  [
    ['', 'All categories'],
    ...categories.map((c) => (c === collection ? [c, c + ' · ' + cellBiology.length] : c)),
  ],
  '',
);
let starred = false, showRecent = false;
const recentAssets = [];
function usedAsset(id) {
  if (!assets.includes(byId.get(id)) || byId.get(id).category === 'Shapes') return;
  const previous = recentAssets.indexOf(id);
  if (previous >= 0) recentAssets.splice(previous, 1);
  recentAssets.unshift(id);
  recentAssets.length = Math.min(recentAssets.length, 18);
  if (showRecent) reloadLibrary();
}
function projectHits() {
  const box = el('projectHits');
  const term = normalize(el('search').value);
  const matches = [];
  for (const [i, p] of state.figure.panels.entries()) {
    for (const n of p.nodes) {
      const label = selectedEntity(n).label;
      if (matchesLabel(label, term)) matches.push({ p, n, label, i, exact: normalize(label) === term });
    }
  }
  box.hidden = !matches.length;
  box.innerHTML = '<div class="caption">In this figure · ' + matches.length + '</div>' +
    matches.sort((a, b) => Number(b.exact) - Number(a.exact)).map(({ label, i }, j) =>
      `<button data-found="${j}" title="Find ${esc(label)} on the canvas"><b>${panelLetter(state.figure, i) || i + 1}</b><span>${esc(label)}</span>${icon('right', 14)}</button>`
    ).join('');
  for (const b of box.querySelectorAll('button')) b.onclick = () => {
    const { p, n } = matches[b.dataset.found];
    focus = p.id;
    zoom = 1;
    choose([n.id], p);
    showRight();
  };
}
const proteinButton = (query, id = 'namedProtein') =>
  `<button id="${id}" class="namedProtein">${icon('plus', 16)}<span>Add protein “${esc(query)}”<small>Generic shape · exact label</small></span></button>`;
const collapsed = new Set();
function listLibrary() {
  const root = el('assets');
  el('searchBox').hidden = tab !== 'assets';
  for (const btn of document.querySelectorAll('[data-tab]'))
    btn.classList.toggle('active', btn.dataset.tab === tab);
  el('starred').classList.toggle('active', starred);
  el('starred').setAttribute('aria-pressed', starred);
  el('recentAssets').classList.toggle('active', showRecent);
  el('recentAssets').setAttribute('aria-pressed', showRecent);
  const featured = tab === 'assets' && el('category').value === collection;
  el('libFoot').innerHTML =
    `<span>${assets.length} local assets</span><button id="showCollection" title="Browse the cell biology collection" aria-pressed="${featured}">${featured ? 'Show all' : cellBiology.length + ' new'}</button><button id="artInfo">Sources</button>`;
  click('showCollection', () => {
    starred = showRecent = false;
    el('search').value = '';
    el('category').value = featured ? '' : collection;
    collapsed.delete(collection);
    libraryTab('assets');
  });
  click('artInfo', credits);
  root.innerHTML = '';
  if (tab === 'templates') {
    addAssemblyCards(root);
    for (const [id, label, build] of templates) {
      const b = document.createElement('button');
      b.className = 'card';
      b.innerHTML = `<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(render(build()))}" alt=""><span>${label}${icon('right', 15)}</span>`;
      b.onclick = () => newFigure(id);
      root.append(b);
    }
    root.style.paddingTop = '14px';
    return;
  }
  root.style.paddingTop = '';
  const q = tab === 'assets' ? el('search').value.trim() : '';
  const results = searchAssets(q, tab === 'shapes' ? 'Shapes' : el('category').value).filter(
    (a) => tab === 'shapes' || (a.category !== 'Shapes' && (!starred || favorites.has(a.id)) &&
      (!showRecent || recentAssets.includes(a.id))),
  );
  const recent = showRecent && tab === 'assets';
  if (recent) results.sort((a, b) => recentAssets.indexOf(a.id) - recentAssets.indexOf(b.id));
  if (q && !starred && !recent && !el('category').value) {
    root.innerHTML = '<div id="projectHits"></div>';
    projectHits();
    if (offerProtein(q, results)) {
      root.insertAdjacentHTML('beforeend', proteinButton(q));
      click('namedProtein', () => addAsset('protein', null, panel(), q));
    }
  }
  if (!results.length && !el('namedProtein'))
    root.insertAdjacentHTML('beforeend',
      '<p style="margin-top:16px">' + (recent
        ? 'Add artwork to see recent assets in this tab.'
        : starred
        ? 'Click a star on an asset to save it here.'
        : 'No assets match. Try another term or category.') +
      '</p>');
  const groups =
    q || featured || recent
      ? results.length ? [[recent ? 'Recently used' : q ? 'Search results' : collection, results]] : []
      : [...new Set(results.map((a) => a.category))].map((c) => [
          c,
          results.filter((a) => a.category === c),
        ]);
  for (const [category, items] of groups) {
    const b = document.createElement('button');
    b.className = 'sectionTitle';
    b.innerHTML = esc(category) + ' <span>' + items.length + '</span>' + icon('down', 13);
    root.append(b);
    const container = document.createElement('div');
    container.className = 'assetGrid' + (items.some((a) => a.collection) ? ' drawingGrid' : '');
    root.append(container);
    const populate = () => {
      b.classList.toggle('collapsed', collapsed.has(category));
      container.hidden = collapsed.has(category);
      if (container.hidden || container.children.length) return;
      container.innerHTML = items
        .map(
          (a) =>
            `<div class="tile"><button draggable="true" class="asset${a.collection ? ' illustrated' : ''}" data-asset="${a.id}" title="${esc(a.name + (a.author ? ' · ' + a.author + ' · CC0' : a.description ? ' · ' + a.description : ''))}"><img loading="lazy" draggable="false" alt=""><span>${esc(a.name)}</span></button><button class="favorite ${favorites.has(a.id) ? 'on' : ''}" data-fav="${a.id}" title="Toggle favorite">${icon('star', 13)}</button></div>`,
        )
        .join('');
      for (const img of container.querySelectorAll('img')) lazy.observe(img);
    };
    b.onclick = () => {
      if (collapsed.has(category)) collapsed.delete(category);
      else collapsed.add(category);
      populate();
    };
    populate();
  }
}
const lazy = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        const img = entry.target;
        img.src = thumbnail(byId.get(img.parentElement.dataset.asset));
        lazy.unobserve(img);
      }
  },
  { root: el('assets'), rootMargin: '250px' },
);
function reloadLibrary() {
  lazy.disconnect();
  listLibrary();
  el('assets').scrollTop = 0;
}
function libraryTab(name) {
  tab = name;
  showLeft();
  reloadLibrary();
}
for (const btn of document.querySelectorAll('[data-tab]'))
  btn.onclick = () => libraryTab(btn.dataset.tab);
el('search').oninput = reloadLibrary;
el('category').onchange = () => { showRecent = false; reloadLibrary(); };
click('recentAssets', () => {
  showRecent = !showRecent;
  starred = false;
  el('category').value = '';
  el('search').value = '';
  reloadLibrary();
});
click('starred', () => {
  starred = !starred;
  showRecent = false;
  el('search').value = '';
  el('category').value = '';
  reloadLibrary();
});
click('shapes', () => libraryTab('shapes'));
click('assets', async (event) => {
  const b = event.target.closest('button');
  if (b?.dataset.asset) await addAsset(b.dataset.asset);
  if (b?.dataset.fav) {
    const id = b.dataset.fav;
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    try {
      localStorage.setItem('motif-stars', JSON.stringify([...favorites]));
    } catch {}
    b.classList.toggle('on', favorites.has(id));
    if (starred) reloadLibrary();
  }
});
el('assets').ondragstart = (event) => {
  const b = event.target.closest('[data-asset],[data-assembly]');
  if (!b) return;
  if (b.dataset.assembly) {
    event.dataTransfer.setData('application/x-assembly', b.dataset.assembly);
    event.dataTransfer.effectAllowed = 'copy';
    return;
  }
  event.dataTransfer.setData('application/x-motif', b.dataset.asset);
  event.dataTransfer.effectAllowed = 'copy';
};
canvas.ondragover = (e) => {
  if (
    (e.dataTransfer.types.includes('application/x-motif') ||
      e.dataTransfer.types.includes('Files') ||
      e.dataTransfer.types.includes('application/x-assembly')) &&
    !preview
  ) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }
};
canvas.ondrop = run(async (event) => {
  event.preventDefault();
  if (preview) return;
  const assembly = event.dataTransfer.getData('application/x-assembly');
  if (assembly) {
    const g =
      event.target.closest('[data-panel]') || sheet.querySelector('[data-panel="' + active + '"]');
    const m = motifs.find((t) => t.id === assembly);
    if (m) await insertAssembly(m, get(state.figure.panels, g.dataset.panel), localPoint(g, event));
    return;
  }
  const id = event.dataTransfer.getData('application/x-motif');
  if (!byId.has(id) && !event.dataTransfer.files.length) return;
  const g = event.target.closest('[data-panel]') || sheet.querySelector('[data-panel="' + active + '"]');
  const point = localPoint(g, event);
  const target = event.target.closest('[data-node]');
  const mark = {
    phosphate: 'P',
    methyl: 'Me',
    acetyl: 'Ac',
    ubiquitin: 'Ub',
    gtp: 'GTP',
    gdp: 'GDP',
    positive: '+',
    negative: '−',
  }[id];
  if (target && mark && !event.altKey) {
    const p = get(state.figure.panels, g.dataset.panel),
      n = get(p.nodes, target.dataset.node);
    if (acceptsMark(selectedEntity(n).shape)) {
      await edit([changeNode(n, mark === 'P' ? { phosphorylated: true } : { mark }, p)]);
      usedAsset(id);
      choose([n.id], get(state.figure.panels, p.id));
      toast('Attached ' + mark + ' to ' + selectedEntity(n).label);
      return;
    }
  }
  if (event.dataTransfer.files.length) {
    const file = event.dataTransfer.files[0];
    return (/\.json$/i.test(file.name) ? insertProject : addImage)(
      file,
      get(state.figure.panels, g.dataset.panel),
      point,
    );
  }
  await addAsset(id, point, get(state.figure.panels, g.dataset.panel));
});
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function docking(n, p = panel(), shape = selectedEntity(n).shape, enabled = snap) {
  if (!canDock(shape)) return {};
  if (enabled)
    for (const track of p.nodes) {
      const def = selectedEntity(track);
      if (!isTrack(def.shape) || !track.w || !track.h) continue;
      const pt = rotate(n.x - track.x, n.y - track.y, -track.rotation);
      const anchor = pt.x / track.w + 0.5;
      if (anchor < 0 || anchor > 1) continue;
      if (
        Math.abs(pt.y - membraneY(def.shape, anchor, track.h)) < Math.max(20 / scale, track.h * 0.66)
      ) {
        return { dock: track.id, anchor: Math.round(anchor * 10000) / 10000 };
      }
    }
  return n.dock ? { dock: '' } : {};
}
async function addAsset(shape, point, p = panel(), label = '', reuse = null, link = null) {
  const a = byId.get(shape);
  const entity = reuse || nextId(state.figure.entities, shape),
    id = nextId(allItems(p), entity);
  const ratio = Math.min(1, (p.width * 0.78) / a.w, (p.height * 0.8) / a.h);
  const w = shape === 'protein' && label
      ? Math.min(Math.floor(p.width * 0.9), Math.max(a.w, 22 + [...label].length * 10)) : Math.round(a.w * ratio),
    h = Math.round(a.h * ratio);
  if (!point)
    point = findSpace(state.figure, p, (shape === 'text' ? 180 : w) + 12, (shape === 'text' ? 36 : h) + 12)
      || { x: p.width / 2, y: p.height / 2 };
  const n = {
    id,
    entity,
    x: Math.round(clamp(point.x, w / 2, p.width - w / 2)),
    y: Math.round(clamp(point.y, (p.header ? 46 : 0) + h / 2, p.height - h / 2)),
    w,
    h,
    z: backShape(shape) ? -5 : Math.max(0, ...p.nodes.map((i) => i.z)) + 1,
    placement: shape === 'receptor' ? 'right' : a.placement,
    bold: shape !== 'text',
    fontSize: shape === 'text' ? 24 : 17,
    font: state.figure.typography?.font,
  };
  if (shape === 'text') {
    n.textColor = '#23364d';
    n.w = 180;
    n.h = 36;
  }
  if (shape === 'compartment') {
    n.fill = '#f3f1fc';
    n.z = -30;
  }
  Object.assign(n, docking(n, p, shape));
  const ops = reuse
    ? []
    : [{ op: 'addEntity', entity: { id: entity, shape, label: label || a.label, color: a.color } }];
  ops.push({ op: 'addNode', panel: p.id, node: n });
  if (link)
    ops.push({
      op: 'addEdge',
      panel: p.id,
      edge: { id: nextId([...allItems(p), n], 'link'), to: id, ...link },
    });
  await edit(link ? routeNewEdges(state.figure, ops) : ops);
  usedAsset(shape);
  choose([id], get(state.figure.panels, p.id));
  setTool('select');
  if (small()) main.classList.add('noLib');
  if (shape === 'text' && !label) rename(nodes()[0]);
  if (n.dock) toast('Docked to membrane');
}
function reuseMolecule() {
  if (!state.figure.entities.length) return addAsset('protein');
  modal(
    'Place a linked copy',
    select(
      'entity',
      'Existing molecule',
      state.figure.entities.map((e) => [e.id, e.label + ' · ' + e.id]),
      state.figure.entities[0].id,
    ),
    'Place copy',
    ({ entity }) => addAsset(get(state.figure.entities, entity).shape, null, panel(), '', entity),
  );
}
function rename(n) {
  const edge = !n.entity, e = edge ? n : selectedEntity(n);
  const where = sheet.querySelector(`[data-panel="${active}"] [data-${edge ? 'edge' : 'node'}="${n.id}"]`);
  const anchor = (where?.querySelector('[data-caption]') || where)?.getBoundingClientRect();
  labelEditor({
    modal, select, item: n, label: e.label, styles: e.labelStyles, anchor,
    copies: edge ? 0 : state.figure.panels.flatMap((p) => p.nodes).filter((a) => a.entity === n.entity).length,
    save: (label, scope, labelStyles) => {
      if (edge) return edit([changeEdge(n, { label, labelStyles, hideLabel: false })]);
      const reveal =
        n.placement === 'hidden' || (n.placement === 'auto' && byId.get(e.shape).placement === 'hidden')
          ? { placement: 'bottom' }
          : {};
      return edit(
        scope === 'local'
          ? [changeNode(n, { labelOverride: label, labelStyles, ...reveal })]
          : [
              { op: 'editEntity', id: e.id, changes: { label, labelStyles } },
              ...(n.labelOverride || reveal.placement
                ? [changeNode(n, { labelOverride: '', ...reveal })]
                : []),
            ],
      );
    },
  });
}
function figureStyles(focused = focus, back) {
  textStyles({ modal, select, checkbox, figure: state.figure,
    focus: focused, settings: exportSettings, edit, back });
}
function layers() {
  const p = panel(), items = [...sorted(p).reverse(), ...p.edges];
  const label = (x) => x.entity ? selectedEntity(x).label
    : typeNames[x.relation] + ' · ' + selectedEntity(get(p.nodes, x.from)).label +
      ' → ' + selectedEntity(get(p.nodes, x.to)).label + (x.label && !x.hideLabel ? ' · ' + x.label : '');
  side.innerHTML = `<div class="row between"><h3>${esc(p.title)}</h3><small id="layerCount"></small></div>
    <div class="search">${icon('search', 16)}<input type="search" id="layerSearch" placeholder="Labels or connections" aria-label="Search layers" value="${esc(layerFilter)}"></div>
    <div id="layerRows">${items.map((x) =>
      `<button data-layer="${x.id}" class="layer ${ids().includes(x.id) ? 'active' : ''}" title="${esc(label(x))}">
        ${x.entity ? `<img alt="" src="${thumbnail(byId.get(selectedEntity(x).shape))}">` : edgeIcon(x.relation)}
        <span>${esc(label(x))}</span>${x.locked ? icon('lock', 14) : x.group ? icon('group', 14) : ''}
      </button>`).join('')}</div>
    <small id="emptyLayers" hidden>No matching layers in this panel.</small>
    <hr><small>Shift-click to select several objects. Use the toolbar to move a layer forward or back.</small>`;
  const rows = [...side.querySelectorAll('[data-layer]')];
  const filter = () => {
    layerFilter = el('layerSearch').value;
    const term = normalize(layerFilter);
    let count = 0;
    for (const [i, row] of rows.entries()) {
      row.hidden = !matchesLabel(row.title + ' ' + (items[i].relation || ''), term);
      if (!row.hidden) count++;
    }
    el('layerCount').textContent = count + ' of ' + items.length;
    el('emptyLayers').hidden = !!count;
  };
  el('layerSearch').oninput = filter;
  filter();
  for (const b of rows) {
    b.onpointerenter = () => highlightNeighbors(p.id, b.dataset.layer);
    b.onpointerleave = clearNeighbors;
    b.onclick = (event) => {
      const id = b.dataset.layer, scroll = side.scrollTop;
      choose(event.shiftKey && p.nodes.some((n) => n.id === id)
        ? [...new Set([...nodes().map((n) => n.id), id])] : [id]);
      mode = 'layers';
      sidebar();
      side.scrollTop = scroll;
      sheet.querySelector(`[data-panel="${p.id}"] :is([data-node="${id}"], [data-edge="${id}"])`)
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
  }
}

function clearNeighbors() {
  for (const item of sheet.querySelectorAll('.upstream,.downstream,.endpoint'))
    item.classList.remove('upstream', 'downstream', 'endpoint');
}
function highlightNeighbors(panelId, id) {
  clearNeighbors();
  if (!id || drag || preview || tool !== 'select') return;
  const p = state.figure.panels.find((p) => p.id === panelId);
  const group = sheet.querySelector(`[data-panel="${panelId}"]`);
  if (!p || !group) return;
  for (const e of p.edges) {
    if (e.id !== id && e.from !== id && e.to !== id) continue;
    const edge = group.querySelector(`[data-edge="${e.id}"]`);
    edge?.classList.add(e.to === id ? 'upstream' : 'downstream');
    for (const end of [e.from, e.to])
      if (end !== id) group.querySelector(`[data-node="${end}"]`)?.classList.add('endpoint');
  }
}
sheet.addEventListener('pointerover', (event) => {
  const item = event.target.closest('[data-node],[data-edge]');
  if (item?.contains(event.relatedTarget)) return;
  if (!item) return clearNeighbors();
  highlightNeighbors(item.closest('[data-panel]').dataset.panel, item.dataset.node || item.dataset.edge);
});
sheet.addEventListener('pointerleave', clearNeighbors);
function copySelection() {
  if (!nodes().length) return;
  clipboard = selectionProject(state.figure, panel(), ids());
}
async function paste() {
  if (!clipboard) return;
  const { operations, ids: newIds } = placement(state.figure, panel(), clipboard);
  await edit(operations);
  choose(newIds);
  copySelection();
}
function saveSelection() {
  const part = selectionProject(state.figure, panel(), ids());
  const images = verifyImages(part, (key) => media.get(key));
  download(
    '-selection.motif.json',
    'application/json',
    JSON.stringify({ ...part, ...(Object.keys(images).length ? { images } : {}) }, null, 2),
  );
  toast('Selection saved · Insert it in another project with Insert → Saved assembly.');
}
const assemblyShelf = new AssemblyShelf();
function saveToShelf() {
  const part = selectionProject(state.figure, panel(), ids());
  saveAssemblyDialog({ part, images: media, storage: assemblyShelf, modal, checkbox, browse: showShelf });
}
function showShelf(saved) {
  const p = panel(), revision = state.revision;
  shelfDialog({ modal, storage: assemblyShelf, saved, read: checkedDocument, download,
    save: nodes().length ? saveToShelf : null,
    insert: ({ figure, images }) => insertPart(figure, images, p, null, revision),
  });
}
async function insertProject(file, p = panel(), point) {
  const baseRevision = state.revision;
  const { figure, images } = await readProject(file);
  const insert = async (source) => {
    const part = selectionProject(
      figure,
      source,
      source.nodes.map((n) => n.id),
    );
    return insertPart(part, verifyImages(part, (key) => images[key]), p, point, baseRevision);
  };
  if (figure.panels.length === 1) return insert(figure.panels[0]);
  modal(
    'Insert a panel',
    select(
      'panel',
      'Source panel',
      figure.panels.map((t) => [t.id, t.title]),
      figure.panels[0].id,
    ),
    'Insert',
    ({ panel }) => insert(get(figure.panels, panel)),
  );
}
el('insertProject').onchange = run(() => {
  const file = el('insertProject').files[0];
  el('insertProject').value = '';
  if (file) return insertProject(file);
});
async function removeSelection() {
  const p = panel(),
    ops = [];
  for (const n of p.nodes)
    if (!ids().includes(n.id) && ids().includes(n.dock)) ops.push(changeNode(n, { dock: '' }));
  for (const e of p.edges)
    if ([e.id, e.from, e.to].some((id) => ids().includes(id)))
      ops.push({ op: 'removeEdge', panel: p.id, id: e.id });
  for (const n of nodes()) ops.push({ op: 'removeNode', panel: p.id, id: n.id });
  if (ops.length) {
    await edit(ops);
    choose();
  }
}
function group(ungroup = false) {
  const id = ungroup ? '' : 'g' + crypto.randomUUID().slice(0, 10);
  if (!ungroup && nodes().length < 2) return;
  return setNodes({ group: id });
}
function arrangeZ(front) {
  const p = panel(),
    ordered = sorted(p).filter((n) => ids().includes(n.id));
  const base = front
    ? Math.max(0, ...p.nodes.map((n) => n.z)) + 1
    : Math.min(-1, ...p.nodes.map((n) => n.z)) - ordered.length;
  return edit(ordered.map((n, i) => changeNode(n, { z: base + i })));
}
function alignSelected(key) {
  const list = nodes(),
    p = panel(),
    horizontal = ['left', 'right', 'center', 'horizontal'].includes(key);
  const axis = horizontal ? 'x' : 'y',
    end = horizontal ? 'r' : 'b',
    size = horizontal ? 'w' : 'h';
  const entries = list
    .map((n) => ({ n, b: bounds(n, state.figure.entities) }))
    .sort((a, b) => a.b[axis] - b.b[axis]);
  const lo = list.length > 1 ? Math.min(...entries.map((x) => x.b[axis])) : 0,
    hi = list.length > 1 ? Math.max(...entries.map((x) => x.b[end])) : horizontal ? p.width : p.height;
  const gap =
    (hi - lo - entries.reduce((s, item) => s + item.b[size], 0)) / Math.max(1, list.length - 1);
  let pos = lo;
  const ops = [];
  for (const { n, b } of entries) {
    const half = b[size] / 2;
    const value = Math.round(
      ['left', 'top'].includes(key)
        ? lo + half
        : ['bottom', 'right'].includes(key)
          ? hi - half
          : ['center', 'middle'].includes(key)
            ? (lo + hi) / 2
            : pos + half,
    );
    const fixed = n.locked || n.dock || p.nodes.some((t) => t.dock === n.id && t.locked);
    if (!fixed && value !== n[axis]) ops.push(changeNode(n, { [axis]: value }));
    pos += gap + b[size];
  }
  if (ops.length) return edit(ops);
}
function setSpacing() {
  const base = state.revision;
  return spacingDialog({ f: state.figure, p: panel(), nodes: nodes(), modal, select, number, checkbox, apply,
    save: (ops) => edit(ops, base) });
}
let recent = [];
function labPalettes() {
  const revision = state.revision, selectedNodes = nodes();
  const targets = colorTargets(state.figure, panel(), selectedNodes, edgeSelected());
  paletteDialog({ modal, select, recent, targets, download,
    sync: selectedNodes.some((n) => n.syncStyle),
    apply: async (key, color) => {
      const target = targets.find((t) => t.key === key);
      await edit(target.operations(color), revision);
      recent = recentColors(recent, color);
    },
  });
}
function copyFormat() {
  const item = edgeSelected() || (nodes().length === 1 && nodes()[0]);
  if (!item) return toast('Select one object or arrow to copy its formatting.');
  formatSample = sampleStyle(state.figure, item);
  toast('Formatting copied · Choose targets and use Edit → Paste formatting');
}
async function pasteFormat() {
  const targets = edgeSelected() ? [edgeSelected()] : nodes();
  const changes = pasteStyle(state.figure, panel(), targets, formatSample);
  if (!changes.length) return toast('The formatting already matches.');
  await edit(changes);
  toast('Applied formatting to ' + changes.length + (changes.length === 1 ? ' item' : ' items'));
}
const alignment = () => [
  ['Spacing and alignment…', setSpacing, '', nodes().length < 2],
  ...['left', 'center', 'right', 'top', 'middle', 'bottom', 'horizontal', 'vertical'].map((v, i) => [
    (i < 6 ? 'Align ' : 'Distribute ') + v,
    () => alignSelected(v),
    '',
    nodes().length < (i < 6 ? 1 : 3),
  ]),
];
click('duplicate', () => {
  copySelection();
  return paste();
});
click('delete', removeSelection);
click('align', () => menu(el('align'), alignment()));
click('group', () => group(nodes().every((n) => n.group && n.group === nodes()[0].group)));
click('lock', () => setNodes({ locked: !nodes().every((n) => n.locked) }));
click('front', () => arrangeZ(true));
click('back', () => arrangeZ(false));
function editing() {
  const none = !nodes().length;
  return [
    ['Undo', () => el('undo').click(), '⌘Z', !state.canUndo],
    ['Redo', () => el('redo').click(), '⇧⌘Z', !state.canRedo],
    null,
    [
      'Cut',
      () => {
        copySelection();
        return removeSelection();
      },
      '⌘X',
      none,
    ],
    ['Copy', copySelection, '⌘C', none],
    ['Paste', paste, '⌘V', !clipboard],
    ['Duplicate', () => el('duplicate').click(), '⌘D', none],
    ['Delete', removeSelection, '⌫', !ids().length],
    null,
    ['Copy formatting', copyFormat, '⌥⌘C', ids().length !== 1],
    ['Paste formatting', pasteFormat, '⌥⌘V', !formatSample ||
      (formatSample.type === 'node' ? none : !edgeSelected())],
    null,
    ['Select all', () => choose(panel().nodes.map((n) => n.id)), '⌘A'],
    null,
    ['Lab palettes…', labPalettes],
    ['Figure text styles…', () => figureStyles()],
  ];
}
function arranging() {
  const none = nodes().length === 0;
  return [
    ['Panel layout…', panelLayout, '', state.figure.panels.length < 2],
    ['Figure legend…', () => editLegend()],
    null,
    ['Group', () => group(), '⌘G', nodes().length < 2],
    ['Ungroup', () => group(true), '⇧⌘G', !nodes().some((n) => n.group)],
    ['Bring to front', () => arrangeZ(true), '', none],
    ['Send to back', () => arrangeZ(false), '', none],
    ['Flip horizontally', () => setNodes((n) => ({ flip: !n.flip })), '', none],
    null,
    ...alignment(),
  ];
}
const menus = {
  file: () => [
    ['New figure', () => newFigure(), ''],
    ['Open project…', () => el('file').click(), '⌘O'],
    ...(!live ? [['Recovery & recent projects…', showRecovery]] : []),
    ['Save copy', () => el('save').click(), '⌘S'],
    ...(__MOTIF_ONLINE__ && cloud ? [
      ['Save online…', () => cloud.save({ modal, projectData, session, status, toast, current: () => state })],
      ['My figures & sign in ↗', () => window.open('../account/#login', '_blank', 'noopener,noreferrer')],
    ] : []),
    ['Save selection', saveSelection, '', !nodes().length],
    ['Save to my assemblies…', saveToShelf, '', !nodes().length],
    ['Rename', () => el('title').click()],
    null,
    ...exportMenu().filter((row) => row?.[0] !== 'Project JSON'),
  ],
  edit: editing,
  arrange: arranging,
  insert: () => [
    ['Sketch a pathway…', sketchDialog],
    ['Biological asset', () => libraryTab('assets')],
    ['Linked copy', reuseMolecule],
    ['My assemblies…', () => showShelf()],
    ['Saved assembly from file…', () => el('insertProject').click()],
    ['Image or SVG plot…', () => el('photo').click()],
    ['Freehand drawing', () => setTool('pen'), 'P'],
    ['Text box', () => setTool('text'), 'T'],
    ['Basic shape', () => libraryTab('shapes')],
    ['Connection', () => setTool('connect'), 'C'],
    ['Panel', () => el('panel').click()],
    ['Template', () => libraryTab('templates')],
  ],
  view: () => [
    ['Compare panels…', compare, '', state.figure.panels.length < 2],
    ['Zoom to selection', zoomToSelection, 'Z', !ids().length],
    ['Previous view', restoreView, 'Shift+Z', !priorView],
    ['Fit to window', () => el('fit').click(), '0'],
    ['Fit panel to contents', fitContents, '', !panel().nodes.length],
    ['Zoom in', () => zoomAt(1.2), '+'],
    ['Zoom out', () => zoomAt(1 / 1.2), '−'],
    ['All panels', () => el('overview').click()],
    null,
    ['Grid', () => el('grid').click(), grid ? '✓' : ''],
    ['Snapping', () => el('snap').click(), snap ? '✓' : ''],
    ['Assets', () => el('libraryToggle').click()],
    ['Properties', () => el('rightToggle').click()],
    ['Layers', () => el('layers').click()],
  ],
  help: () => [
    ['About Motif', aboutMotif],
    ['Send feedback…', () => window.open(feedback, '_blank', 'noopener,noreferrer'), '↗'],
    ['Keyboard shortcuts…', showShortcuts, '?'],
    [showTips ? 'Hide editing tips' : 'Show editing tips', () => {
      showTips = !showTips;
      if (showTips && ids().length) showRight();
      updateTools();
    }],
    ['Editing guide', help],
    ['Artwork sources', credits],
    ['Assistant', () => el('assistant').click()],
  ],
};
for (const btn of document.querySelectorAll('[data-menu]'))
  btn.onclick = () => menu(btn, menus[btn.dataset.menu]());

function inspector() {
  const p = panel(),
    list = nodes(),
    n = list[0],
    edge = edgeSelected(),
    f = state.figure;
  const title = (name, extra = '') => `<div class="row between"><h3>${esc(name)}</h3>${extra}</div>`;
  const button = (id, name, symbol = '') =>
    `<button id="${id}" type="button" class="outline" title="${esc(name)}">${symbol ? icon(symbol, 15) : esc(name)}</button>`;
  const check = (key, label, v) => checkbox(key, label, v);
  const colorInput = (name, label, c) =>
    `<label>${label}<input type="color" name="${name}" value="${c && c !== 'none' ? c : '#ffffff'}"></label>`;
  const controls = (s) => `<form id="properties" class="stack">${s}</form>`;
  const numeric = [
    'x',
    'y',
    'w',
    'h',
    'width',
    'height',
    'rotation',
    'opacity',
    'lineWidth',
    'fontSize',
    'bend',
    'labelX',
    'labelY',
  ];
  const labelControls = (
    item,
  ) => `<details ${item.labelX || item.labelY ? 'open' : ''}><summary>Label position</summary>
  <div class="stack"><small>Option / Alt-drag the text on the page to move the label.</small>
  <div class="pair">${number('labelX', 'Offset X', item.labelX, -5000, 5000)}${number('labelY', 'Offset Y', item.labelY, -5000, 5000)}</div>
  ${item.labelX || item.labelY ? button('resetOffset', 'Reset label position') : ''}</div></details>`;
  let handle;
  if (edge) {
    const targets = p.nodes.map((o) => [o.id, selectedEntity(o).label + ' · ' + o.id]);
    side.innerHTML =
      `<div class="row">${edgeIcon(edge.relation)}<div class="previewName"><strong>Interaction</strong><small>${esc(edge.id)}</small></div></div><hr>` +
      controls(
        select(
          'relation',
          'Relationship',
          relations.map((r) => [r, typeNames[r]]),
          edge.relation,
        ) +
          select('from', 'Source', targets, edge.from) +
          select('to', 'Target', targets, edge.to) +
          `<div class="pair">${select('start', 'From port', ports, edge.start)}${select('end', 'To port', ports, edge.end)}</div>
    <label>Arrow label<input name="label" maxlength="240" value="${esc(edge.label)}" placeholder="Automatic"></label>
    ${button('formatLabel', 'Format label…')}
    <div class="pair">${number('fontSize', 'Label size', edge.fontSize, 5, 200)}${check('hideLabel', 'Hide label', edge.hideLabel)}</div>
    ${labelControls(edge)}${check('proposed', 'Proposed interaction', edge.proposed)}
    <div class="pair">${select('route', 'Route', ['curve', 'elbow', 'straight'], edge.route)}${number('bend', 'Bend', edge.bend, -4000, 4000)}</div>
    ${button('reroute', 'Route around objects')}
    <div class="pair">${colorInput('stroke', 'Line color', edge.stroke || glyphs(edge.relation)[2] || '#385167')}${number('lineWidth', 'Weight', edge.lineWidth, 0.5, 20)}</div>
    ${button('labPalettes', 'Lab palettes…')}
    ${button('editSources', 'Sources' + (edge.sources?.length ? ' (' + edge.sources.length + ')' : '') + '…')}
    <label>Working note<textarea name="note" rows="3" maxlength="240">${esc(edge.note)}</textarea></label>
    <small>Notes stay in your working project and can be read via MCP. Reference exports and packages exclude them.</small>
    <div class="pair">${button('reverse', 'Reverse')}${button('remove', 'Delete')}</div>`,
      );
    click('editSources', () => {
      const revision = state.revision;
      sourceEditor({ modal, checkbox, edge,
        label: selectedEntity(get(p.nodes, edge.from)).label + ' → ' + selectedEntity(get(p.nodes, edge.to)).label,
        save: (changes) => edit([changeEdge(edge, changes, p)], revision) });
    });
    click('reroute', () => {
      const bend = clearBend(f, p, edge);
      if (bend === null) return toast('No clear route found. Drag the middle handle to adjust the curve.');
      if (edge.bend === bend && edge.route === 'curve') return toast('This route is already clear.');
      return edit([changeEdge(edge, { bend, route: 'curve' })]);
    });
    click('reverse', () =>
      edit([
        changeEdge(edge, {
          from: edge.to,
          to: edge.from,
          start: edge.end,
          end: edge.start,
          bend: edge.route === 'curve' ? -edge.bend : edge.bend,
        }),
      ]),
    );
    click('remove', removeSelection);
    handle = (k, v) =>
      edit([
        changeEdge(edge, {
          [k]: v,
          ...(k === 'bend' && edge.route === 'straight' ? { route: 'curve' } : {}),
        }),
      ]);
  } else if (n) {
    const multi = list.length > 1,
      e = selectedEntity(n),
      shared = get(f.entities, n.entity);
    const a = byId.get(e.shape),
      [w, h] = dimensions(e, n),
      [fill, line, txt] = theme(e, n);
    const pos = `<div class="pair">${number('x', 'X', n.x, 0, 10000)}${number('y', 'Y', n.y, 0, 10000)}${number('w', 'Width', w, 8, 5000)}${number('h', 'Height', h, 8, 5000)}</div>
  <div class="pair">${number('rotation', 'Rotation °', n.rotation, -360, 360)}${number('opacity', 'Opacity %', n.opacity, 0, 100)}</div>`;
    const copies = linkedCopies(f, n), linked = copies.length;
    const linkedView = !multi && linked > 1;
    const paletteUI = `<div class="swatches">${colors.map((c) => `<button type="button" data-color="${c}" title="${c}${linkedView ? ' · shared base color' : ''}" class="${!multi && e.color === c && (linkedView || !n.fill) ? 'chosen' : ''}" style="background:${palette[c][0]}"></button>`).join('')}</div>`;
    const colorsUI = `${linkedView ? '' : paletteUI}
    <div class="triple">${colorInput('fill', 'Fill', fill)}${colorInput('stroke', 'Outline', line)}${number('lineWidth', 'Width', n.lineWidth, 0, 20)}</div>
    <div class="pair">${check('noFill', 'No fill', n.fill === 'none')}${check('noLine', 'No outline', n.stroke === 'none')}</div>`;
    const style = `<div class="pair">${select('font', 'Font', fonts, n.font)}${number('fontSize', 'Size', n.fontSize, 5, 200)}</div>
    <div class="row between">${check('bold', 'Bold', n.bold)}${check('italic', 'Italic', n.italic)}${colorInput('textColor', '', txt)}</div>
    <div class="pair">${select('placement', 'Placement', ['auto', 'center', 'top', 'bottom', 'left', 'right', 'hidden'], n.placement)}${select('align', 'Alignment', ['left', 'center', 'right'], n.align)}</div>`;
    side.innerHTML =
      `<div class="row"><img class="previewNode" src="${thumbnail(a)}" alt=""><div class="previewName"><strong>${multi ? list.length + ' objects' : esc(e.label)}</strong><small>${multi ? 'Multiple selection' : esc(a.name)}</small></div>${button('flip', 'Flip horizontally', 'flip')}</div><hr>` +
      controls(
        (multi
          ? `<div class="pair">${button('groupMany', 'Group')}${button('alignMany', 'Align')}</div>`
          : `${linkedView ? '<div id="linkedGroup" class="stack"><strong>All linked copies · ' + linked + '</strong>' : ''}
    <label>${linkedView ? 'Shared label' : 'Label'}<textarea rows="${shared.label.includes('\n') ? 3 : 1}" name="label" maxlength="240">${esc(shared.label)}</textarea></label>
    ${linkedView ? `
      ${!a.body && !['text', 'image'].includes(e.shape) ? '<small>Shared palette · local fills take priority</small>' + paletteUI : ''}
      <div class="pair">${button('syncCopies', 'Sync…')}${button('unlinkCopy', 'Unlink…')}</div>
      </div>
      <div class="copyHeading"><strong>${n.syncStyle || n.syncPosition ? 'This copy' : 'Only this copy'}</strong>
      ${n.labelOverride || (!n.syncStyle && (n.fill || n.stroke || n.textColor || n.recolor)) ? button('resetCopy', 'Reset') : ''}</div>
      ${n.syncPosition ? '<small class="syncNote">X and Y are synchronized.</small>' : ''}
    ` : ''}
    ${linkedView || n.labelOverride ? `<label>Label on this copy<textarea rows="${n.labelOverride.includes('\n') ? 3 : 1}" name="labelOverride" maxlength="240" placeholder="Use shared label">${esc(n.labelOverride)}</textarea></label>` : ''}`) +
          (linkedView && n.syncStyle ? '<small class="syncNote">Style changes affect synchronized copies.</small>' : '') +
          (e.plotSize && !multi
            ? `<small>Vector plot · paths and text</small>${check('keepRatio', 'Keep proportions', n.keepRatio !== false)}
              ${button('editPlot', 'Edit plot text…')}<small>Double-click a plot label to edit its text. The project and SVG include the plot data.</small>`
            : e.shape === 'image' && !multi
            ? `<small id="imageInfo">${e.pixels ? e.pixels.w + ' × ' + e.pixels.h + ' source px' : 'Local image'}${n.crop ? ' · ' + n.crop.w + ' × ' + n.crop.h + ' visible' : ''}</small>
              ${check('keepRatio', 'Keep proportions', n.keepRatio !== false)}
              <div class="row equal">${button('cropPhoto', 'Crop…')}${button('scaleBar', 'Scale bar…')}</div>
              ${n.bar ? `<small>${n.bar.length} ${n.bar.unit} · ${n.bar.pixelSize} ${n.bar.unit}/px</small>` : ''}
              <small>Project and SVG files keep the full original, including cropped pixels. Only the browser renders the image.</small>`
            : a.body && !multi
              ? `<small>Bioicons · CC0 · ${esc(a.author)}</small>${vectorColors(a, n)}`
              : e.shape === 'text' && !multi
                ? ''
                : colorsUI) +
          (a.collection && !multi
            ? `<small>${esc(a.description)}</small>` + vectorColors(a, n, detailColors(e, n))
            : '') +
          button('labPalettes', 'Lab palettes…') +
          (!multi
            ? `<div class="row between">${check('locked', 'Lock position', n.locked)}${n.dock ? button('detach', 'Detach') : ''}</div>`
            : '') +
          (!['Shapes', 'Images'].includes(a.category) || multi
            ? `<div class="section">${title(linkedView ? 'State · only this copy' : 'Molecular state')}<div class="stack">${check('phosphorylated', 'Phosphorylated (P)', n.phosphorylated)}${select('mark', 'Additional mark', [['', 'None'], 'Ub', 'Ac', 'Me', 'GTP', 'GDP', '+', '−'], n.mark)}</div></div>`
            : '') +
          `<div class="section">${title('Text')}<div class="stack">${style}${multi ? '' : button('formatLabel', 'Format label…') + labelControls(n)}</div></div>` +
          (!multi
            ? `<div class="section">${title('Size & position')}<div class="stack">${pos}</div></div>`
            : '') +
          `<div class="row equal">${button('copyObj', 'Duplicate')}${button('remove', 'Delete')}</div>`,
      );
    for (const b of side.querySelectorAll('[data-color]'))
      b.onclick = run(async () => {
        const ops = [...new Set(list.map((o) => o.entity))].map((id) => ({
          op: 'editEntity',
          id,
          changes: { color: b.dataset.color },
        }));
        if (!linkedView) for (const o of list) if (o.fill || o.stroke) ops.push(changeNode(o, { fill: '', stroke: '' }));
        await edit(ops);
        recent = recentColors(recent, palette[b.dataset.color][0]);
      });
    if (linkedView) {
      const sharedControls = el('linkedGroup');
      const highlight = (on) => {
        for (const { node, p } of copies) {
          sheet.querySelector(`[data-panel="${p.id}"] [data-node="${node.id}"]`)?.classList.toggle('relatedCopy', on);
          el('pages').querySelector(`[data-page="${p.id}"]`)?.classList.toggle('relatedTab', on);
        }
      };
      sharedControls.onpointerenter = sharedControls.onfocusin = () => highlight(true);
      sharedControls.onpointerleave = sharedControls.onfocusout = () => highlight(false);
      click('syncCopies', () => linkDialog({ f, source: n, edit, modal }));
      click('unlinkCopy', () => modal('Unlink this copy?',
        '<p>Keep this label, appearance, marks and connectors. Future edits to the linked molecule will no longer change this copy.</p>',
        'Unlink copy', () => edit(unlinkCopy(f, p, n))));
      if (el('resetCopy')) click('resetCopy', () => edit([changeNode(n, {
        labelOverride: '', ...(!n.syncStyle ? { fill: '', stroke: '', textColor: '', recolor: '' } : {}),
      })]));
    }
    if (el('revertColors')) click('revertColors', () => setNodes({ recolor: '' }));
    if (!multi) {
      const toolbar = document.createElement('div');
      toolbar.className = 'row equal';
      toolbar.innerHTML =
        button('replaceArt', e.shape === 'image' ? 'Replace image…' : 'Replace') +
        (!['Shapes', 'Images'].includes(a.category) ? button('chainState', 'Add state') : '');
      el('properties').insertBefore(toolbar, el('properties').children[1] || null);
      if (e.shape === 'image') {
        click('replaceArt', () => {
          if (n.locked) throw Error('Unlock this image before replacing it.');
          const base = state.revision;
          el('replacePhoto').onchange = run(async (event) => {
            const file = event.target.files[0];
            event.target.value = '';
            if (file) await addImage(file, p, null, n, base);
          });
          el('replacePhoto').click();
        });
        const editImage = async (show) => {
          if (show === cropDialog && n.locked) throw Error('Unlock this image before cropping it.');
          if (show === barDialog && n.keepRatio === false) throw Error('Enable Keep proportions before adding a scale bar.');
          const base = state.revision, src = media.get(e.media);
          const pixels = e.pixels || await sourceSize(src);
          show({ modal, number, select, n, pixels, src, save: (changes) => edit([
            ...(!e.pixels ? [{ op: 'editEntity', id: e.id, changes: { pixels } }] : []),
            changeNode(n, changes),
          ], base) });
        };
        if (e.plotSize) click('editPlot', () => editPlot(n));
        else {
          click('cropPhoto', () => editImage(cropDialog));
          click('scaleBar', () => editImage(barDialog));
        }
      } else click('replaceArt', () => replaceArt(n));
      if (el('chainState')) click('chainState', () => chainCopy(n));
    }
    if (multi) {
      el('groupMany').textContent =
        list[0].group && list.every((o) => o.group === list[0].group) ? 'Ungroup' : 'Group';
      click('groupMany', () => el('group').click());
      click('alignMany', () => menu(el('alignMany'), alignment()));
    }
    click('flip', () => setNodes((o) => ({ flip: !o.flip })));
    if (el('detach')) click('detach', () => setNodes({ dock: '' }));
    click('remove', removeSelection);
    click('copyObj', () => el('duplicate').click());
    handle = (k, v) => {
      if (k === 'label') {
        const ops = [{ op: 'editEntity', id: e.id, changes: { label: v } }];
        if (
          n.placement === 'hidden' ||
          (n.placement === 'auto' && byId.get(e.shape).placement === 'hidden')
        )
          ops.push(changeNode(n, { placement: 'bottom' }));
        return edit(ops);
      }
      if (k === 'noFill') return setNodes({ fill: v ? 'none' : '' });
      if (k === 'noLine') return setNodes({ stroke: v ? 'none' : '' });
      if (!multi && e.shape === 'image' &&
          ((['w', 'h'].includes(k) && n.keepRatio !== false) || (k === 'keepRatio' && v))) {
        const original = n.crop || e.pixels || e.plotSize || { w, h };
        return setNodes({ ...proportional(original, k === 'h' ? 'h' : 'w', k === 'keepRatio' ? w : v), keepRatio: true });
      }
      return setNodes({ [k]: v });
    };
  } else {
    side.innerHTML =
      title('Canvas', button('copyPanel', 'Duplicate panel', 'copy')) +
      controls(
        fields('title', 'Panel name', p.title, 32) +
          select(
            'preset',
            'Page size',
            [
              ['', 'Custom'],
              ['1080x720', 'Landscape · 3:2'],
              ['1280x720', 'Slides · 16:9'],
              ['900x900', 'Square · 1:1'],
              ['760x1080', 'Portrait'],
              ['1200x900', 'Standard · 4:3'],
            ],
            p.width + 'x' + p.height,
          ) +
          `<div class="pair">${number('width', 'Width', p.width, 180, 5000)}${number('height', 'Height', p.height, 180, 5000)}</div>
    ${p.nodes.length ? button('fitContents', 'Fit panel to contents') : ''}
    <div class="pair">${colorInput('background', 'Page color', p.background)}${select('backdrop', 'Backdrop', ['plain', 'cell'], p.backdrop)}</div>
    ${button('labPalettes', 'Lab palettes…')}
    ${check('header', 'Show panel heading', p.header)}${check('legend', 'Automatic figure legend', f.legend)}
    ${button('editLegend', 'Edit figure legend…')}
    ${f.panels.length > 1 ? `<div class="pair">${button('panelLayout', 'Layout…')}${button('comparePanels', 'Compare…')}</div>` : ''}
    ${button('textStyles', 'Figure text styles…')}
    <div class="section">${title('Panel contents')}<div class="row between"><small>${p.nodes.length} objects</small><small>${p.edges.length} connections</small></div></div>
    ${button('layersBtn', 'Show layers')}
    ${f.panels.length > 1 ? button('removePage', 'Delete panel') : ''}
    ${button('sketchNow', 'Sketch a pathway…')}`,
      );
    click('sketchNow', sketchDialog);
    if (el('fitContents')) click('fitContents', fitContents);
    click('editLegend', () => editLegend());
    if (el('panelLayout')) click('panelLayout', panelLayout);
    if (el('comparePanels')) click('comparePanels', compare);
    click('copyPanel', () => el('panel').click());
    click('layersBtn', () => el('layers').click());
    if (el('removePage'))
      click('removePage', () =>
        modal('Delete panel?', `<p>Remove ${esc(p.title)} and all its objects.</p>`, 'Delete', () =>
          edit([{ op: 'removePanel', panel: p.id }]),
        ),
      );
    handle = (k, v) => {
      if (k === 'legend' && v && starterKeys(f).length) {
        el('properties').elements.legend.checked = false;
        return editLegend(true);
      }
      if (k === 'legend') return edit([{ op: 'setLegend', visible: v }]);
      if (k === 'preset') {
        if (!v) return;
        const [width, height] = v.split('x').map(Number);
        return edit([changePanel({ width, height })]);
      }
      return edit([changePanel({ [k]: v })]);
    };
  }
  click('labPalettes', labPalettes);
  if (el('formatLabel')) click('formatLabel', () => rename(edge || n));
  if (el('textStyles')) click('textStyles', () => figureStyles());
  if (el('resetOffset'))
    click('resetOffset', () =>
      edit([(edge ? changeEdge : changeNode)(edge || n, { labelX: 0, labelY: 0 })]),
    );
  const form = el('properties');
  for (const i of form.querySelectorAll('[name=lineWidth]')) i.step = '.1';
  form.oninput = () => (dirty = true);
  form.onsubmit = (event) => {
    event.preventDefault();
    document.activeElement.blur();
  };
  form.onchange = run(async (event) => {
    const field = event.target,
      k = field.name;
    if (!field.reportValidity()) {
      dirty = false;
      return;
    }
    const value =
      field.type === 'checkbox'
        ? field.checked
        : numeric.includes(k)
          ? Number(field.value)
          : field.value;
    const scroll = side.scrollTop;
    try {
      if (k === 'tint') await setNodes({ recolor: recolorDetail(n, field.dataset.key, value) });
      else await handle(k, value);
      if (field.type === 'color') recent = recentColors(recent, value);
    } catch (e) {
      sidebar();
      throw e;
    } finally {
      dirty = false;
      side.scrollTop = scroll;
    }
  });
}

function localPoint(g, event) {
  const q = new DOMPoint(event.clientX, event.clientY).matrixTransform(g.getScreenCTM().inverse());
  return { x: Math.round(q.x), y: Math.round(q.y) };
}
function groupIds(n, p, individual = false) {
  return n.group && !individual ? p.nodes.filter((o) => o.group === n.group).map((o) => o.id) : [n.id];
}
async function wire(p, from, to, start = 'auto', end = 'auto') {
  if (!from || !to || from === to) throw Error('Choose two different objects.');
  const id = nextId(allItems(p), 'link');
  const edge = { id, from, to, relation, start, end };
  edge.bend = clearBend(state.figure, p, edge) || 0;
  await edit([{ op: 'addEdge', panel: p.id, edge }]);
  setTool('select');
  choose([id], get(state.figure.panels, p.id));
}
function shiftOps(p, items, dx, dy, enabled = false) {
  const moved = new Set(items.map((n) => n.id));
  if (items.some((n) => n.locked)) throw Error('Unlock the selected objects to move them.');
  const ops = [];
  for (const n of items) {
    if (n.dock && moved.has(n.dock)) continue;
    const x = clamp(n.x + dx, 0, p.width),
      y = clamp(n.y + dy, 0, p.height);
    if (x === n.x && y === n.y) continue;
    const dock = docking({ ...n, x, y }, p, selectedEntity(n).shape, enabled);
    const change = dock.dock ? dock : { x, y, ...dock };
    if (Object.entries(change).some(([k, v]) => n[k] !== v)) ops.push(changeNode(n, change, p));
  }
  return ops;
}
function moving(d, point, event) {
  const { n, p, kind, basePt } = d,
    dx = point.x - basePt.x,
    dy = point.y - basePt.y;
  const assist = snap && !event.altKey;
  d.lines = [];
  if (kind === 'caption') {
    const item = n || d.edge,
      delta = rotate(dx, dy, -(item.rotation || 0));
    const labelX = clamp(Math.round(item.labelX + delta.x), -5000, 5000),
      labelY = clamp(Math.round(item.labelY + delta.y), -5000, 5000);
    return [(n ? changeNode : changeEdge)(item, { labelX, labelY }, p)];
  }
  if (d.box && d.items) return transformSelection(d, point, event);
  if (kind === 'move') {
    if (n.locked) return [];
    let x = dx,
      y = dy;
    if (assist) {
      const a = bounds(n, state.figure.entities);
      for (const key of ['x', 'y']) {
        const dif = key === 'x' ? dx : dy,
          half = a[key === 'x' ? 'w' : 'h'] / 2;
        let best = 6 / scale,
          correction = 0,
          hit;
        const test = (value, target) => {
          const c = target - value;
          if (Math.abs(c) < best) {
            best = Math.abs(c);
            correction = c;
            hit = target;
          }
        };
        const v = n[key] + dif;
        if (grid) test(v, Math.round(v / 20) * 20);
        test(v, (key === 'x' ? p.width : p.height) / 2);
        for (const o of p.nodes) {
          if (ids().includes(o.id) || o.dock === n.id) continue;
          const other = bounds(o, state.figure.entities),
            b = other[key === 'x' ? 'w' : 'h'] / 2;
          test(v, o[key]);
          test(v - half, o[key] - b);
          test(v + half, o[key] + b);
        }
        if (hit !== undefined) {
          if (key === 'x') x += Math.round(correction);
          else y += Math.round(correction);
          d.lines.push(key === 'x' ? `M${hit} 0V${p.height}` : `M0 ${hit}H${p.width}`);
        }
      }
    }
    if (event.shiftKey) {
      if (Math.abs(x) > Math.abs(y)) y = 0;
      else x = 0;
    }
    return shiftOps(p, nodes(), x, y, assist);
  }
  if (kind === 'rotate') {
    const a = Math.round((Math.atan2(point.x - n.x, n.y - point.y) * 180) / Math.PI);
    return [
      changeNode(n, {
        rotation: event.shiftKey ? Math.round(a / 15) * 15 : a,
        ...(n.dock ? { dock: '' } : {}),
      }),
    ];
  }
  if (kind === 'resize') {
    const [w, h] = dimensions(selectedEntity(n), n);
    const sx = d.handle.includes('w') ? -1 : d.handle.includes('e') ? 1 : 0,
      sy = d.handle.includes('n') ? -1 : d.handle.includes('s') ? 1 : 0;
    const delta = rotate(dx, dy, -n.rotation);
    let W = w + delta.x * sx,
      H = h + delta.y * sy;
    if (sx && sy && !event.shiftKey) {
      const ratio = Math.max(0.05, Math.abs(W / w - 1) > Math.abs(H / h - 1) ? W / w : H / h);
      W = w * ratio;
      H = h * ratio;
    }
    W = clamp(Math.round(W), 8, 5000);
    H = clamp(Math.round(H), 8, 5000);
    if (selectedEntity(n).shape === 'image' && n.keepRatio !== false) {
      const axis = !sx || (sy && Math.abs(delta.y / h) > Math.abs(delta.x / w)) ? 'h' : 'w';
      const e = selectedEntity(n);
      ({ w: W, h: H } = proportional(n.crop || e.pixels || e.plotSize || { w, h }, axis, axis === 'w' ? W : H));
    }
    const offset = rotate((sx * (W - w)) / 2, (sy * (H - h)) / 2, n.rotation);
    const pos = n.dock
      ? {}
      : {
          x: clamp(n.x + Math.round(offset.x), 0, p.width),
          y: clamp(n.y + Math.round(offset.y), 0, p.height),
        };
    return [changeNode(n, { w: W, h: H, ...pos })];
  }
  if (kind === 'bend') {
    const e = d.edge,
      a = get(p.nodes, e.from),
      b = get(p.nodes, e.to);
    const vx = b.x - a.x,
      vy = b.y - a.y;
    const bend =
      e.bend +
      (e.route === 'elbow'
        ? geometry(p, e, state.figure.entities).horiz
          ? dx
          : dy
        : (2 * (dy * vx - dx * vy)) / (Math.hypot(vx, vy) || 1));
    return [
      changeEdge(e, {
        bend: clamp(Math.round(bend), -4000, 4000),
        route: e.route === 'elbow' ? 'elbow' : 'curve',
      }),
    ];
  }
  return [];
}
function findDrop(p, pt, except) {
  return sorted(p)
    .reverse()
    .find((n) => {
      if (n.id === except || n.z < 0) return false;
      const [w, h] = dimensions(selectedEntity(n), n),
        v = rotate(pt.x - n.x, pt.y - n.y, -n.rotation);
      return Math.abs(v.x) < w / 2 + 5 / scale && Math.abs(v.y) < h / 2 + 5 / scale;
    });
}
function overlay(html, p) {
  sheet
    .querySelector('[data-panel="' + p.id + '"]')
    .insertAdjacentHTML('beforeend', '<g pointer-events="none" data-overlay="">' + html + '</g>');
}
function wirePreview(d, pt) {
  const { p, kind, n, edge } = d;
  const source = kind === 'wire' ? n : get(p.nodes, kind === 'from' ? edge.to : edge.from);
  const start = portPoint(source, state.figure.entities, d.port || 'auto', pt, 0);
  const end = findDrop(p, pt, source.id);
  d.target = end;
  let highlight = '';
  if (end) {
    const b = bounds(end, state.figure.entities);
    highlight = `<rect x="${b.x - 4}" y="${b.y - 4}" width="${b.w + 8}" height="${b.h + 8}" rx="8" stroke="#2162db" fill="#5489ff22" stroke-width="${2 / scale}"/>`;
  }
  overlay(
    `<path d="M${start.x} ${start.y}L${pt.x} ${pt.y}" stroke="#2865e3" stroke-width="${2.5 / scale}" stroke-dasharray="7 4"/>${highlight}<circle cx="${pt.x}" cy="${pt.y}" r="${4 / scale}" fill="#2865e3"/>`,
    p,
  );
}
canvas.addEventListener(
  'pointerdown',
  run(async (event) => {
    if (preview || busy || drag || event.button === 2) return;
    const target = event.target,
      group = target.closest('[data-panel]');
    const base = {
      pointer: event.pointerId,
      sx: event.clientX,
      sy: event.clientY,
      base: state.revision,
    };
    if (tool === 'pan' || event.button === 1 || space) {
      drag = { ...base, kind: 'pan', left: canvas.scrollLeft, top: canvas.scrollTop };
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
      return;
    }
    if (!group) {
      choose();
      setTool('select');
      return;
    }
    const p = get(state.figure.panels, group.dataset.panel),
      pt = localPoint(group, event);
    const handle = target.dataset.handle,
      knob = target.dataset.editEdge,
      port = target.dataset.port,
      id =
        target.closest('[data-node]')?.dataset.node ||
        target.closest('[data-controls]')?.dataset.controls,
      n = p.nodes.find((n) => n.id === id),
      edgeId = target.closest('[data-edge]')?.dataset.edge;
    if (tool === 'pen') {
      choose([], p);
      drag = { ...base, p, kind: 'ink', points: [pt] };
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
      return;
    }
    if (tool === 'text') {
      await addAsset('text', pt, p);
      return;
    }
    if (connect && n) {
      if (connect.from) {
        if (connect.panel !== p.id) throw Error('Choose another object in the same panel.');
        await wire(p, connect.from, n.id);
        return;
      }
      choose([id], p);
      connect = { from: id, panel: p.id };
      updateTools();
      return;
    }
    if (event.altKey && target.closest('[data-caption]') && (edgeId || n)) {
      choose([edgeId || id], p);
      drag = { ...base, p, kind: 'caption', basePt: pt, n, edge: edgeSelected(), ops: [] };
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
      return;
    }
    if (edgeId) {
      choose([edgeId], p);
      if (lastClick?.id === edgeId && lastClick.panel === p.id && Date.now() - lastClick.time < 380) {
        lastClick = null;
        rename(edgeSelected());
      } else lastClick = { id: edgeId, panel: p.id, time: Date.now() };
      return;
    }
    if (
      n?.z < 0 &&
      !handle &&
      !port &&
      !event.altKey &&
      !ids().includes(n.id) &&
      !isTrack(selectedEntity(n).shape) &&
      ['rect', 'compartment', 'ellipse', 'nucleus'].includes(selectedEntity(n).shape)
    ) {
      const b = bounds(n, state.figure.entities);
      if (
        pt.x > b.x + 12 / scale &&
        pt.x < b.r - 12 / scale &&
        pt.y > b.y + 12 / scale &&
        pt.y < b.b - 12 / scale
      ) {
        if (!event.shiftKey) choose([], p);
        drag = { ...base, p, basePt: pt, kind: 'marquee', ops: [] };
        canvas.setPointerCapture(event.pointerId);
        event.preventDefault();
        return;
      }
    }
    if (target.closest('[data-title]')) {
      choose([], p);
      showRight();
      return;
    }
    if (n && !handle && !port && !knob) {
      if (
        lastClick?.id === id &&
        lastClick.panel === p.id &&
        Date.now() - lastClick.time < 380 &&
        !event.shiftKey
      ) {
        lastClick = null;
        choose([id], p);
        if (selectedEntity(n).plotSize) return editPlot(n, target.closest('[data-plot-row]')?.dataset.plotRow);
        rename(n);
        return;
      }
      const items = groupIds(n, p, event.altKey);
      if (event.shiftKey || event.metaKey || event.ctrlKey) {
        const current = active === p.id ? nodes().map((o) => o.id) : [];
        choose(
          current.includes(id) ? current.filter((x) => !items.includes(x)) : [...current, ...items],
          p,
        );
        return;
      }
      if (active !== p.id || !ids().includes(id)) choose(items, p);
    }
    const kind =
      knob ||
      (port ? 'wire' : handle === 'rotate' ? 'rotate' : handle ? 'resize' : n ? 'move' : 'marquee');
    if (kind === 'marquee' && !event.shiftKey) choose([], p);
    drag = { ...base, p, basePt: pt, kind, n, handle, port, edge: edgeSelected(), ops: [] };
    if (id === '$group' && handle) {
      drag.items = nodes();
      drag.box = selectionBox(state.figure, drag.items);
    }
    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  }),
);
canvas.addEventListener('pointermove', (event) => {
  if (!drag || drag.pointer !== event.pointerId) return;
  const d = drag,
    { p, kind } = drag;
  if (kind === 'pan') {
    canvas.scrollTo(d.left + d.sx - event.clientX, d.top + d.sy - event.clientY);
    return;
  }
  if (!d.moved && Math.hypot(event.clientX - d.sx, event.clientY - d.sy) < 3) return;
  d.moved = true;
  const pt = localPoint(sheet.querySelector('[data-panel="' + p.id + '"]'), event);
  sheet.querySelector('[data-overlay]')?.remove();
  if (kind === 'ink') {
    inkMove(d, pt);
    return;
  }
  if (['wire', 'from', 'to'].includes(kind)) {
    wirePreview(d, pt);
    return;
  }
  if (kind === 'marquee') {
    const x = Math.min(pt.x, d.basePt.x),
      y = Math.min(pt.y, d.basePt.y),
      w = Math.abs(pt.x - d.basePt.x),
      h = Math.abs(pt.y - d.basePt.y);
    overlay(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#246dea18" stroke="#2865e3" stroke-width="${1 / scale}"/>`,
      p,
    );
    d.box = p.nodes
      .filter((n) => {
        const b = bounds(n, state.figure.entities);
        return b.x >= x && b.y >= y && b.r <= x + w && b.b <= y + h;
      })
      .flatMap((n) => groupIds(n, p));
    return;
  }
  try {
    d.ops = moving(d, pt, event);
    d.error = null;
    const temp = structuredClone(state.figure),
      tp = get(temp.panels, p.id);
    for (const op of d.ops)
      Object.assign(get(op.op === 'editEdge' ? tp.edges : tp.nodes, op.id), op.changes);
    syncDocks(temp, tp);
    paint(temp);
    if (d.lines?.length)
      overlay(
        d.lines
          .map(
            (path) =>
              `<path d="${path}" stroke="#dc5497" stroke-width="${1 / scale}" stroke-dasharray="5 4"/>`,
          )
          .join(''),
        p,
      );
  } catch (e) {
    d.error = e;
    d.ops = [];
  }
});
canvas.addEventListener(
  'pointerup',
  run(async (event) => {
    if (!drag || drag.pointer !== event.pointerId) return;
    const d = drag;
    drag = null;
    sheet.querySelector('[data-overlay]')?.remove();
    if (d.error) throw d.error;
    if (d.kind === 'pan') return;
    if (d.kind === 'ink') return finishInk(d);
    if (d.kind === 'marquee') {
      choose([...(event.shiftKey ? ids() : []), ...(d.box || [])], d.p);
      return;
    }
    if (d.kind === 'wire') {
      if (d.target) await wire(d.p, d.n.id, d.target.id, d.port);
      else if (d.moved)
        addConnection(
          d.p,
          d.n,
          d.port,
          localPoint(sheet.querySelector('[data-panel="' + d.p.id + '"]'), event),
          event,
        );
      else {
        setTool('connect');
        connect = { from: d.n.id, panel: d.p.id };
        updateTools();
      }
      return;
    }
    if (d.kind === 'from' || d.kind === 'to') {
      if (d.target && d.target.id !== d.edge[d.kind])
        await edit(
          [changeEdge(d.edge, { [d.kind]: d.target.id, [d.kind === 'from' ? 'start' : 'end']: 'auto' })],
          d.base,
        );
      return;
    }
    if (d.ops.length) {
      lastClick = null;
      await edit(d.ops, d.base);
      return;
    }
    if (d.kind === 'move' && !d.moved) {
      if (ids().length > 1 || mode !== 'inspect') choose(groupIds(d.n, d.p, event.altKey), d.p);
      lastClick = { id: d.n.id, panel: d.p.id, time: Date.now() };
    }
    if (d.kind === 'move' && d.n.locked && d.moved)
      toast('Position locked. Use the lock button to unlock.');
    draw();
  }),
);
canvas.addEventListener('pointercancel', () => {
  drag = null;
  draw();
});
canvas.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  if (preview) return;
  const group = event.target.closest('[data-panel]'),
    id =
      event.target.closest('[data-node]')?.dataset.node ||
      event.target.closest('[data-edge]')?.dataset.edge;
  if (group && id && (!ids().includes(id) || active !== group.dataset.panel))
    choose([id], get(state.figure.panels, group.dataset.panel));
  menu({ left: event.clientX, bottom: event.clientY }, [
    ...(nodes().length === 1
      ? [
          ['Edit label', () => rename(nodes()[0])],
          [
            'Connect from here',
            () => {
              setTool('connect');
              connect = { from: selected.id, panel: active };
              updateTools();
            },
          ],
          null,
        ]
      : []),
    ...editing().slice(3),
    null,
    ...arranging().slice(0, 5),
  ]);
});
document.addEventListener(
  'keydown',
  run(async (event) => {
    if (dialog.open || (event.target.matches('input,select,textarea') && event.key !== 'Escape')) return;
    const key = event.key.toLowerCase(),
      command = event.metaKey || event.ctrlKey;
    if (key === 'escape') {
      if (!pop.hidden) {
        closeMenu();
        return;
      }
      drag = null;
      closeMenu();
      setTool('select');
      if (preview) cancelPreview();
      else choose();
      return;
    }
    if (preview || busy || drag) return;
    if (command && event.altKey && ['KeyC', 'KeyV'].includes(event.code)) {
      event.preventDefault();
      return event.code === 'KeyC' ? copyFormat() : pasteFormat();
    }
    const m = {
      z: () => el(event.shiftKey ? 'redo' : 'undo').click(),
      y: () => el('redo').click(),
      s: () => el('save').click(),
      o: () => el('file').click(),
      a: () => choose(panel().nodes.map((n) => n.id)),
      c: copySelection,
      v: paste,
      d: () => el('duplicate').click(),
      g: () => group(event.shiftKey),
      x: () => {
        if (nodes().length) {
          copySelection();
          return removeSelection();
        }
      },
    };
    if (command && key === 'v' && !clipboard) return;
    if (command && Object.hasOwn(m, key)) {
      event.preventDefault();
      return m[key]();
    }
    if (command) return;
    if (key === ' ') {
      event.preventDefault();
      space = true;
      updateTools();
      return;
    }
    const arrows = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
    if (Object.hasOwn(arrows, key) && nodes().length) {
      event.preventDefault();
      const [dx, dy] = arrows[key].map((x) => x * (event.shiftKey ? 10 : 1));
      const ops = shiftOps(panel(), nodes(), dx, dy);
      if (ops.length) await edit(ops);
      return;
    }
    const shortcuts = {
      backspace: removeSelection,
      delete: removeSelection,
      v: () => setTool('select'),
      p: () => setTool('pen'),
      c: () => setTool('connect'),
      t: () => setTool('text'),
      h: () => setTool('pan'),
      z: event.shiftKey ? restoreView : zoomToSelection,
      '?': showShortcuts,
      0: () => el('fit').click(),
      '+': () => zoomAt(1.2),
      '=': () => zoomAt(1.2),
      '-': () => zoomAt(1 / 1.2),
      '/': () => {
        libraryTab('assets');
        el('search').focus();
      },
    };
    if (Object.hasOwn(shortcuts, key)) {
      event.preventDefault();
      await shortcuts[key]();
    }
  }),
);
document.addEventListener('keyup', (e) => {
  if (e.key === ' ') {
    space = false;
    updateTools();
  }
});
window.addEventListener('blur', () => {
  space = false;
  updateTools();
});
window.addEventListener('beforeunload', (e) => {
  if (dirty || (!live && session.changed)) {
    e.preventDefault();
    e.returnValue = true;
  }
});
reloadLibrary();
if (live) {
  main.inert = true;
  poll(true).finally(() => {
    main.inert = false;
    setInterval(() => poll(), 700);
  });
} else refresh(state);
el('boot').remove();
if (recovering) showRecovery();
else if (sampleView?.checks) publicationDialog();
if (cloud) {
  cloud.count('editor');
  cloud.open({ modal, checkedDocument, openDocument, current: () => ({ session, state }), status, toast });
}

async function fitContents() {
  const p = panel(), f = state.figure;
  const measured = measureText(sheet.querySelector('svg'), f, focus)
    .filter((t) => t.panel === p.id && t.id)
    .map(({ box, page }) => ({
      x: (box.x - page.x) / page.k, y: (box.y - page.y) / page.k,
      r: (box.r - page.x) / page.k, b: (box.b - page.y) / page.k,
    }));
  const ops = fitPanel(f, p, extent(measured));
  if (!ops.length) return toast('The panel already fits its contents.');
  zoom = 1;
  await edit(ops);
  const page = panel();
  toast(`Panel fitted · ${page.width} × ${page.height}` +
    (p.nodes.some((n) => n.locked || n.syncPosition) ? ' · Locked and linked positions kept' : ''));
}

function placeAssembly(p, point, w, h, build, images = {}, baseRevision = state.revision) {
  if (state.revision !== baseRevision) throw Error('The figure changed. Please insert again.');
  const f = state.figure;
  const choices = placementChoices(f, p, w, h, point);
  const plan = (key) => {
    const choice = choices.find((c) => c.key === key);
    const { ids, operations } = build(f, choice.p, choice.position);
    return { panel: choice.p.id, ids, operations: [...choice.before, ...operations] };
  };
  const insert = async ({ destination }) => {
    const next = plan(destination);
    await commit({ action: 'apply', baseRevision, operations: next.operations, images });
    if (next.panel !== p.id) { focus = next.panel; zoom = 1; }
    choose(next.ids, get(state.figure.panels, next.panel));
    if (small()) main.classList.add('noLib');
    toast('Inserted ' + next.ids.length + ' objects' + (next.ids.length > 1 ? ' · Use Ungroup to edit parts' : ''));
  };
  if (choices[0].key === 'here') return insert({ destination: 'here' });
  modal('Choose a place for the assembly',
    '<p>There isn’t enough clear space in this panel. Check the placement before inserting.</p>' +
    select('destination', 'Placement', choices.map(({ key, name }) => [key, name]), choices[0].key) +
    '<div id="sketchPreview"><img id="assemblyPreview" alt="Placement preview"></div>',
    'Insert assembly', insert);
  const picker = $('#modal [name=destination]');
  picker.onchange = () => {
    const next = plan(picker.value);
    const svg = render(apply(f, next.operations), null, { focus: next.panel, images: new Map([...media, ...Object.entries(images)]) });
    el('assemblyPreview').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
  picker.onchange();
}
function insertPart(part, images, p = panel(), point, baseRevision = state.revision) {
  const page = part.panels[0];
  const shape = selectionBox(part, page.nodes);
  const box = point ? shape : contentBox(part, page);
  return placeAssembly(p, point, box.w, box.h, (f, dest, pos) => placement(f, dest, part,
    point ? pos : { x: pos.x + shape.x - box.cx, y: pos.y + shape.y - box.cy }), images, baseRevision);
}
function insertAssembly(m, p = panel(), point) {
  return placeAssembly(p, point, m.w, m.h, (f, dest, pos) => {
    const { ops, ids } = expandMotif(f, dest, m.id, pos.x, pos.y);
    return { operations: ops, ids };
  });
}
function addAssemblyCards(root) {
  const heading = document.createElement('h3');
  heading.textContent = 'Add to current panel';
  root.append(heading);
  const quick = document.createElement('button');
  quick.id = 'quickSketch';
  quick.innerHTML = icon('connect', 17) + ' Sketch a pathway…';
  quick.className = 'outline full sketchButton';
  quick.onclick = sketchDialog;
  root.append(quick);
  const shelf = document.createElement('button');
  shelf.id = 'myAssemblies';
  shelf.className = 'outline full sketchButton';
  shelf.innerHTML = icon('library', 16) + ' My assemblies…';
  shelf.onclick = () => showShelf();
  root.append(shelf);
  const reuse = document.createElement('button');
  reuse.className = 'outline full sketchButton';
  reuse.title = 'Insert an editable .motif.json file';
  reuse.innerHTML = icon('plus', 16) + ' Assembly from file…';
  reuse.onclick = () => el('insertProject').click();
  root.append(reuse);
  for (const m of motifs) {
    const b = document.createElement('button');
    b.className = 'card motif';
    b.dataset.assembly = m.id;
    b.draggable = true;
    b.title = 'Drag to canvas or click to insert';
    b.innerHTML = `<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(render(motifFigure(m)))}" draggable="false" alt=""><span>${esc(m.name)}${icon('plus', 15)}</span>`;
    b.onclick = run(() => insertAssembly(m));
    root.append(b);
  }
  const divider = document.createElement('h3');
  divider.textContent = 'Start a new figure';
  root.append(divider);
}
function addConnection(p, n, port, position, drop) {
  const pt = {
    x: Math.round(clamp(position.x, 12, p.width - 12)),
    y: Math.round(clamp(position.y, 12, p.height - 12)),
  };
  closeMenu();
  pop.innerHTML = `<div class="extend"><h3>Connect from ${esc(selectedEntity(n).label)}</h3>
 ${select(
   'connectType',
   'Interaction',
   relations.map((k) => [k, typeNames[k]]),
   relation,
 )}
 <input type="search" placeholder="Find the next object" id="extendSearch"><div id="extendList"></div></div>`;
  const search = el('extendSearch'),
    list = el('extendList');
  const populate = () => {
    list.innerHTML = '';
    const label = search.value.trim();
    const matches = searchAssets(label).slice(0, 12);
    if (offerProtein(label, matches)) {
      list.innerHTML = proteinButton(label, 'extendProtein');
      click('extendProtein', async () => {
        relation = $('[name=connectType]').value;
        closeMenu();
        await addAsset('protein', pt, p, label, null, { from: n.id, start: port, relation });
      });
    } else if (!matches.length) list.innerHTML = '<small>No matching asset</small>';
    for (const a of matches) {
      const b = document.createElement('button');
      b.dataset.extend = a.id;
      b.innerHTML = `<img src="${thumbnail(a)}" alt="">${esc(a.name)}`;
      b.onclick = run(async () => {
        const rel = $('[name=connectType]').value;
        closeMenu();
        relation = rel;
        await addAsset(a.id, pt, p, '', null, { from: n.id, start: port, relation: rel });
      });
      list.append(b);
    }
  };
  search.oninput = populate;
  populate();
  pop.hidden = false;
  pop.style.left = clamp(drop.clientX + 7, 4, innerWidth - pop.offsetWidth - 5) + 'px';
  pop.style.top = clamp(drop.clientY - 60, 5, innerHeight - pop.offsetHeight - 5) + 'px';
  search.focus();
}
function chainCopy(n) {
  const p = panel(),
    w = dimensions(selectedEntity(n), n)[0];
  const x = n.x + w + 122 < p.width - w / 2 ? n.x + w + 122 : n.x - w - 122;
  const y = x < 0 ? n.y + 125 : n.y;
  const id = nextId(allItems(p), n.id),
    edgeId = nextId([...allItems(p), { id }], 'stateLink');
  modal(
    'Add a linked state',
    select(
      'kind',
      'Transition',
      [
        ['phosphorylates', 'Phosphorylation · add P'],
        ['dephosphorylates', 'Dephosphorylation · remove P'],
        ['translocates', 'Translocation'],
        ['reversible', 'Reversible transition'],
      ],
      n.phosphorylated ? 'dephosphorylates' : 'phosphorylates',
    ) +
      fields('label', 'Label on the new copy', selectedEntity(n).label, 240) +
      '<small>Creates a linked copy and a connector. Move the copy to your preferred location.</small>',
    'Add state',
    async ({ kind, label }) => {
      const node = {
        ...n,
        id,
        x: clamp(x < 0 ? n.x : x, 10, p.width - 10),
        y: clamp(y, 10, p.height - 10),
        locked: false,
        dock: '',
        group: '',
        labelOverride: label === selectedEntity(n).label ? n.labelOverride : label,
        syncStyle: false,
        syncPosition: false,
        phosphorylated:
          kind === 'phosphorylates' ? true : kind === 'dephosphorylates' ? false : n.phosphorylated,
      };
      if (node.labelStyles && node.labelOverride !== n.labelOverride)
        node.labelStyles = reflowStyles(n.labelOverride, node.labelOverride, node.labelStyles);
      const target = findSpace(state.figure, p, w + 8, dimensions(selectedEntity(n), n)[1] + 36, node);
      if (target) Object.assign(node, target);
      await edit(routeNewEdges(state.figure, [
        { op: 'addNode', panel: p.id, node },
        { op: 'addEdge', panel: p.id, edge: { id: edgeId, from: n.id, to: id, relation: kind } },
      ]));
      choose([id]);
    },
  );
}
function replaceArt(n) {
  const orig = selectedEntity(n),
    a = byId.get(orig.shape);
  modal(
    'Replace artwork',
    `<p>Keep the object’s ID, position, size and attached arrows. Update only this copy.</p>
 <input id="findNew" type="search" placeholder="Search assets">
 ${select(
   'asset',
   'Replacement',
   assets.map((b) => [b.id, b.name]),
   a.id,
 )}
 <img alt="" id="replaceThumb" class="replaceThumb">
 ${checkReplacement()}`,
    'Replace',
    async ({ asset, resetSize }) => {
      const def = byId.get(asset);
      if (!def) throw Error('Select a replacement.');
      const id = nextId(state.figure.entities, asset);
      const ops = [
        { op: 'addEntity', entity: { id, shape: asset, color: def.color, label: orig.label, labelStyles: orig.labelStyles } },
      ];
      if (!isTrack(asset))
        for (const other of panel().nodes.filter((o) => o.dock === n.id))
          ops.push(changeNode(other, { dock: '' }));
      const changes = {
        entity: id,
        labelOverride: '',
        placement: def.placement,
        fill: '',
        stroke: '',
        recolor: '',
        ...(n.dock && !canDock(asset) ? { dock: '' } : {}),
        ...(resetSize ? { w: def.w, h: def.h } : {}),
      };
      ops.push(changeNode(n, changes));
      await edit(ops);
    },
  );
  function checkReplacement() {
    return checkbox('resetSize', 'Use the replacement’s original proportions', false);
  }
  const selectAsset = $('#modal [name=asset]');
  selectAsset.onchange = () => {
    const b = byId.get(selectAsset.value);
    el('replaceThumb').hidden = !b;
    if (b) el('replaceThumb').src = thumbnail(b);
  };
  selectAsset.onchange();
  el('findNew').oninput = () => {
    selectAsset.innerHTML = options(searchAssets(el('findNew').value).map((b) => [b.id, b.name]));
    selectAsset.onchange();
  };
}

function projectData() {
  const images = verifyImages(state.figure, (key) => media.get(key));
  return { ...state.figure, ...(Object.keys(images).length ? { images } : {}) };
}
async function sourceSize(src) {
  const img = new Image();
  img.src = src;
  try { await img.decode(); }
  catch { throw Error('This image could not be decoded. Check the original file.'); }
  return { w: img.naturalWidth, h: img.naturalHeight };
}
function editPlot(n, row) {
  const f = state.figure, p = panel(), revision = state.revision;
  const e = get(f.entities, n.entity);
  const src = media.get(e.media), plot = structuredClone(readPlot(src));
  const labels = plot.items.flatMap((item, i) => item.type === 'text' ? [[String(i), item.text]] : []);
  if (!labels.length) return toast('No plain text in this plot. Export text as text from the source application.');
  const local = linkedCopies(f, n).length > 1;
  modal('Edit plot text',
    `<img class="plotPreview" id="plotPreview" alt="Edited vector plot" src="${plotPreview(src)}">
    ${select('plotIndex', 'Text element', labels, row || labels[0][0])}
    <label>Text<input id="plotText" maxlength="500" required></label>
    <small>Check the label width against the other elements. ${local ? 'Editing makes this plot independent of its linked copies.' : 'The plot remains vector artwork.'}</small>`,
    'Apply text', async () => {
      const data = encodePlot(plot);
      if (data === src) return;
      const key = crypto.randomUUID().replaceAll('-', '');
      const id = nextId(f.entities, 'plot');
      const operations = local ? [
        { op: 'addEntity', entity: { ...e, id, media: key } }, changeNode(n, { entity: id }, p),
      ] : [{ op: 'editEntity', id: e.id, changes: { media: key } }];
      await commit({ action: 'apply', baseRevision: revision, operations, images: { [key]: data } });
    });
  const picker = $('#modal [name=plotIndex]'), text = el('plotText');
  picker.onchange = () => {
    text.setCustomValidity('');
    text.value = plot.items[picker.value].text;
    text.focus();
    text.select();
  };
  text.oninput = () => {
    if (!text.value.trim()) {
      text.setCustomValidity('Enter a label.');
      return;
    }
    text.setCustomValidity('');
    plot.items[picker.value].text = text.value;
    picker.selectedOptions[0].textContent = text.value;
    el('plotPreview').src = plotPreview(encodePlot(plot));
  };
  picker.onchange();
}
async function addImage(file, p = panel(), point, replace, baseRevision = state.revision) {
  const vector = file && (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name));
  if (!file || !(vector || ['image/png', 'image/jpeg'].includes(file.type)))
    throw Error('Choose a PNG, JPEG or SVG plot.');
  if (file.size > 18 * 1024 * 1024) throw Error('Choose an image under 18 MB.');
  const src = vector ? importPlot(await file.text()) : await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(Error('Cannot read the file.'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
  const key = crypto.randomUUID().replaceAll('-', '');
  checkImage(key, src);
  const plot = vector && readPlot(src);
  const pixels = vector ? { w: plot.view[2], h: plot.view[3] } : await sourceSize(src);
  const metadata = { media: key, pixels: vector ? null : pixels, plotSize: vector ? pixels : null };
  const preview = vector ? `<img class="plotPreview" alt="Imported plot" src="${plotPreview(src)}">
    <small>${plot.items.filter((i) => i.type === 'text').length} editable text elements. Check the plot geometry and fonts against the original.</small>` : '';
  if (state.revision !== baseRevision) throw Error('The figure changed. Please insert again.');
  const { w, h } = pixels;
  const id = nextId([...state.figure.entities, ...allItems(p)], 'image');
  const entity = { id, label: vector ? 'Vector plot' : 'Image', shape: 'image', color: 'slate', ...metadata };
  const operations = [];
  const place = async () => {
    await commit({ action: 'apply', operations, baseRevision, images: { [key]: src } });
    choose([replace?.id || id], get(state.figure.panels, p.id));
    setTool('select');
    toast(replace ? 'Replaced this image · Check the alignment of annotations' : vector ?
      'Vector plot added · Double-click plot text to edit' :
      'Image added locally. Exported SVG includes the original image.');
  };
  if (replace) {
    const old = get(state.figure.entities, replace.entity);
    const changes = { crop: null, bar: null, keepRatio: true, ...proportional(pixels, 'w', replace.w) };
    if (linkedCopies(state.figure, replace).length > 1) {
      operations.push({ op: 'addEntity', entity: { ...old, id, ...metadata } });
      changes.entity = id;
    } else operations.push({ op: 'editEntity', id: old.id, changes: metadata });
    operations.push(changeNode(replace, changes, p));
    if (vector || old.plotSize || replace.crop || replace.bar || changes.h !== replace.h || changes.entity)
      return modal('Replace this image?',
        preview + `<p>Keep the center and the annotations. The new image will be ${changes.w} × ${changes.h} drawing units.</p>
        <small>The new file starts uncropped and uncalibrated. Linked copies keep their existing image. Check the alignment and scale after replacing.</small>`, 'Replace image', place);
    return place();
  }
  const s = Math.min(vector ? Infinity : 1, (p.width * 0.55) / w, (p.height * 0.62) / h);
  const size = proportional(pixels, 'w', s * w);
  point ??= findSpace(state.figure, p, size.w, size.h);
  const node = {
    id, entity: id, ...size,
    x: Math.round(point?.x ?? p.width / 2),
    y: Math.round(point?.y ?? p.height / 2),
    z: Math.max(0, ...p.nodes.map((o) => o.z)) + 1,
    placement: 'hidden',
  };
  operations.push({ op: 'addEntity', entity }, { op: 'addNode', panel: p.id, node });
  if (vector) return modal('Insert SVG plot', preview, 'Insert plot', place);
  await place();
}
el('photo').onchange = run(async () => {
  const file = el('photo').files[0];
  el('photo').value = '';
  if (file) await addImage(file);
});
document.addEventListener(
  'paste',
  run(async (e) => {
    if (preview || dialog.open || e.target.matches('input,textarea')) return;
    const file = e.clipboardData.files[0];
    if (file) {
      e.preventDefault();
      await addImage(file);
    }
  }),
);
function inkMove(d, pt) {
  const last = d.points.at(-1);
  if (Math.hypot(last.x - pt.x, last.y - pt.y) * scale < 1.5 || d.points.length >= 2200) return;
  d.points.push(pt);
  overlay(
    `<polyline points="${d.points.map((o) => o.x + ',' + o.y).join(' ')}" fill="none" stroke="#374a68" stroke-width="3"/>`,
    d.p,
  );
}
async function finishInk(d) {
  if (d.points.length < 2) return;
  const points = d.points,
    xs = points.map((v) => v.x),
    ys = points.map((v) => v.y),
    minX = Math.min(...xs),
    minY = Math.min(...ys);
  const w = Math.max(8, Math.max(...xs) - minX),
    h = Math.max(8, Math.max(...ys) - minY);
  const x = Math.round(minX + w / 2),
    y = Math.round(minY + h / 2);
  const trace = points
    .map(
      (pt, i) =>
        (i ? 'L' : 'M') +
        (((pt.x - x) * 100) / w).toFixed(2) +
        ' ' +
        (((pt.y - y) * 100) / h).toFixed(2),
    )
    .join('');
  const id = nextId([...state.figure.entities, ...allItems(d.p)], 'ink');
  await edit(
    [
      { op: 'addEntity', entity: { id, shape: 'ink', color: 'slate', label: 'Drawing', trace } },
      {
        op: 'addNode',
        panel: d.p.id,
        node: { id, entity: id, x, y, w, h, lineWidth: 3, stroke: '#374a68' },
      },
    ],
    d.base,
  );
  choose([id], panel());
  setTool('select');
}

function vectorColors(a, n, keys = embeddedColors(a)) {
  const map = colorMap(n.recolor);
  if (!keys.length) return '';
  return `<div class="section"><div class="row between"><strong>${a.collection ? 'Detail colors' : 'Artwork colors'}</strong><button id="revertColors" type="button" ${n.recolor ? '' : 'disabled'}>Reset</button></div>
 <div class="embedded">${keys.map((key) => `<label title="Replace ${key}"><input type="color" name="tint" data-key="${key}" aria-label="Replace ${key}" value="${map.get(key) || key}"></label>`).join('')}</div></div>`;
}
function transformSelection(d, pt, event) {
  const { box, items } = d;
  if (items.some((n) => n.locked)) throw Error('Unlock the selected objects before transforming them.');
  if (items.some((n) => n.dock && !items.some((t) => t.id === n.dock)))
    throw Error('Select the membrane too, or detach its receptors first.');
  const turn = d.kind === 'rotate';
  let a = 0,
    cx = box.x,
    cy = box.y,
    sx = 1,
    sy = 1;
  if (turn) {
    a = Math.round((Math.atan2(pt.x - box.x, box.y - pt.y) * 180) / Math.PI);
    if (event.shiftKey) a = Math.round(a / 15) * 15;
  } else {
    const dirX = d.handle.includes('e') ? 1 : d.handle.includes('w') ? -1 : 0;
    const dirY = d.handle.includes('s') ? 1 : d.handle.includes('n') ? -1 : 0;
    sx = Math.max(0.05, 1 + ((pt.x - d.basePt.x) * dirX) / box.w);
    sy = Math.max(0.05, 1 + ((pt.y - d.basePt.y) * dirY) / box.h);
    if ((dirX && dirY && !event.shiftKey) || items.some((n) => selectedEntity(n).shape === 'image' && n.keepRatio !== false))
      sx = sy = Math.abs(sx - 1) > Math.abs(sy - 1) ? sx : sy;
    cx += (box.w * (sx - 1) * dirX) / 2;
    cy += (box.h * (sy - 1) * dirY) / 2;
  }
  const ops = [];
  for (const n of items) {
    const delta = rotate((n.x - box.x) * sx, (n.y - box.y) * sy, a);
    const [w, h] = dimensions(selectedEntity(n), n);
    const changes = n.dock
      ? {}
      : { x: Math.max(0, Math.round(cx + delta.x)), y: Math.max(0, Math.round(cy + delta.y)) };
    if (turn && !n.dock) changes.rotation = (n.rotation + a) % 360;
    if (!turn) {
      changes.w = clamp(Math.round(w * sx), 8, 5000);
      changes.h = clamp(Math.round(h * sy), 8, 5000);
      if (selectedEntity(n).shape === 'image' && n.keepRatio !== false)
        Object.assign(changes, proportional(n.crop || selectedEntity(n).pixels || selectedEntity(n).plotSize || { w, h }, 'w', changes.w));
      changes.fontSize = clamp(Math.round(n.fontSize * Math.min(sx, sy)), 5, 200);
    }
    if (Object.keys(changes).length) ops.push(changeNode(n, changes));
  }
  return ops;
}

function sketchDialog() {
  const dest = panel(),
    baseRevision = state.revision,
    figure = state.figure;
  const settings = ({ source, where, direction, illustrations, continueFrom }) => ({
    source,
    panel: where === 'here' ? dest.id : undefined,
    continueFrom: where === 'here' ? continueFrom : undefined,
    vertical: direction === 'vertical',
    illustrations: Boolean(illustrations),
  });
  modal(
    'Sketch a pathway',
    `
 <label>One path per line<textarea name="source" maxlength="5000" rows="4" id="sketchLines" spellcheck="false">RAS → RAF → MEK → ERK
Inhibitor ⊣ MEK</textarea></label>
 <div class="sketchTools">
  <button type="button" data-token="→" title="Activation">→</button>
  <button type="button" data-token="⊣" title="Inhibition">⊣</button>
  <button type="button" data-token="↔" title="Reversible">↔</button>
  <button type="button" data-token="--" title="Binding">--</button>
  <select id="linkToken" aria-label="Insert a relationship">${options([['', 'More interactions…'], ...relations.map((r) => [r, typeNames[r]])], '')}</select>
 </div>
 <small>Use → or -&gt; for activation, ⊣ or -| for inhibition. Repeated names share one object within this sketch. Every part stays editable.</small>
 <div class="pair">${select(
   'where',
   'Add to',
   [
     ['figure', 'New figure'],
     ['new', 'New panel'],
     ['here', 'Current panel'],
   ],
   starter() && !explored ? 'figure' : dest.nodes.length && figure.panels.length < 16 ? 'new' : 'here',
 )}${select(
   'direction',
   'Direction',
   [
     ['horizontal', 'Left to right'],
     ['vertical', 'Top to bottom'],
   ],
   'horizontal',
 )}</div>
 <label id="continueLabel" hidden>Starting object<select name="continueFrom" disabled></select></label>
 <div id="sketchTitle" class="stack">
  ${fields('sketchTitle', 'Figure title', 'Pathway sketch', 64)}
  ${session.changed ? replaceWarning() : '<small>Starts a separate figure with only this pathway. You can undo the switch.</small>'}
 </div>
 ${checkbox('illustrations', 'Use matching cell biology drawings', false)}
 <div id="sketchPreview"></div>`,
    'Insert pathway',
    async (data) => {
      if (data.where === 'figure') {
        await commit({ action: 'load', baseRevision, figure: sketchFigure(settings(data), data.sketchTitle) });
        if (small()) main.classList.add('noLib');
        return;
      }
      const plan = planSketch(figure, settings(data));
      await edit(plan.operations, baseRevision);
      focus = plan.panel;
      zoom = 1;
      choose(data.where === 'here' ? plan.ids : [], get(state.figure.panels, plan.panel));
      if (small()) main.classList.add('noLib');
    },
  );
  const form = $('#modal form'),
    lines = el('sketchLines'),
    area = el('sketchPreview'),
    error = $('#modal .error');
  offerDownload();
  const preview = () => {
    area.innerHTML = '';
    error.textContent = '';
    try {
      const fresh = form.elements.where.value === 'figure';
      el('sketchTitle').hidden = !fresh;
      form.elements.sketchTitle.disabled = !fresh;
      $('#modal .primary').textContent = fresh ? 'Create figure' : 'Insert pathway';
      const choice = form.elements.continueFrom;
      const previous = choice.value;
      el('continueLabel').hidden = choice.disabled = true;
      const matches = form.elements.where.value === 'here'
        ? continuationOptions(figure, dest, lines.value) : [];
      if (matches.length) {
        const name = matches[0].name;
        choice.innerHTML = options([['', 'Create another ' + name], ...matches.map(({ id, x, y }) =>
          [id, 'Continue from ' + name + (matches.length > 1 ? ' · ' + x + ', ' + y : '')])], previous);
        el('continueLabel').hidden = choice.disabled = false;
      } else choice.innerHTML = '';
      const data = Object.fromEntries(new FormData(form));
      const args = settings(data);
      const plan = fresh ? null : planSketch(figure, args);
      const next = fresh ? sketchFigure(args, data.sketchTitle) : apply(figure, plan.operations);
      const img = document.createElement('img');
      img.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(render(next, null, { focus: plan?.panel }));
      img.alt = 'Preview of editable pathway';
      area.append(img);
      const info = document.createElement('small');
      info.textContent = fresh ? fileName(next.title, '.motif.json')
        : (data.where === 'here' ? 'Current panel · ' : 'New panel · ') + next.title;
      area.append(info);
      $('#modal .primary').disabled = false;
    } catch (e) {
      error.textContent = explain(e);
      $('#modal .primary').disabled = true;
    }
  };
  const insert = (token) => {
    lines.setRangeText(' ' + token + ' ', lines.selectionStart, lines.selectionEnd, 'end');
    lines.focus();
    preview();
  };
  for (const btn of form.querySelectorAll('[data-token]')) btn.onclick = () => insert(btn.dataset.token);
  el('linkToken').onchange = (event) => {
    const sel = event.target;
    if (sel.value) insert('[' + sel.value + ']');
    sel.value = '';
  };
  form.oninput = preview;
  preview();
  lines.focus();
  lines.setSelectionRange(lines.value.length, lines.value.length);
}

function clearPrint() {
  el('printPage')?.remove();
  el('printStyle')?.remove();
}
function preparePrint(spec) {
  clearPrint();
  const page = document.createElement('div');
  page.id = 'printPage';
  page.innerHTML = spec?.svg || render(state.figure);
  document.body.append(page);
  if (spec) {
    const style = document.createElement('style');
    style.id = 'printStyle';
    style.textContent = '@page {size:' + spec.width + 'mm ' + spec.height + 'mm; margin:0}';
    document.head.append(style);
  }
}
window.addEventListener('beforeprint', () => {
  if (!el('printPage')) preparePrint();
});
window.addEventListener('afterprint', clearPrint);

function proofTarget(t) {
  dialog.close();
  if (t.panel) {
    const p = get(state.figure.panels, t.panel);
    showRight();
    focus = t.panel;
    zoom = 1;
    choose(t.id ? [t.id] : [], p);
    if (!t.id) el('properties').querySelector('[name=title]')?.focus();
  } else {
    focus = null;
    zoom = 1;
    choose([]);
    showRight();
    el('properties').querySelector('[name=legend]')?.focus();
  }
}
function publicationDialog(initialScope = 'all') {
  proofDialog({
    modal, number, select, active, settings: exportSettings, edit, initialScope,
    styles: (focused) => figureStyles(focused, () => publicationDialog(focused ? 'panel' : 'all')),
    getFigure: () => state.figure,
    choose: proofTarget,
    exportFile: async (data, spec) => {
      if (['png', 'tiff'].includes(data.format)) await exportRaster(data.scope === 'panel', spec, data.format);
      else if (data.format === 'svg') download('-' + spec.width + 'mm.svg', 'image/svg+xml', spec.svg);
      else {
        dialog.close();
        preparePrint(spec);
        window.print();
      }
    },
  });
}
