import { esc } from './render.js';
import { contentPreview } from './arrange.js';
import { when } from './recovery-dialog.js';
import { assemblyData } from './shelf.js';
import { imageKeys } from './media.js';

const el = (id) => document.getElementById(id);
const count = (n, label) => n + ' ' + label + (n === 1 ? '' : 's');
const summary = (nodes, edges, images) => count(nodes, 'object') + ' · ' + count(edges, 'connection') +
  (images ? ' · ' + count(images, 'image') : '');

async function miniature(image) {
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 176;
  const scale = Math.min(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
  const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
  canvas.getContext('2d').drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  return canvas.toDataURL('image/png');
}

export function saveAssemblyDialog({ part, images, storage, modal, checkbox, browse }) {
  const p = part.panels[0], originals = imageKeys(part).length;
  const sources = p.edges.reduce((n, e) => n + (e.sources?.length || 0), 0);
  const preview = contentPreview(part, p, null, images);
  modal('Save to my assemblies',
    `<div class="sharePreview"><img id="shelfPreview" alt="Selection preview"></div>
    <small>${summary(p.nodes.length, p.edges.length, originals)}</small>
    <label>Assembly name<input name="assemblyName" placeholder="Name this assembly" maxlength="64" required></label>
    ${sources ? checkbox('includeSources', 'Include ' + count(sources, 'reference') + ' and descriptions', false) : ''}
    ${originals ? '<small class="caution">Includes original images with cropped areas, metadata and imported plot data. Check them before saving.</small>' : ''}
    <small>Saves these objects and their internal links in this browser, separately from recovery. Working notes stay out. Other people using this browser profile may see the assembly.</small>`,
    'Save in browser', async ({ assemblyName, includeSources }) => {
      const root = el('shelfPreview');
      const button = el('modal').querySelector('.primary');
      if (button.disabled) return;
      button.disabled = true;
      try {
        const data = assemblyData(part, assemblyName, !!includeSources, (key) => images.get(key));
        const thumbnail = await miniature(root);
        if (!root.isConnected) return;
        const saved = await storage.save(data, thumbnail);
        if (root.isConnected) browse(saved);
      } finally { button.disabled = false; }
    });
  const image = el('shelfPreview');
  const url = URL.createObjectURL(new Blob([preview], { type: 'image/svg+xml' }));
  image.onload = image.onerror = () => URL.revokeObjectURL(url);
  image.src = url;
}

export function shelfDialog({ modal, storage, save, insert, download, read, saved }) {
  modal('My assemblies',
    `<div id="assemblyShelf" class="stack">
      <div class="checkpoint">
        <input type="search" id="shelfSearch" placeholder="Search names or object labels" aria-label="Search my assemblies">
        <button type="button" class="outline" id="shelfSave" ${save ? '' : 'disabled'}>Save selection…</button>
      </div>
      <small>${save ? '' : 'Select objects to save a new assembly. '}This shelf belongs to this browser profile. Download a copy before clearing browser data.</small>
      <div role="status" id="shelfNotice">${saved ? 'Saved “' + esc(saved.name) + '”.' : ''}</div>
      <div id="shelfList">Loading…</div>
    </div>`);
  const root = el('assemblyShelf'), search = el('shelfSearch'), list = el('shelfList');
  const error = root.closest('form').querySelector('.error');
  const notice = el('shelfNotice');
  if (save) el('shelfSave').onclick = save;
  let records = [];
  const draw = () => {
    list.replaceChildren();
    const words = search.value.toLowerCase().trim().split(/\s+/);
    for (const item of records) {
      const text = (item.name + ' ' + item.labels).toLowerCase();
      if (!words.every((word) => text.includes(word))) continue;
      const row = document.createElement('article');
      row.className = 'recentCopy';
      row.innerHTML = `<img alt="">
        <div class="copyDetails">
          <strong>${esc(item.name)}</strong>
          <small>${esc(summary(item.nodes, item.edges, item.images))}</small>
          <small>${esc(when(item.updated))}</small>
          <button type="button" class="shelfDownload">Download</button>
          <button type="button" class="shelfRemove danger">Remove</button>
        </div>
        <button type="button" class="shelfInsert outline">Insert</button>`;
      if (/^data:image\/png;base64,[a-z0-9+/]+=*$/i.test(item.thumbnail))
        row.querySelector('img').src = item.thumbnail;
      const action = (selector, fn) => {
        const button = row.querySelector(selector);
        button.onclick = async () => {
          if (button.disabled) return;
          button.disabled = true;
          error.textContent = notice.textContent = '';
          try { await fn(); }
          catch (e) { error.textContent = e.message; }
          finally { button.disabled = false; }
        };
      };
      const open = async () => read((await storage.read(item.id)).data);
      action('.shelfInsert', async () => {
        const doc = await open();
        if (!root.isConnected) return;
        await insert(doc);
        if (root.isConnected) el('dialog').close();
      });
      action('.shelfDownload', async () => {
        const { figure, images } = await open();
        if (!root.isConnected) return;
        download('.motif.json', 'application/json',
          JSON.stringify({ ...figure, ...(Object.keys(images).length ? { images } : {}) }, null, 2), figure.title);
      });
      action('.shelfRemove', async () => {
        if (!confirm('Remove “' + item.name + '” from this browser? Existing figures and downloads will stay intact.')) return;
        await storage.forget(item.id);
        records = records.filter((entry) => entry.id !== item.id);
        draw();
        notice.textContent = 'Removed “' + item.name + '” from the shelf.';
      });
      list.append(row);
    }
    if (!list.childElementCount)
      list.textContent = records.length ? 'No assemblies match this search.' : 'No saved assemblies yet.';
  };
  search.oninput = draw;
  search.onkeydown = (event) => { if (event.key === 'Enter') event.preventDefault(); };
  search.focus();
  storage.list().then((entries) => {
    if (!root.isConnected) return;
    records = entries;
    draw();
  }).catch((e) => {
    list.textContent = '';
    error.textContent = e.message;
  });
}
