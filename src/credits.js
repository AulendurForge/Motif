import { byId, sourceRoot } from './library.js';

// The downloaded record contains public sources and object IDs. Leave research
// notes and the names or pixels of imported files in the project.
export function creditRecord(figure, version) {
  const external = new Map(),
    native = new Set(),
    imports = [];
  const entities = new Map(figure.entities.map((e) => [e.id, e]));
  for (const p of figure.panels) {
    for (const n of p.nodes) {
      const e = entities.get(n.entity),
        a = byId.get(e.shape);
      if (e.shape === 'image') imports.push('Panel ' + p.id + ' · object ' + n.id);
      else if (a.source) external.set(a.id, a);
      else if (e.shape !== 'ink') native.add(a.name);
    }
  }
  const lines = [
    'Created with Motif ' + version + ' by Aulendur',
    'https://github.com/AulendurForge/Motif',
    'Motif’s original figure artwork and examples are dedicated under CC0 1.0.',
    'https://creativecommons.org/publicdomain/zero/1.0/',
  ];
  if (native.size) lines.push('', 'Motif symbols and shapes', [...native].sort().join(', '));
  if (external.size) {
    lines.push('', 'Illustrations from Bioicons · listed as CC0 1.0');
    for (const a of external.values()) lines.push('', a.name + ' — ' + a.author, sourceRoot + a.source);
    lines.push(
      '',
      'Motif normalizes the SVG markup. Artwork may also have been styled or transformed in the editor.',
    );
  }
  if (imports.length)
    lines.push(
      '',
      'Imported images · confirm the source and permissions for each placement',
      ...imports,
    );
  lines.push(
    '',
    'The artwork terms do not cover your own additions or imported material. Check relevant journal and institutional guidance.',
  );
  return {
    text: lines.join('\n') + '\n',
    imported: imports.length,
    external: external.size,
    native: native.size,
  };
}
