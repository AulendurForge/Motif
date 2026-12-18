// Filaments are assembled at the requested aspect ratio. Axial repeats
// change with width so adding length does not stretch individual subunits.
const round = (n) => Math.round(n * 100) / 100;

function filament(p, width, height, n) {
  const { P, S, at, line, light, deep, fill, fine, transform } = p;
  const r = height * 0.257,
    step = width / (n + 1.1);
  const period = 13;
  const strand = Array.from({ length: n }, (_, i) => {
    const phase = i * Math.PI * (1 + 1 / period) + 0.28;
    return {
      x: round((i - (n - 1) / 2) * step),
      y: round(height * 0.222 * Math.cos(phase)),
      z: Math.sin(phase),
    };
  });
  const scale = round(r / 10),
    ratio = step / 11;
  const unit = (color) =>
    P('M-9 -1C-10 -7 -4 -11 1 -9C6 -10 10 -5 10 0C12 6 5 11 0 9C-8 11 -13 5 -9 -1Z', color, line, fine) +
    S('M-5 -3Q-4 -6 0 -6', '#ffffff', 2.3);
  return strand
    .sort((a, b) => a.z - b.z)
    .map(({ x, y, z }) =>
      at(
        x,
        y,
        transform(
          'scale(' + ratio.toFixed(4) + ' ' + scale + ')',
          unit(z < -0.12 ? deep : z > 0.65 ? light : fill),
        ),
      ),
    )
    .join('');
}

function branchPoint(p) {
  const { P, C, glint, light, fine, deep } = p;
  return (
    P('M-11 -8Q-16 -32 -3 -37C17 -47 31 -28 25 -14Q18 -4 11 -4Z', '#ffd792', '#b17829') +
    P('M-47 1Q-50 -21 -29 -26Q-13 -31 -8 -13L-4 -1Q-13 16 -33 15Z', light) +
    P('M15 1C14 -18 40 -26 47 -8Q55 13 36 17Q21 19 15 1Z', light) +
    P('M-18 7Q-4 -3 10 3Q20 13 14 28L-2 38Q-21 35 -19 19Z', deep) +
    P('M-40 18Q-36 6 -25 6L-11 17Q-10 35 -29 32Q-37 31 -40 18Z') +
    P('M12 19Q13 9 29 6Q49 18 34 30Q14 37 12 19Z') +
    C(0, -5, 16, '#ffedbf', '#b17829', fine) +
    glint('M-38 -8Q-36 -16 -26 -17M-3 -26Q1 -33 9 -31M-6 -10Q-4 -14 2 -14')
  );
}

// A two-strand coiled stalk. Both overpasses follow the same winding.
function stalk(p, n, pitch, span = 5) {
  const { band, at, repeat, deep, light, line, fine } = p;
  const curve = (x) => 'M0 0Q' + x * 2 + ' ' + pitch / 2 + ' 0 ' + pitch;
  return repeat(n, (i) =>
    at(0, pitch * i, band(curve(-span), 5, deep, line, fine) + band(curve(span), 5, light, line, fine)),
  );
}

export const fibers = {
  'f-actin': (p) => filament(p, 222, 39, p.count(18, 4, 152)),

  'g-actin'(p) {
    const { P, S, glint, light, deep, line, fine } = p;
    return (
      P(
        'M-23 -7Q-34 -27 -20 -33C-2 -39 4 -30 5 -13L8 -1L21 -21Q29 -33 36 -15L33 4Q41 19 21 25Q13 39 1 31Q-17 42 -24 25Q-40 21 -35 4Q-34 -6 -23 -7Z',
      ) +
      P('M-23 -7Q-12 -4 3 -20L6 -6L-5 6Z', deep, 'none') +
      P('M-27 9C-22 -2 3 -4 8 10Q17 29 0 32Q-19 38 -24 25Z', light, line, fine) +
      S('M11 9Q20 2 33 4M-23 -7L-18 4', line, fine) +
      p.place(11, -11, 27, p.R(-4, -13, 8, 23, 4, '#ffdf91', '#b17a2f', fine)) +
      glint('M-21 -19Q-22 -27 -13 -27M-16 14Q-10 8 -4 10')
    );
  },

  'branched-actin'(p) {
    const { at, turn, scale } = p;
    return (
      at(0, 46, filament(p, 207, 33, 21)) +
      at(-32, 31, turn(-70, at(50, 0, filament(p, 93, 33, 9)))) +
      at(
        -30,
        29,
        turn(
          -13,
          scale(
            0.41,
            branchPoint({
              ...p,
              fill: '#d4c2f7',
              light: '#eae3ff',
              line: '#7453af',
              deep: '#a88bd6',
              P: (d, f = '#d4c2f7', s = '#7453af', w = p.sw) => p.P(d, f, s, w),
            }),
          ),
        ),
      )
    );
  },

  'actin-bundle'(p) {
    const { repeat, at, turn, band, fine } = p;
    const strands = filament(p, 222, 28, p.count(25, 5, 144));
    const links = p.count(6, 1, 42);
    return (
      repeat(links, (i) =>
        at(
          -110 + ((i + 0.5) * 220) / links,
          0,
          turn(i % 2 ? 8 : -8, band('M0 -35V35', 5, '#9cd8ca', '#338379', fine)),
        ),
      ) + repeat(3, (i) => at(0, 36 * (i - 1), strands))
    );
  },

  'arp2-3': branchPoint,

  microtubule(p) {
    const { P, S, E, C, at, repeat, transform, light, deep, line, fill, pale, fine } = p;
    const length = 190,
      n = 2 * p.count(5, 1, 34),
      dx = length / n;
    const subunit = (f) =>
      P('M-9 -3Q-9 -6 -5 -6H6Q10 -6 10 0Q10 6 5 6H-5Q-10 6 -10 1Z', f, line, fine * 0.85) +
      S('M-5 -3H3', '#ffffff', 1.45);
    const rows = [
      [-24, 0, 0.67],
      [-14, 5, 1],
      [-1, 1, 1.1],
      [12, 6, 1],
      [23, 0, 0.68],
    ];
    return (
      E(-94, 0, 16, 28, deep) +
      rows
        .map(([y, offset, sy], j) =>
          at(
            -102 + offset,
            y,
            repeat(n, (i) =>
              at(
                round((i + 0.5) * dx),
                0,
                transform(
                  'scale(' + round(dx / 19) + ' ' + sy + ')',
                  subunit(i % 2 ? (j === 4 ? deep : fill) : light),
                ),
              ),
            ),
          ),
        )
        .join('') +
      E(94, 0, 17, 30, light) +
      E(94, 0, 9.5, 20, deep, line, fine) +
      E(97, 0, 6.6, 16, pale, 'none') +
      repeat(13, (i) => {
        const t = (2 * Math.PI * i) / 13;
        return at(
          round(94 + 13 * Math.cos(t)),
          round(25.2 * Math.sin(t)),
          C(0, 0, 2.9, fill, line, fine * 0.72),
        );
      })
    );
  },

  tubulin(p) {
    const { P, S, light, line, glint, fine } = p;
    return (
      P(
        'M-50 7Q-57 -6 -46 -17C-45 -28 -27 -35 -17 -24Q-2 -29 6 -11L8 13Q-1 31 -18 26Q-27 33 -39 23Q-53 23 -50 7Z',
        light,
      ) +
      P(
        'M-1 -3C-10 -17 8 -31 21 -26Q44 -29 46 -12Q58 -6 51 8Q54 23 38 24Q24 34 14 24C-2 27 -11 6 -1 -3Z',
      ) +
      S('M-41 0Q-31 12 -15 3M13 6Q29 -6 40 5', line, fine) +
      glint('M-39 -14Q-32 -24 -23 -19M10 -14Q17 -22 26 -19')
    );
  },

  cofilin(p) {
    const { P, S, band, line, light, glint, fine } = p;
    return (
      P(
        'M-40 -4C-38 -23 -19 -34 0 -28Q23 -35 35 -14Q48 1 33 16Q19 32 5 29L-8 21Q20 13 16 -1Q13 -12 -2 -4L-20 11Q-43 22 -40 -4Z',
      ) +
      band('M-31 -5Q-18 -21 -4 -17', 6, light, line, fine) +
      S('M25 -11Q37 8 16 18', line, fine) +
      glint('M4 -21L12 -22M-29 4L-24 4')
    );
  },

  kinesin(p) {
    const { P, S, at, mirror, band, line, light, fine, glint } = p;
    return (
      mirror(
        band('M3 25L32 50', 5) +
          band('M3 -48L19 -59L32 -58', 5) +
          P('M19 -58C17 -78 47 -75 46 -59Q40 -42 19 -58Z', light) +
          glint('M26 -63L31 -66', 2),
      ) +
      at(0, -50, stalk(p, 5, 15)) +
      at(
        -29,
        54,
        P('M-19 -1Q-17 -19 2 -15Q21 -14 18 6L13 17H-10Q-23 16 -19 -1Z') +
          S('M-9 12H10', line, fine) +
          glint('M-10 -4Q-9 -10 0 -9'),
      ) +
      at(
        29,
        55,
        P('M-19 5Q-26 -11 -9 -15Q9 -21 17 -6Q28 14 8 16H-12Z', light) +
          S('M-10 11H10', line, fine) +
          glint('M-11 -6Q-6 -12 2 -10'),
      )
    );
  },

  dynein(p) {
    const { C, R, at, turn, mirror, repeat, band, line, light, deep, fine, glint } = p;
    const motor =
      C(0, 0, 23, light) +
      C(0, 0, 10, deep) +
      repeat(6, (i) =>
        turn(i * 60, at(0, -16, R(-7, -7, 14, 14, 5, i % 2 ? light : p.fill, line, fine))),
      ) +
      C(0, 0, 5, '#ffffff', line, fine);
    return (
      mirror(
        band('M6 -61Q28 -55 20 -32L30 -14', 11) +
          band('M26 10L55 59', 6) +
          at(56, 62, R(-12, -6, 24, 13, 6, light)) +
          at(28, 1, motor) +
          band('M12 -29L10 -12L39 9', 4, deep, line, fine) +
          C(10, -33, 8, '#a5d8ce', '#41877d', fine),
      ) +
      R(-20, -70, 40, 18, 9) +
      glint('M-11 -64H3')
    );
  },

  'myosin-v'(p) {
    const { P, S, R, at, turn, mirror, repeat, band, line, fine, glint } = p;
    return (
      mirror(
        band('M0 -47Q9 -51 15 -54', 6) +
          P('M7 -59C14 -77 38 -74 36 -60Q36 -39 19 -43Q6 -42 7 -59Z') +
          glint('M16 -59Q20 -65 26 -64') +
          turn(
            31,
            at(
              1,
              -6,
              band('M0 -2V64', 6) +
                repeat(6, (i) =>
                  at(
                    0,
                    i * 10,
                    turn(-21, R(-8, -4, 16, 8, 4, i % 2 ? '#aae5d7' : '#d2f4e8', '#397e77', fine)),
                  ),
                ),
            ),
          ) +
          at(
            -36,
            55,
            P('M-20 1Q-21 -16 -5 -16L10 -9Q25 -9 21 5Q20 18 3 16H-10Q-22 14 -20 1Z') +
              S('M-11 11H11', line, fine) +
              glint('M-12 -5Q-10 -11 -3 -9'),
          ),
      ) + at(0, -45, stalk(p, 3, 13))
    );
  },

  'intermediate-filament'(p) {
    const { at, repeat, transform, band, fill, deep, light, line, fine } = p;
    const n = p.count(5, 1, 38);
    const wave = 'M0 -11' + repeat(n, (i) => (i % 2 ? 'c20 0 22 -22 42 -22' : 'c20 0 22 22 42 22'));
    const strand = (d, a, b) =>
      at(0, -3.5, band(d, 6, a, line, fine)) + at(0, 3.5, band(d, 6, b, line, fine));
    const invert = (body) => transform('scale(1 -1)', body);
    return transform(
      'translate(-105 0) scale(' + 5 / n + ' 1)',
      strand(wave, light, fill) +
        invert(strand(wave, deep, fill)) +
        repeat(Math.ceil(n / 2), (i) =>
          at(84 * i, 0, strand('M5 -10.5C20 -8 22 8 37 10.5', light, fill)),
        ),
    );
  },
};
