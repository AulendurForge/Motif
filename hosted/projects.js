import { maxBytes, maxProjects, projectId } from './shared.js';
import { Problem, reply } from './http.js';

const stale = () => new Problem(409, 'The online copy has changed. Reopen My figures and compare the latest copy before replacing it.');

export async function list(db, user) {
  if (!user) return reply({ user: null, projects: [] });
  const { results } = await db.prepare(
    'SELECT id,title,bytes,revision,updated FROM projects WHERE user_id=? ORDER BY updated DESC,id LIMIT ?',
  ).bind(user.id, maxProjects).all();
  return reply({ user, projects: results });
}

export async function project(action, db, user, data) {
  const { id, revision } = data;
  if (action === 'open') {
    const row = typeof id === 'string' && projectId.test(id) && await db.prepare(
      'SELECT content, revision FROM projects WHERE user_id=? AND id=?',
    ).bind(user.id, id).first();
    if (!row) throw new Problem(404, 'This project is missing or belongs to another account.');
    return reply({ project: JSON.parse(row.content), revision: row.revision, owner: user.id });
  }
  // Catch a change of account between opening a confirmation and submitting it.
  if (data.owner !== user.id) throw new Problem(409, 'The signed-in account has changed. Open My figures again.');
  if (id != null && (typeof id !== 'string' || !projectId.test(id) || !Number.isSafeInteger(revision))) throw stale();
  if (action === 'remove') {
    if (!id) throw stale();
    const result = await db.prepare('DELETE FROM projects WHERE user_id=? AND id=? AND revision=?')
      .bind(user.id, id, revision).run();
    if (!result.meta.changes) throw stale();
    return reply({ ok: true });
  }
  // Treat saved JSON as data. The editor performs the full document and
  // image validation on read, exactly as it does when opening a local file.
  const p = data.project;
  if (p?.version !== 1 || typeof p.title !== 'string' || !p.title.trim() || p.title.length > 64 ||
      !Array.isArray(p.entities) || !Array.isArray(p.panels) || !p.panels.length ||
      p.panels.length > 16 || p.entities.length > 1200) throw new Problem(400, 'Choose a valid Motif project.');
  const content = JSON.stringify(p), bytes = new TextEncoder().encode(content).byteLength;
  if (bytes > maxBytes) throw new Problem(413, 'This copy is over 1 MiB. Use Save copy to keep it on your device.');
  const key = id ?? crypto.randomUUID();
  if (id == null) {
    // Check the per-owner quota in the insert, even for simultaneous requests.
    const result = await db.prepare(`INSERT INTO projects(id,user_id,title,updated,bytes,content)
      SELECT ?,?,?,unixepoch(),?,? WHERE (SELECT COUNT(*) FROM projects WHERE user_id=?)<?`)
      .bind(key, user.id, p.title, bytes, content, user.id, maxProjects).run();
    if (!result.meta.changes) throw new Problem(409, 'Your online space is full. Replace a copy or remove one first.');
  } else {
    const result = await db.prepare(`UPDATE projects SET title=?,bytes=?,content=?,revision=revision+1,updated=unixepoch()
      WHERE id=? AND user_id=? AND revision=?`).bind(p.title, bytes, content, key, user.id, revision).run();
    if (!result.meta.changes) throw stale();
  }
  return reply({ id: key, revision: id == null ? 1 : revision + 1 });
}
