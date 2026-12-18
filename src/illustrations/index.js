// Native vector drawings share the editor's paint settings and SVG helpers.
// Each illustration is centered on its catalog dimensions. No font, ID or
// external resource is needed to render any part of an illustration.
import { turnover } from './turnover.js';
import { membranes } from './membranes.js';
import { proteins } from './proteins.js';
import { fibers } from './fibers.js';
import { mechanisms } from './mechanisms.js';

const drawings = { ...turnover, ...membranes, ...proteins, ...fibers, ...mechanisms };

// Tones follow the edited palette. The other inks can be changed individually.
function mix(a, b, amount) {
  if (a === 'none' || b === 'none') return a;
  return (
    '#' +
    [1, 3, 5]
      .map((i) => {
        const n = parseInt(a.slice(i, i + 2), 16),
          m = parseInt(b.slice(i, i + 2), 16);
        return Math.round(n + (m - n) * amount)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}

export function illustrate(a, pen) {
  const draw = drawings[a.id];
  if (!draw) throw Error('Missing illustration ' + a.id);
  const { fill, line, sw, S, transform, at, turn } = pen;
  // Apply the same "No fill" and "No outline" settings to accent shapes
  // as to the main silhouette. Free strokes (e.g. filament cores) are ink.
  const surface = (fn, firstPaint) => {
    if (fill !== 'none' && line !== 'none' && sw) return fn;
    return (...args) => {
      if (fill === 'none') args[firstPaint] = 'none';
      if (line === 'none' || !sw) args[firstPaint + 1] = 'none';
      return fn(...args);
    };
  };
  const scale = (v, child) => transform('scale(' + v + ')', child);
  // A curved filament or membrane, edged on both sides.
  const band = (d, width, f = fill, s = line, l = sw) =>
    (line === 'none' || !sw ? '' : S(d, s, width + 2 * l)) + (fill === 'none' ? '' : S(d, f, width));
  const p = {
    ...pen,
    band,
    scale,
    P: surface(pen.P, 1),
    C: surface(pen.C, 3),
    E: surface(pen.E, 4),
    R: surface(pen.R, 5),
    place: (x, y, angle, body) => at(x, y, turn(angle, body)),
    pale: mix(fill, '#ffffff', 0.76),
    light: mix(fill, '#ffffff', 0.46),
    deep: mix(fill, line, 0.36),
    fine: sw * 0.72,
    glint: (d, width = 3) => S(d, '#ffffff', width),
    // Extend repeat patterns when the user drags a side handle. Bound the
    // number of subunits even for extreme dimensions or imported documents.
    count: (base, min = 2, max = 80) =>
      Math.max(min, Math.min(max, Math.round((base * (pen.w / pen.h)) / (a.w / a.h)))),
  };
  return draw(p);
}
