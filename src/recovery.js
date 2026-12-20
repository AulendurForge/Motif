// No project bytes are written until the author opts in. Keep the index small
// so opening Recent projects doesn't load every full-resolution image.
import { LocalRecords } from './local-records.js';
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

const failure = (message) => new Error(message + ' Use Save copy to download your project.');

export class Recovery extends LocalRecords {
  constructor() {
    super(address(), ['recent', 'projects']);
    this.enabled = false;
    try {
      this.enabled = localStorage.getItem(address()) === 'on';
    } catch {
      this.problem = 'This browser blocks local storage. Use Save copy to keep your edits.';
    }
  }

  storageError(error) {
    this.problem = failure(error?.name === 'QuotaExceededError'
      ? 'Browser storage is full. Your newest changes may be missing from recovery.'
      : 'Recovery storage is unavailable in this browser.').message;
    return Error(this.problem);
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
    return super.list();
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
}
