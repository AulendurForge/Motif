// The printed key is a normal Motif document. Its 50 illustrations are
// independent vector objects with live labels and stable catalog IDs.
import { blank } from '../src/templates.js';
import { byId } from '../src/library.js';
import { validate } from '../src/model.js';
import { cellBiology } from '../src/illustrations/catalog.js';
import { artwork, esc } from '../src/art.js';

// Standalone, transparent vectors for slide decks and other drawing editors.
// Keep scientific names in accessible metadata, separate from the artwork.
export function individualSVG(a) {
  const { w, h, id, color, label, name, description } = a;
  const body = artwork({ shape: id, color, label }, { w, h }, 'icon');
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w + 6}" height="${h + 6}" viewBox="${-w / 2 - 3} ${-h / 2 - 3} ${w + 6} ${h + 6}" stroke-linecap="round" stroke-linejoin="round">`,
    `<title>${esc(name)}</title><desc>${esc(description)}</desc>`,
    '<metadata>Motif original figure artwork · Aulendur LLC · CC0-1.0</metadata>',
    body,
    '</svg>',
    '',
  ].join('\n');
}

export function cellBiologyFigure() {
  const f = blank('Cell biology · 50 Motif illustrations', 1500, 2121);
  const p = f.panels[0];
  const teal = '#126964',
    ink = '#17374d',
    muted = '#536d81';
  function place(id, shape, label, x, y, w, h, props) {
    f.entities.push({ id, shape, label, color: byId.get(shape).color });
    p.nodes.push({ id, entity: id, x, y, w, h, ...props });
  }
  function text(id, label, x, y, w, fontSize, textColor, align = 'left', bold = true) {
    place(id, 'text', label, x, y, w, fontSize + 6, { fontSize, textColor, align, bold, z: -1 });
  }
  function rule(y, stroke, lineWidth = 1) {
    place('rule' + y, 'line', 'Divider', 750, y, 1392, 8, { lineWidth, stroke, z: -2 });
  }
  text('title', 'Cell biology', 340, 88, 580, 62, ink);
  text('editor', 'MOTIF    /    AULENDUR', 1210, 63, 480, 21, teal, 'right');
  text('count', '50 editable illustrations', 1210, 105, 480, 28, ink, 'right', false);
  rule(151, teal, 3);
  for (const a of cellBiology) {
    const i = a.priority - 1,
      col = i % 5,
      row = Math.floor(i / 5);
    const x = 190 + col * 280,
      top = 162 + row * 182;
    const s = Math.min(186 / a.w, 109 / a.h);
    const w = Math.round(a.w * s),
      h = Math.round(a.h * s);
    text(
      'number' + i,
      String(a.priority).padStart(2, '0'),
      x - 112,
      top + 28,
      48,
      18,
      muted,
      'center',
      false,
    );
    place(a.id, a.id, a.name, x, top + 73, w, h, {
      placement: 'bottom',
      labelY: Math.round(58 - h / 2),
      fontSize: a.name.length > 21 ? 18 : 20,
      textColor: ink,
      bold: true,
    });
    if (col === 0 && row > 0) rule(top - 1, '#cddce1');
  }
  rule(1989, teal, 3);
  text('source', 'Original figure artwork  ·  CC0 1.0', 400, 2046, 700, 22, teal);
  text('footer', 'Schematic illustrations  ·  Not to scale', 1098, 2046, 704, 22, muted, 'right', false);
  return validate(f);
}
