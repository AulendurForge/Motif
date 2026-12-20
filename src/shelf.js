import { LocalRecords } from './local-records.js';
import { sharedProject } from './sharing.js';
import { sourceKey } from './citations.js';
import { displayed } from './model.js';

// Start from selectionProject, never the full workspace. Use the same visible
// label filtering and fresh identities as the editable coauthor copy.
export function assemblyData(part, name, includeSources, readImage) {
  const title = name.trim();
  if (!title || title.length > 64 || /[\x00-\x1f\x7f]/.test(title)) throw Error('Enter a name of 1–64 characters.');
  const p = part.panels[0];
  if (part.panels.length !== 1 || !p.nodes.length) throw Error('Choose objects on one panel.');
  const references = new Set();
  if (includeSources) for (const [j, edge] of p.edges.entries())
    edge.sources?.forEach((_, k) => references.add(sourceKey(0, j, k)));
  return sharedProject(part, { title, references, includeImages: true }, readImage);
}

export function assemblyInfo(data) {
  const p = data.panels[0];
  const labels = p.nodes.filter((n) => n.placement !== 'hidden')
    .map((n) => displayed(data.entities, n).label);
  return {
    name: data.title,
    labels: [...new Set(labels.filter(Boolean))].join(' '),
    nodes: p.nodes.length, edges: p.edges.length, images: Object.keys(data.images || {}).length,
  };
}

export class AssemblyShelf extends LocalRecords {
  constructor() {
    super('motif-shelf-v1:' + location.pathname, ['index', 'assemblies']);
  }
  storageError(error) {
    return Error((error?.name === 'QuotaExceededError' ? 'Browser storage is full.' :
      'This browser cannot access the assembly shelf.') + ' Use File → Save selection to keep a separate file.');
  }
  async save(data, thumbnail) {
    const id = crypto.randomUUID();
    const entry = { id, ...assemblyInfo(data), thumbnail, updated: Date.now() };
    await this.transaction(true, (index, files) => {
      index.add(entry, id);
      files.add({ data }, id);
    });
    return entry;
  }
}
