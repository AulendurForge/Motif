import { media } from './media.js';
import { rasterSVG } from './raster.js';
import { isPlot, plotSVG } from './plot.js';
import { illustrate } from './illustrations/index.js';
import { byId, membraneY } from './library.js';
export const palette = {
  teal: ['#a2e4db', '#217c78', '#144f4d'],
  blue: ['#b5dafb', '#367db8', '#174975'],
  violet: ['#d6c6fb', '#8058bf', '#482793'],
  gold: ['#ffdb91', '#bf8026', '#76400e'],
  coral: ['#ffbfae', '#c95747', '#822d26'],
  slate: ['#dce5ed', '#60788d', '#293f56'],
  green: ['#b9e4ad', '#53854a', '#245422'],
  pink: ['#f8bfde', '#b34c85', '#802a5a'],
  white: ['#ffffff', '#8396ab', '#263d52'],
};
export const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
export const path = (d, stroke, sw = 2, fill = 'none', attr = '') =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${sw}" fill="${fill}" ${attr}/>`;
export const circle = (x, y, r, fill, stroke = 'none', sw = 1) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const oval = (x, y, rx, ry, fill, stroke = 'none', sw = 2) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const rect = (x, y, w, h, r, fill, stroke = 'none', sw = 2) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
export const transform = (tr, s) => `<g transform="${tr}">${s}</g>`;
const at = (x, y, s) => transform(`translate(${x} ${y})`, s);
const turn = (angle, s) => transform(`rotate(${angle})`, s);
const mirror = (s) => s + transform('scale(-1 1)', s);
const colors = ['#e88677', '#629bd4', '#e3b351', '#6bc1af', '#a68bd8'];
const cloud =
  'M-44 -3C-49 -23 -22 -32 -7 -23C10 -15 14 -34 35 -22Q53 -12 42 3C52 20 21 34 4 23C-8 18 -17 34 -34 23Q-52 15 -44 -3Z';
export function dimensions(e, n = {}) {
  const def = byId.get(e.shape);
  const expanded = ['protein', 'kinase', 'factor', 'inhibitor'].includes(e.shape);
  return [
    n.w || (expanded ? Math.max(84, 20 + e.label.length * 10) : def.w),
    n.h || (expanded ? (e.shape === 'inhibitor' ? 38 : 52) : def.h),
  ];
}
export function theme(e, n) {
  const [fill, line, txt] = palette[e.color];
  return [n.fill || fill, n.stroke || line, n.textColor || txt];
}
function bilayer(shape, w, h, fill, line, sw) {
  const height = shape === 'wavy' ? h * 0.52 : h,
    count = Math.max(2, Math.min(420, Math.round(w / (height * 0.32))));
  const r = Math.min((w / count) * 0.435, height * 0.137);
  const elem =
    path(
      `M${-r * 0.47} 0v${height * 0.14}l${-r * 0.33} ${r * 0.55}l${r * 0.3} ${r * 0.81} M${r * 0.45} 0v${height * 0.15}l${r * 0.36} ${r * 0.4}l${-r * 0.25} ${r * 0.95}`,
      line,
      sw * 0.74,
    ) +
    circle(0, 0, r, fill, line, sw * 0.63) +
    circle(-r * 0.3, -r * 0.34, r * 0.29, '#ffffff');
  return repeat(count, (i) => {
    const t = (i + 0.5) / count;
    return at(
      (t - 0.5) * w,
      membraneY(shape, t, h),
      at(0, r - height * 0.5, elem) + transform(`translate(0 ${height * 0.5 - r}) scale(1 -1)`, elem),
    );
  });
}
function helix(w, h, fill, line, sw, mode) {
  const count = Math.max(1, Math.min(140, Math.round(w / (h * 1.1)))),
    L = w / count,
    a = h * 0.38;
  return at(
    -w / 2,
    0,
    repeat(count, (i) => {
      const strand = (sign) =>
        mode === 'dsdna'
          ? `M0 ${a * sign}h${L}`
          : `M0 ${a * sign}C${L * 0.36} ${a * sign} ${L * 0.64} ${-a * sign} ${L} ${-a * sign}`;
      const rows = repeat(7, (j) => {
        const m = (j + 0.5) / 7,
          x = L * m,
          y = mode === 'dsdna' ? a : a * Math.cos(m * Math.PI);
        return path(`M${x} ${-y}V${y}`, colors[(j + i) % 5], sw * 1.35);
      });
      return at(
        L * i,
        0,
        rows +
          path(strand(1), i % 2 ? line : fill, sw * 2.55) +
          path(strand(-1), i % 2 ? fill : line, sw * 2.55),
      );
    }),
  );
}
export function artwork(e, n, uid, images = media) {
  const [fill, line, fg] = theme(e, n),
    [w, h] = dimensions(e, n),
    sw = n.lineWidth ?? 2;
  const shape = e.shape,
    a = byId.get(shape);
  if (shape === 'image') {
    const src = images.get(e.media);
    if (isPlot(src)) return plotSVG(src, uid, w, h);
    if (src) return rasterSVG(src, uid, n, e.pixels, w, h);
    return (
      rect(-w / 2, -h / 2, w, h, 4, '#f3f5f9', '#8ca1b7', 1) +
      path(
        `M${-w * 0.35} ${h * 0.2} L${-w * 0.1} ${-h * 0.18} L${w * 0.1} ${h * 0.14} L${w * 0.27} ${-h * 0.05} L${w * 0.38} ${h * 0.2}Z`,
        '#8ca1b7',
        2,
        '#d6e0eb',
      )
    );
  }
  if (shape === 'ink')
    return transform(
      `scale(${w / 100} ${h / 100})`,
      path(e.trace || 'M-45 18L-21 -25L8 33L40 -22', line, (sw * 100) / Math.sqrt(w * h)),
    );
  if (a.body) {
    const [x, y, vw, vh] = a.box;
    return transform(
      `translate(${-w / 2} ${-h / 2}) scale(${w / vw} ${h / vh}) translate(${-x} ${-y})`,
      tint(a.body, n.recolor).replaceAll('ICONID', uid + 'i'),
    );
  }
  if (shape === 'text') return '';
  if (shape === 'membrane' || shape === 'wavy') return bilayer(shape, w, h, fill, line, sw);
  if (shape === 'dna' || shape === 'dsdna') return helix(w, h, fill, line, sw, shape);
  const P = (d, f = fill, s = line, l = sw) => path(d, s, l, f),
    S = (d, s = line, l = sw) => path(d, s, l);
  const C = (x, y, r, f = fill, s = line, l = sw) => circle(x, y, r, f, s, l);
  const E = (x, y, rx, ry, f = fill, s = line, l = sw) => oval(x, y, rx, ry, f, s, l);
  const R = (x, y, width, height, r, f = fill, s = line, l = sw) =>
    rect(x, y, width, height, r, f, s, l);
  const shine = (d) => path(d, 'white', 3.3, 'none', 'opacity=".72"');
  const tile = (W, H, body) => transform(`scale(${w / W} ${h / H})`, body);
  if (a.collection) {
    const body = illustrate(a, {
      w,
      h,
      fill,
      line,
      sw,
      P,
      S,
      C,
      E,
      R,
      at,
      turn,
      repeat,
      transform,
      mirror,
    });
    return tile(a.w, a.h, tint(body, n.recolor, [fill, line]));
  }
  const chain = (count, x, y, dx, dy, r) =>
    repeat(count, (i) => C(x + i * dx, y + Math.sin(i * 0.84) * dy, r, colors[i % 5], '#62718b', 1.2));
  const star = repeat(10, (i) => {
    const r = i % 2 ? 0.45 : 1,
      t = (i * Math.PI) / 5;
    return (i ? ' L' : 'M') + r * w * 0.49 * Math.sin(t) + ' ' + -r * h * 0.49 * Math.cos(t);
  });
  switch (shape) {
    case 'rect':
    case 'round':
    case 'compartment':
    case 'inhibitor':
    case 'atp':
    case 'gtp':
    case 'gdp':
      return R(
        -w / 2,
        -h / 2,
        w,
        h,
        shape === 'rect' ? 0 : shape === 'round' ? 12 : shape === 'compartment' ? 36 : h / 2,
      );
    case 'circle':
    case 'ellipse':
    case 'ion':
    case 'phosphate':
    case 'acetyl':
    case 'methyl':
    case 'positive':
    case 'negative':
      return E(0, 0, w / 2, h / 2);
    case 'ubiquitin':
    case 'hex':
      return tile(100, 100, P('M-50 0L-25 -50H25L50 0L25 50H-25Z'));
    case 'diamond':
      return tile(100, 100, P('M0 -50L50 0L0 50L-50 0Z'));
    case 'triangle':
      return tile(100, 100, P('M0 -50L50 50H-50Z'));
    case 'arrow':
      return tile(144, 60, P('M-72 -15H32V-30L72 0L32 30V15H-72Z'));
    case 'callout':
      return tile(
        170,
        95,
        P(
          'M-73 -47H73Q85 -47 85 -35V18Q85 30 73 30H-14L-40 47L-36 30H-73Q-85 30 -85 18V-35Q-85 -47 -73 -47Z',
        ),
      );
    case 'star':
      return P(star + 'Z');
    case 'cross':
      return tile(80, 80, P('M-13 -40H13V-13H40V13H13V40H-13V13H-40V-13H-13Z'));
    case 'brace':
      return tile(160, 30, S('M-80 14Q-80 0 -67 0H-15Q0 0 0 -14Q0 0 15 0H67Q80 0 80 14'));
    case 'line':
      return S(`M${-w / 2} 0h${w}`);
    case 'arc':
      return tile(112, 68, S('M-55 33C-55 -55 55 -55 55 33'));
    case 'kinase':
      return tile(
        98,
        58,
        P(cloud) + shine('M-35 -10Q-29 -23 -13 -19') + S('M14 20Q32 24 36 13', line, 2.4),
      );
    case 'protein':
      return tile(
        100,
        60,
        P(
          'M-47 -8C-45 -24 -20 -35 -2 -24C15 -16 24 -36 42 -17C57 -2 43 27 26 24C6 19 -2 34 -24 25Q-54 18 -47 -8Z',
        ) + shine('M-38 -10Q-29 -23 -17 -20'),
      );
    case 'factor':
      return tile(
        92,
        58,
        P(
          'M-40 -15Q-33 -33 -10 -22Q1 -16 11 -24C38 -35 55 0 40 16C29 31 17 23 8 20Q0 17 -14 23C-35 34 -52 8 -40 -15Z',
        ) + shine('M-32 -14Q-26 -23 -14 -17'),
      );
    case 'receptor':
      return tile(
        74,
        120,
        mirror(
          R(5, -34, 11, 71, 5) +
            P('M4 -24Q-1 -30 10 -40L18 -54C26 -65 43 -53 33 -41L22 -24Q15 -17 4 -24Z') +
            P('M5 23C-2 15 16 11 23 24Q37 44 21 53C3 60 -3 44 5 23Z') +
            shine('M14 -39L23 -51') +
            S('M12 49Q21 49 24 39'),
        ),
      );
    case 'ligand':
      return tile(
        58,
        46,
        P('M-24 -2C-37 -17 -12 -28 0 -17C18 -26 35 -12 24 0C31 18 11 25 1 17C-18 29 -32 10 -24 -2Z') +
          shine('M-19 -9Q-14 -16 -7 -12'),
      );
    case 'antibody':
      return tile(
        88,
        92,
        mirror(
          S('M6 40V-1L31 -34', line, 13) +
            S('M6 40V-1L31 -34', fill, 9) +
            S('M24 -2L40 -23', '#d78356', 8) +
            S('M26 -28L33 -37', fg, 10) +
            S('M34 -16L41 -25', '#ffb266', 8),
        ) + S('M-11 11H11M-11 20H11', fg, 1.6),
      );
    case 'dimer':
    case 'complex':
      return tile(
        116,
        75,
        at(-21, -4, transform('scale(.75 1.05)', P(cloud))) +
          at(
            22,
            7,
            transform(
              'scale(.75 .94)',
              P(cloud, shape === 'dimer' ? fill : '#b9cefc', shape === 'dimer' ? line : '#5677b3'),
            ),
          ),
      );
    case 'enzyme':
      return tile(
        86,
        80,
        P('M-40 5C-45 -27 -4 -45 11 -34L-4 -8L17 4L37 -16C53 18 18 52 -19 34Q-39 25 -40 5Z') +
          shine('M-30 0Q-28 -15 -10 -23'),
      );
    case 'helix':
      return tile(
        120,
        56,
        repeat(6, (i) =>
          at(
            -48 + i * 18,
            0,
            S('M-6 19C-14 -39 8 -28 13 18', line, 10) + S('M-6 19C-14 -39 8 -28 13 18', fill, 6),
          ),
        ),
      );
    case 'fold':
      return tile(
        112,
        89,
        [
          'M-43 12Q-50 -25 -23 -20T25 16Q47 22 42 -4',
          'M-22 31C27 23 -33 -45 11 -34S6 37 40 19',
          'M-47 21C-22 54 33 -20 9 -25S-15 33 39 28',
          'M-32 -13C-7 -60 45 -20 42 5',
        ]
          .map((d, i) => S(d, line, 11) + S(d, i % 2 ? '#f5b279' : fill, 7))
          .join(''),
      );
    case 'channel':
      return tile(
        76,
        92,
        mirror(
          P('M7 -15C15 -23 1 -39 19 -43Q43 -46 35 -19C23 3 40 21 33 36Q24 49 12 37L7 22Z') +
            shine('M19 -32Q26 -41 29 -30'),
        ),
      );
    case 'gpcr':
      return tile(
        105,
        95,
        repeat(6, (i) =>
          at(-40 + i * 13, 0, S(i % 2 ? 'M0 -26q6 -34 13 0' : 'M0 26q6 34 13 0', line, 3)),
        ) +
          repeat(7, (i) => at(-40 + i * 13, 0, R(-6, -28, 12, 56, 6, i % 2 ? fill : '#ebdefc'))) +
          S('M-40 -26Q-42 -44 -51 -40M38 27Q36 44 50 41', line, 3),
      );
    case 'pump':
      return tile(
        96,
        90,
        mirror(P('M5 20Q-1 -5 11 -24C18 -51 38 -47 44 -30Q48 -20 32 3L25 27C14 50 2 44 5 20Z')) +
          S('M0 29V-37M-5 -29L0 -37L5 -29', fg, 3),
      );
    case 'lipid':
      return tile(
        34,
        71,
        S('M-6 -18V7L-9 18L-6 31M6 -19V10L10 22L6 32', line, 4) +
          C(0, -18, 15) +
          shine('M-9 -20Q-7 -28 0 -27'),
      );
    case 'vesicle':
      return tile(
        114,
        114,
        C(0, 0, 45, '#f7fcfc', 'none') +
          repeat(22, (i) =>
            turn((i * 360) / 22, S('M-2 34V48M2 34V48', line, 1.3) + C(0, 50, 6) + C(0, 33, 4)),
          ),
      );
    case 'gprotein':
      return tile(
        120,
        76,
        at(-20, 0, transform('scale(.8 1.08)', P(cloud))) +
          E(29, -10, 27, 21, '#ffd783', '#c98d35') +
          E(37, 17, 19, 13, '#c7b6ed', '#8468bf'),
      );
    case 'rna':
      return tile(
        194,
        50,
        S('M-94 8Q-70 -27 -46 0T2 1T51 0T94 -8', line, 5) +
          repeat(19, (i) =>
            at(-89 + i * 10, -11 * Math.sin((i + 0.45) * 0.654), S('M0 -2L1 -11', colors[i % 5], 3.3)),
          ),
      );
    case 'plasmid':
      return tile(
        110,
        110,
        C(0, 0, 44, 'none', line, 4) +
          [0, 74, 168, 267]
            .map((d, i) =>
              turn(
                d,
                S('M0 -44A44 44 0 0 1 39 -20', colors[i], 10) +
                  P('M30 -20L47 -29L44 -11Z', colors[i], 'none'),
              ),
            )
            .join(''),
      );
    case 'histone':
      return tile(
        122,
        78,
        repeat(6, (i) => C(-25 + (i % 3) * 25, Math.floor(i / 3) * 23 - 10, 19)) +
          S('M-58 -6C-14 56 73 16 25 -17S-75 8 -18 20Q41 42 58 -3', '#456fa8', 4),
      );
    case 'polymerase':
      return tile(
        106,
        84,
        P('M-48 -9Q-36 -50 -6 -35Q26 -48 46 -11L36 1H-9V14H43Q30 47 -7 34Q-53 39 -48 -9Z') +
          shine('M-34 -14Q-24 -34 -11 -26'),
      );
    case 'trna':
      return tile(
        80,
        92,
        S(
          'M-5 -42V-16C-39 -40 -48 -1 -17 -3C-37 17 -8 21 -9 10V37Q0 47 9 37V10C32 25 36 0 13 -3C48 -2 34 -37 6 -15V-42',
          line,
          5,
        ) + S('M-6 38H7', '#e88a55', 6),
      );
    case 'gene':
      return tile(156, 52, P('M-77 -15H42V-25L77 0L42 25V15H-77Z'));
    case 'promoter':
      return tile(112, 62, S('M-54 22H54M-21 21V-22H37', line, 4) + P('M27 -30L50 -22L27 -12Z', line));
    case 'mrna':
      return tile(
        248,
        40,
        S('M-116 0H78', line, 3) +
          C(-115, 0, 7) +
          repeat(3, (i) => R(-94 + i * 62, -14, 44, 28, 3)) +
          chain(7, 79, 0, 6, 0, 3.2),
      );
    case 'chromosome':
      return tile(
        74,
        112,
        mirror(S('M-22 -46Q5 -2 -26 46', line, 18) + S('M-22 -46Q5 -2 -26 46', fill, 13)) + C(0, 0, 10),
      );
    case 'peptide':
      return tile(174, 45, chain(14, -78, 0, 12, 13, 7));
    case 'nucleus':
      return tile(
        192,
        150,
        E(0, 0, 94, 73) +
          E(0, 0, 88, 67, 'none', line, 1.3) +
          repeat(14, (i) =>
            C(91 * Math.cos(i * 0.449), 70 * Math.sin(i * 0.449), 4, 'white', line, 1.4),
          ),
      );
    case 'cell':
      return tile(
        170,
        142,
        P('M-77 -17C-66 -62 -12 -74 25 -61C71 -49 93 -3 74 31C46 81 -32 76 -65 40Q-89 16 -77 -17Z') +
          E(-5, -4, 35, 30, '#d5caf4', '#8569bd') +
          E(-9, -5, 12, 10, '#9f8acf', '#8569bd') +
          repeat(4, (i) => turn(i * 90 + 23, E(53, 0, 7, 14, '#ffbd9d', '#cb745d'))) +
          repeat(8, (i) => C(48 * Math.cos(i * 0.785), 47 * Math.sin(i * 0.785), 2.5, line, 'none')),
      );
    case 'mito':
      return tile(
        158,
        90,
        P('M-74 -1C-70 -38 -20 -46 14 -34Q65 -25 74 6C85 41 34 49 0 35C-23 23 -74 56 -74 -1Z') +
          S(
            'M-60 2Q-57 -18 -47 -17L-42 14Q-36 24 -31 12L-32 -24Q-21 -32 -16 -20L-15 9Q-6 23 0 -14Q6 -27 12 -12L12 16Q21 34 30 -6Q38 -16 40 6Q44 37 59 18Q64 6 54 -2',
            line,
            4,
          ),
      );
    case 'ribosome':
      return tile(
        108,
        86,
        P('M-50 -7Q-43 -47 -11 -36C20 -50 52 -16 47 -2Q44 7 30 7H-34Q-54 10 -50 -7Z') +
          P('M-43 17Q-18 9 6 15Q53 4 41 26Q26 46 -19 37Q-42 36 -43 17Z', '#8ccfbb', '#337b71'),
      );
    case 'golgi':
    case 'er':
      return tile(
        146,
        113,
        repeat(5, (i) =>
          at(
            0,
            i * 17 - 35,
            S('M-49 -7Q-31 11 1 2T49 -8', line, 15) +
              S('M-49 -7Q-31 11 1 2T49 -8', fill, 10) +
              (shape === 'er'
                ? repeat(7, (j) => C(-43 + j * 13, -6 + 5 * Math.sin(j * 0.72), 2.6, line, 'none'))
                : ''),
          ),
        ) + repeat(5, (i) => C((i % 2 ? 1 : -1) * 64, -43 + i * 20, 5 + (i % 3))),
      );
    case 'lysosome':
      return tile(
        102,
        102,
        C(0, 0, 48) +
          repeat(14, (i) =>
            C(
              (i % 2 ? 32 : 19) * Math.cos(i * 2.2),
              (i % 2 ? 32 : 19) * Math.sin(i * 2.2),
              4.5,
              colors[i % 5],
              'none',
            ),
          ),
      );
    case 'cellwall':
      return tile(
        182,
        132,
        R(-89, -63, 178, 126, 21, fill, line, 4) +
          R(-53, -38, 104, 75, 24, '#e0f1fa', '#6ca8ba') +
          C(55, -18, 23, '#d6cafa', '#896abd') +
          repeat(4, (i) => E(-52 + 34 * i, 49, 12, 6, line)),
      );
    case 'bacterium':
      return tile(
        155,
        90,
        S('M20 0Q37 -29 51 0T76 -19', line, 3) +
          R(-73, -39, 111, 78, 39) +
          S('M-54 0Q-48 -33 -22 0T16 7Q5 -26 -29 0T-54 0', '#9865b4', 3) +
          repeat(6, (i) => C(-46 + i * 12, i % 2 ? 22 : -22, 2, line, 'none')),
      );
    default:
      throw Error('Missing artwork ' + shape);
  }
}
export function detailColors(e, n) {
  const base = theme(e, n)
    .slice(0, 2)
    .map((s) => s.toLowerCase());
  const body = artwork(e, { ...n, recolor: '' }, 'details');
  return embeddedColors({ body }).filter((c) => !base.includes(c));
}
export function embeddedColors(a) {
  const counts = new Map();
  for (const match of a.body.matchAll(/(?:fill|stroke|stop-color)="(#[0-9a-f]{3}(?:[0-9a-f]{3})?)"/gi)) {
    const c = fullHex(match[1]);
    counts.set(c, (counts.get(c) || 0) + 1);
  }
  return [...counts.keys()].sort((x, y) => counts.get(y) - counts.get(x));
}
export function fullHex(c) {
  return (
    c.length === 4
      ? '#' +
        c
          .slice(1)
          .split('')
          .map((v) => v + v)
          .join('')
      : c
  ).toLowerCase();
}
export function colorMap(value = '') {
  return new Map(
    value
      .split(',')
      .filter(Boolean)
      .map((pair) => pair.split(':')),
  );
}
function tint(body, value, reserved = []) {
  if (!value) return body;
  const map = colorMap(value);
  for (const color of reserved) map.delete(color.toLowerCase());
  return body.replace(
    /(fill|stroke|stop-color)="(#[0-9a-f]{3}(?:[0-9a-f]{3})?)"/gi,
    (_, key, c) => key + '="' + (map.get(fullHex(c)) || c) + '"',
  );
}
