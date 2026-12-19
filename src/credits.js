import { byId, sourceRoot } from './library.js';

// Use positions in the document, as internal IDs may contain draft names.
export function creditRecord(figure, version) {
  const external = new Map(),
    native = new Set(),
    imports = [];
  const entities = new Map(figure.entities.map((e) => [e.id, e]));
  for (const [index, p] of figure.panels.entries()) {
    for (const [position, n] of p.nodes.entries()) {
      const e = entities.get(n.entity),
        a = byId.get(e.shape);
      if (e.shape === 'image')
        imports.push('Panel ' + String.fromCharCode(65 + index) + ' · object ' + (position + 1));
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
