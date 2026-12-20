// Keep metadata and file contents in separate stores, updated atomically.
// Drafts and personal assemblies use different databases and retention choices.
export class LocalRecords {
  constructor(name, stores) {
    this.name = name;
    this.stores = stores;
    this.pending = Promise.resolve();
  }

  database() {
    if (!this.db) {
      this.db = new Promise((resolve, reject) => {
        const request = indexedDB.open(this.name, 1);
        let blocked = false;
        request.onupgradeneeded = () => {
          for (const store of this.stores) request.result.createObjectStore(store);
        };
        request.onerror = () => reject(request.error);
        request.onblocked = () => {
          blocked = true;
          reject(Error('Close other copies of Motif and try again.'));
        };
        request.onsuccess = () => {
          const db = request.result;
          if (blocked) return db.close();
          db.onversionchange = () => { db.close(); this.db = null; };
          db.onclose = () => { this.db = null; };
          resolve(db);
        };
      });
      this.db.catch(() => { this.db = null; });
    }
    return this.db;
  }

  // Preserve action order even if the initial open takes a while. Forget
  // must take effect after any earlier save, including a pending draft.
  transaction(write, use) {
    const execute = async () => {
      const db = await this.database();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(this.stores, write ? 'readwrite' : 'readonly');
        tx.onabort = () => reject(tx.error || Error('Storage update interrupted.'));
        try {
          const result = use(...this.stores.map((name) => tx.objectStore(name)));
          tx.oncomplete = () => resolve(result?.());
        } catch (error) {
          tx.abort();
          reject(error);
        }
      });
    };
    const result = this.pending.then(execute).catch((error) => {
      throw this.storageError(error);
    });
    this.pending = result.catch(() => {});
    return result;
  }

  async list() {
    const entries = await this.transaction(false, (index) => {
      const request = index.getAll();
      return () => request.result;
    });
    return entries.sort((a, b) => b.updated - a.updated);
  }

  async read(id) {
    const data = await this.transaction(false, (index, files) => {
      const record = index.get(id), payload = files.get(id);
      return () => record.result && payload.result && { ...record.result, ...payload.result };
    });
    if (!data) throw Error('This local copy has already been removed.');
    return data;
  }

  async forget(id) {
    await this.transaction(true, (index, files) => {
      index.delete(id);
      files.delete(id);
    });
  }
}
