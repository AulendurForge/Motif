import { esc, render } from './render.js';

const el = (id) => document.getElementById(id);
export const when = (ms) => new Date(ms).toLocaleString(undefined, {
  month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit',
});
const button = (id, title) => `<button type="button" class="outline" id="${id}">${title}</button>`;

export function recoveryDialog({ modal, storage, session, unpack, saveFile, capture, restore, changed }) {
  const again = () => recoveryDialog({ modal, storage, session, unpack, saveFile, capture, restore, changed });
  const enabled = storage.enabled;
  modal(
    'Recovery & recent projects',
    `<div id="recovery" class="stack">
      <div class="fileSummary">
        <div><strong>${session.changed ? 'Unsaved changes to your file' : 'Project file'}</strong>
        <small id="lastDownload">${session.downloaded ? 'Last download requested ' + when(session.downloaded) : 'No download requested in this project.'}</small></div>
        ${button('saveNow', 'Save copy')}
      </div>
      <div class="stack recoveryMode">
        <strong>${enabled ? 'Keep drafts in this browser' : 'Session only'}</strong>
        <small>${enabled ?
          'Edits are saved at this address on this device. Other users of this browser profile may see your projects. Keep a separate file in case browser data is cleared.' :
          'Motif keeps this session in memory. Save a file before closing. Turn on recovery only on a trusted device. Drafts include evidence notes and original images.'}</small>
        ${enabled ?
          `<div class="checkpoint"><input id="checkpoint" aria-label="Checkpoint name" placeholder="Name this revision" maxlength="64">${button('checkpointSave', 'Save checkpoint')}</div>` :
          button('enableRecovery', 'Turn on recovery')}
      </div>
      <small>Named palettes and saved assemblies have their own storage. Manage them in Edit → Lab palettes and Templates → My assemblies.</small>
      <div id="recoveryMessage" role="status" class="caution">${esc(storage.problem || '')}</div>
      ${enabled ?
        `<strong>Recent projects & checkpoints</strong><div id="recentProjects">Loading…</div>
        <button type="button" id="disableRecovery" class="danger">Forget all and switch to session only…</button>` : ''}
    </div>`,
  );
  const dialog = el('dialog'), root = el('recovery'), message = el('recoveryMessage');
  const action = (btn, fn) => {
    btn.onclick = async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      try { await fn(); }
      catch (error) { message.textContent = error.message; }
      finally {
        btn.disabled = false;
        changed();
      }
    };
  };
  action(el('saveNow'), async () => {
    await saveFile();
    if (root.isConnected) again();
  });
  if (!enabled) {
    action(el('enableRecovery'), async () => {
      await storage.enable();
      await capture();
      if (root.isConnected) again();
    });
    return;
  }
  const name = el('checkpoint'), save = el('checkpointSave');
  save.disabled = true;
  name.oninput = () => { save.disabled = !name.value.trim(); };
  name.onkeydown = (event) => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      save.click();
    }
  };
  action(save, async () => {
    await capture(name.value.trim());
    if (root.isConnected) again();
  });
  action(el('disableRecovery'), async () => {
    if (!confirm('Remove all drafts and named checkpoints for this editor from this browser? Downloaded files and the open canvas will stay intact.')) return;
    await storage.disable();
    session.savedAt = session.token = null;
    if (root.isConnected) again();
  });

  const list = el('recentProjects');
  // Lazily load only visible copies and keep their images out of the open
  // document's media cache, even if two files use the same original image ID.
  const thumbnails = new IntersectionObserver(async (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.isConnected) continue;
      thumbnails.unobserve(target);
      try {
        const entry = await storage.read(target.dataset.key);
        if (!target.isConnected) return;
        const { figure, images } = unpack(entry.data);
        const svg = render(figure, null, { images: new Map(Object.entries(images)) });
        const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
        target.onload = target.onerror = () => URL.revokeObjectURL(url);
        target.src = url;
      } catch {
        target.alt = 'Preview unavailable';
      }
    }
  }, { root: list });
  dialog.addEventListener('close', () => thumbnails.disconnect(), { once: true });
  storage.list().then((records) => {
    if (!list.isConnected) return;
    list.innerHTML = records.length ? '' : '<small>No local copies yet. Edit a figure or save a checkpoint.</small>';
    for (const entry of records) {
      const row = document.createElement('article');
      row.className = 'recentCopy';
      row.dataset.kind = entry.kind;
      row.innerHTML = `<img alt="" data-key="${esc(entry.id)}">
        <div class="copyDetails">
          <strong>${esc(entry.name || entry.title)}</strong>
          <small>${entry.name ? 'Checkpoint · ' + esc(entry.title) : 'Draft · ' + entry.panels + ' panel' + (entry.panels === 1 ? '' : 's')}</small>
          <small>${when(entry.updated)}</small>
          ${entry.downloaded ? '<small>File requested ' + when(entry.downloaded) + '</small>' : ''}
        </div>
        <div class="copyActions">
          <button type="button" class="restore outline">Restore</button>
          <button type="button" class="forget danger">Forget</button>
        </div>`;
      action(row.querySelector('.restore'), async () => {
        const copy = await storage.read(entry.id);
        if (root.isConnected) await restore(copy.data, copy);
      });
      action(row.querySelector('.forget'), async () => {
        if (!confirm('Remove “' + (entry.name || entry.title) + '” from this browser? Your open figure and downloads stay intact.')) return;
        await storage.forget(entry.id);
        if (entry.id === session.id) session.savedAt = session.token = null;
        if (root.isConnected) again();
      });
      list.append(row);
      thumbnails.observe(row.querySelector('img'));
    }
  }).catch((error) => {
    list.textContent = '';
    message.textContent = error.message;
    changed();
  });
}
