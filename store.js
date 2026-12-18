import { imageKeys, checkImage, imageLimit } from './src/media.js';
import { signaling } from './src/templates.js';
import { validate } from './src/model.js';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { current, initial, propose, update } from './src/history.js';

function defaultLocation() {
  if (process.env.MOTIF_DB) return process.env.MOTIF_DB;
  const dir = join(homedir(), '.motif');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return join(dir, 'workspace.sqlite');
}
export function openStore(filename = defaultLocation(), seed = signaling()) {
  const db = new DatabaseSync(filename);
  db.exec(
    'PRAGMA busy_timeout=4000; CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY, data TEXT NOT NULL)',
  );
  db.prepare('INSERT OR IGNORE INTO workspace VALUES (1, ?)').run(JSON.stringify(initial(seed)));
  db.exec('CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY,data TEXT NOT NULL)');
  const readImage = db.prepare('SELECT data FROM images WHERE id=?');
  const saveImage = db.prepare('INSERT OR IGNORE INTO images VALUES (?,?)');
  const imageSize = db.prepare('SELECT length(CAST(data AS BLOB)) AS size FROM images WHERE id=?');
  const images = (f, known = new Set()) => {
    const result = {};
    for (const key of imageKeys(f)) if (!known.has(key)) result[key] = readImage.get(key)?.data;
    return result;
  };
  const read = db.prepare('SELECT data FROM workspace WHERE id=1');
  const write = db.prepare('UPDATE workspace SET data=? WHERE id=1');
  const load = () => {
    const state = JSON.parse(read.get().data);
    // Populate defaults for documents saved with an earlier version, including undo snapshots.
    for (const item of [state, ...state.undo, ...state.redo]) {
      if (
        item.figure.legend === undefined ||
        item.figure.panels.some(
          (p) =>
            (p.nodes[0]?.labelX === undefined && p.nodes.length) ||
            (p.edges[0]?.hideLabel === undefined && p.edges.length),
        )
      )
        item.figure = validate(item.figure);
    }
    return state;
  };
  db.exec('CREATE TABLE IF NOT EXISTS focus(id INTEGER PRIMARY KEY, data TEXT NOT NULL)');
  const readFocus = db.prepare('SELECT data FROM focus WHERE id=1');
  const putFocus = db.prepare('INSERT OR REPLACE INTO focus VALUES (1, ?)');
  function selection(state, target) {
    const panel = state.figure.panels.find((p) => p.id === target?.panel);
    if (!panel) return null;
    if (target.ids?.length > 1 && Array.isArray(target.ids)) {
      const ids = panel.nodes.filter((n) => target.ids.includes(n.id)).map((n) => n.id);
      if (ids.length > 1) return { panel: panel.id, id: ids[0], kind: 'multiple', ids };
    }
    if (!target.id) return { panel: panel.id, kind: 'panel' };
    const node = panel.nodes.find((n) => n.id === target.id);
    if (node) return { panel: panel.id, id: node.id, kind: 'node', entity: node.entity };
    const edge = panel.edges.find((e) => e.id === target.id);
    return edge ? { panel: panel.id, id: edge.id, kind: 'edge' } : null;
  }
  db.exec('CREATE TABLE IF NOT EXISTS suggestions(id INTEGER PRIMARY KEY, data TEXT NOT NULL)');
  const suggestion = db.prepare('SELECT data FROM suggestions WHERE id=1');
  const putSuggestion = db.prepare('INSERT INTO suggestions VALUES (1,?)');
  const clearSuggestion = db.prepare('DELETE FROM suggestions WHERE id=1');
  const pending = () => JSON.parse(suggestion.get()?.data ?? 'null');
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  function editorView(state) {
    const item = pending();
    if (!item) return { ...current(state), suggestion: null };
    const { id, title, operations, baseRevision } = item;
    let error;
    try {
      propose(state, baseRevision, operations);
    } catch (e) {
      error = e.message;
    }
    return { ...current(state), suggestion: { id, title, operations, error } };
  }
  return {
    current: () => current(load()),
    images,
    editor: () => editorView(load()),
    suggest(title, baseRevision, operations) {
      return transaction(() => {
        if (pending())
          throw Error(
            'There is already a suggestion awaiting review. Wait for the author to apply or dismiss it.',
          );
        const state = load();
        const { changes } = propose(state, baseRevision, operations);
        const id = randomUUID();
        putSuggestion.run(JSON.stringify({ id, title, baseRevision, operations }));
        return {
          id,
          changes,
          status: 'Awaiting review in the local editor. Do not apply the same changes directly.',
        };
      });
    },
    context() {
      const state = load(),
        target = JSON.parse(readFocus.get()?.data ?? 'null');
      const lastSelection = target?.generation === state.generation ? selection(state, target) : null;
      const item = pending();
      const panelKeys = state.figure.panels.map((p, i) => ({
        letter: String.fromCharCode(65 + i),
        id: p.id,
      }));
      return {
        ...current(state),
        lastSelection,
        panelKeys,
        pendingSuggestion: item && { id: item.id, title: item.title },
      };
    },
    select(target, revision) {
      const state = load();
      if (state.revision !== revision) return;
      putFocus.run(JSON.stringify({ ...selection(state, target), generation: state.generation }));
    },
    preview(baseRevision, operations) {
      const state = load();
      return { revision: state.revision, ...propose(state, baseRevision, operations) };
    },
    commit(request, source) {
      return transaction(() => {
        const head = load();
        if (request.action === 'accept' || request.action === 'dismiss') {
          const item = pending();
          if (!item || item.id !== request.id) throw Error('Suggestion is no longer pending.');
          clearSuggestion.run();
          if (request.action === 'dismiss') return editorView(head);
          request = { action: 'apply', baseRevision: item.baseRevision, operations: item.operations };
          source = 'MCP · reviewed';
        }
        const state = update(head, request, source);
        if (state.generation !== head.generation) clearSuggestion.run();
        if (source === 'Editor' && request.images) {
          for (const [id, src] of Object.entries(request.images)) {
            checkImage(id, src);
            if (!state.figure.entities.some((e) => e.shape === 'image' && e.media === id))
              throw Error('Unknown media ID');
            saveImage.run(id, src);
            if (readImage.get(id).data !== src) throw Error('Image ID conflict');
          }
        }
        let total = 0;
        for (const key of imageKeys(state.figure)) {
          const row = imageSize.get(key);
          if (!row) throw Error('Missing local image.');
          total += row.size;
        }
        if (total > imageLimit) throw Error('This demo supports about 18 MB of images per document.');
        write.run(JSON.stringify(state));
        return source === 'MCP' ? current(state) : editorView(state);
      });
    },
    close: () => db.close(),
  };
}
