// No project bytes are written until the author opts in. Keep the index small
// so opening Recent projects doesn't load every full-resolution image.
const stores = ['recent', 'projects'];
const address = () => 'motif-recovery-v1:' + location.pathname;
export const newKey = () => [...crypto.getRandomValues(new Uint8Array(16))]
  .map((n) => n.toString(16).padStart(2, '0')).join('');

export function documentState(figure, source = 'sample', restored) {
  const draft = restored?.kind === 'draft';
  return {
    sample: source === 'sample',
    saved: source === 'new' || restored?.unsaved ? null : figure,
    downloaded: restored?.downloaded,
    id: draft ? restored.id : newKey(),
    token: draft ? restored.token : null,
    savedAt: draft ? restored.updated : null,
    settings: { ...(restored?.settings || {}) },
    changed: false,
  };
}

export function changed(project, f) {
  return project.saved !== f && (!project.saved ||
    JSON.stringify(project.saved) !== JSON.stringify(f));
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(address(), 1);
    request.onupgradeneeded = () => {
      for (const store of stores) request.result.createObjectStore(store);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error('Close other copies of Motif and try again.'));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}
const failure = (message) => new Error(message + ' Use Save copy to download your project.');

export class Recovery {
  constructor() {
    this.enabled = false;
    this.pending = Promise.resolve();
    try {
      this.enabled = localStorage.getItem(address()) === 'on';
    } catch {
      this.problem = 'This browser blocks local storage. Use Save copy to keep your edits.';
    }
  }

  async database() {
    if (!this.db) {
      this.db = openDatabase();
      this.db.catch(() => { this.db = null; });
    }
    return this.db;
  }

  // All mutations run in order, including Forget after a pending draft write.
  transaction(write, use) {
    const execute = async () => {
      const db = await this.database();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(stores, write ? 'readwrite' : 'readonly');
        const result = use(tx.objectStore('recent'), tx.objectStore('projects'));
        tx.oncomplete = () => resolve(result?.());
        tx.onabort = () => reject(tx.error || Error('Recovery update interrupted.'));
      });
    };
    const next = this.pending.then(execute).catch((error) => {
      this.problem = failure(error?.name === 'QuotaExceededError'
        ? 'Browser storage is full. Your newest changes may be missing from recovery.'
        : 'Recovery storage is unavailable in this browser.').message;
      throw Error(this.problem);
    });
    this.pending = next.catch(() => {});
    return next;
  }

  async enable() {
    await this.transaction(false, (recent) => { recent.count(); });
    try {
      localStorage.setItem(address(), 'on');
    } catch {
      this.problem = failure('This browser blocks local storage.').message;
      throw Error(this.problem);
    }
    this.enabled = true;
    this.problem = '';
  }

  async disable() {
    // Stop new writes in this tab first. Only mark the preference off after
    // clearing both stores has succeeded.
    this.enabled = false;
    try {
      await this.transaction(true, (recent, projects) => {
        recent.clear();
        projects.clear();
      });
      localStorage.removeItem(address());
      this.problem = '';
    } catch {
      this.enabled = true;
      this.problem = 'Could not clear local copies. Use Save copy before clearing browser data.';
      throw Error(this.problem);
    }
  }

  watch(onDisabled) {
    window.addEventListener('storage', (e) => {
      if ((!e.key || e.key === address()) && e.newValue !== 'on') {
        this.enabled = false;
        this.problem = '';
        onDisabled();
      }
    });
  }

  async list() {
    if (!this.enabled) return [];
    const entries = await this.transaction(false, (recent) => {
      const request = recent.getAll();
      return () => request.result;
    });
    return entries.sort((a, b) => b.updated - a.updated);
  }

  async read(id) {
    const data = await this.transaction(false, (recent, projects) => {
      const record = recent.get(id), payload = projects.get(id);
      return () => record.result && { ...record.result, ...payload.result };
    });
    if (!data) throw Error('This local copy has already been removed.');
    return data;
  }

  async write(project, data, name) {
    if (!this.enabled) return;
    const checkpoint = !!name;
    const entry = {
      id: checkpoint ? newKey() : project.id,
      token: newKey(),
      kind: checkpoint ? 'checkpoint' : 'draft',
      name: name || '',
      title: data.title,
      panels: data.panels.length,
      updated: Date.now(),
      downloaded: project.downloaded,
      unsaved: project.changed,
    };
    const settings = { ...project.settings };
    const saved = await this.transaction(true, (recent, projects) => {
      if (!this.enabled || localStorage.getItem(address()) !== 'on') return;
      const current = recent.get(checkpoint ? entry.id : project.id);
      current.onsuccess = () => {
        if (!checkpoint) {
          // A different tab can have restored and edited the same project.
          // Fork a fresh draft instead of overwriting the other author's changes.
          if ((current.result?.token ?? null) !== project.token) project.id = newKey();
          entry.id = project.id;
        }
        recent.put(entry, entry.id);
        projects.put({ data, settings }, entry.id);
      };
      return () => {
        if (!checkpoint) {
          project.token = entry.token;
          project.savedAt = entry.updated;
        }
        return entry;
      };
    });
    if (saved) this.problem = '';
    return saved;
  }

  async forget(id) {
    await this.transaction(true, (recent, projects) => {
      recent.delete(id);
      projects.delete(id);
    });
  }
}
