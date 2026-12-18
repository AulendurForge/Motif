// Cross sections. One outlined ribbon denotes one membrane. The white
// interval between the autophagosome ribbons is the intermembrane space.
function envelope({ C, S, light, pale, line, fine, sw, turn, repeat }, r = 68) {
  return (
    C(0, 0, r) +
    C(0, 0, r - 6, '#ffffff', line, fine) +
    C(0, 0, r - 13, light) +
    C(0, 0, r - 19, pale, line, fine) +
    repeat(24, (i) => turn(i * 15, S('M0 -' + (r - 1.4) + 'v3.1', line, sw * 0.55))) +
    S('M-44 -24Q-36 -42 -17 -47', '#ffffff', 1.8)
  );
}

function cargo({ P, S, C, at, turn, sw, fine }) {
  return (
    P(
      'M-36 -12C-38 -26 -27 -33 -16 -28C-5 -35 9 -22 2 -13C8 -3 -10 9 -20 1C-32 9 -40 -3 -36 -12Z',
      '#ffc1ab',
      '#b75247',
      fine,
    ) +
    S('M-29 -17Q-10 -36 -6 -14Q-8 -5 -17 -13Q-21 -16 -27 -8', '#b75247', sw) +
    at(
      14,
      15,
      turn(
        -36,
        P('M-20 0Q-19 -13 -3 -12Q21 -17 22 0Q19 13 5 11Q-21 15 -20 0Z', '#ffda8a', '#b47524', fine) +
          S('M-13 -2Q-9 -9 -6 -2T2 -1T11 -1', '#b47524', sw),
      ),
    ) +
    C(23, -18, 9, '#cbbcf5', '#7657aa', fine) +
    C(20, -21, 2.4, '#ffffff', 'none') +
    C(-19, 22, 6, '#adcefa', '#477bb9', fine) +
    C(4, -33, 3.4, '#c2864d', 'none') +
    C(-31, 12, 2.6, '#906ac0', 'none')
  );
}

function ubiquitin({ P, S, sw, fill, line }, f = fill) {
  return (
    P('M-16 -4L-8 -15H9L17 -2L11 12L-8 15L-17 6Z', f) +
    S('M-9 -4L-5 -9H4', '#ffffff', sw * 1.5) +
    S('M1 9L7 7L10 2', line, sw * 0.73)
  );
}

export const turnover = {
  autophagosome: (p) => envelope(p) + cargo(p),

  phagophore(p) {
    const { P, S, C, light, line, band, sw, fine, glint } = p;
    // A single continuous U-shaped cisterna. Rounded tips join both faces.
    const cup =
      'M-69 -48C-80 83 77 85 69 -30C69 -39 54 -39 54 -30C61 65 -62 63 -54 -47C-54 -56 -69 -54 -69 -48Z';
    return (
      P(cup, '#ffffff', 'none') +
      band(cup, 5.5) +
      S('M-54 -46C-62 63 61 65 54 -30', light, 4.6) +
      glint('M-67 -23Q-64 3 -52 17', 1.7) +
      C(-18, -12, 12, '#ffc3b1', '#b75247', fine) +
      C(12, 5, 9, '#d2c4f6', '#8058bf', fine) +
      P(
        'M-4 -30Q0 -42 12 -33L25 -27Q37 -20 29 -13Q24 -8 15 -13L5 -16Q-8 -20 -4 -30Z',
        '#ffda8a',
        '#b47524',
        fine,
      ) +
      S('M-23 -14Q-22 -19 -17 -18', '#ffffff', sw * 1.3) +
      C(-8, 13, 3, line, 'none')
    );
  },

  autolysosome(p) {
    const { C, P, fill, light, pale, line, fine, turn, repeat, at, glint } = p;
    return (
      C(0, 0, 64) +
      C(0, 0, 57, pale, line, fine) +
      P('M-45 1Q-17 -11 -5 4T45 -7C42 25 20 48 -4 46Q-44 43 -45 1Z', light, 'none') +
      p.band(
        'M-34 -12C-44 -38 -9 -50 11 -34M23 -21Q33 -1 18 9M5 14Q-9 21 -20 8',
        4,
        '#ace3df',
        '#358a80',
        fine,
      ) +
      [
        [-17, -21, 5],
        [8, -8, 7],
        [31, 21, 4],
        [-3, 36, 4],
        [-34, 23, 6],
        [36, -20, 4],
        [14, 26, 3],
        [-41, -3, 4],
        [-8, -3, 3],
      ]
        .map(([x, y, r], i) => C(x, y, r, ['#e99980', '#9b82ce', '#76bbae'][i % 3], 'none'))
        .join('') +
      repeat(5, (i) => turn(72 * i + 32, at(0, 46, P('M-4 -3L1 -5L4 -1L1 4L-4 2Z', fill, line, fine)))) +
      glint('M-42 -26Q-32 -44 -14 -47', 2.5)
    );
  },

  mitophagosome(p) {
    const { P, S, turn, transform, fine, sw, glint } = p;
    return (
      transform('scale(1.1 1)', envelope(p)) +
      turn(
        -26,
        P(
          'M-46 -9C-40 -28 -21 -31 -3 -24Q18 -18 33 -19C54 -18 49 12 37 20C16 34 -1 17 -19 20C-42 22 -52 12 -46 -9Z',
          '#ffb6a4',
          '#ba5549',
          sw,
        ) +
          S(
            'M-36 3C-41 -8 -29 -18 -26 -9L-23 6Q-19 15 -15 3L-13 -12Q-9 -18 -5 -9L-2 2Q1 12 6 2T14 2L16 12Q21 21 24 6Q29 -10 33 -3Q37 4 32 10',
            '#ba5549',
            sw * 1.7,
          ) +
          glint('M-33 -17Q-26 -23 -16 -21', 2.7),
      ) +
      p.C(25, -33, 4, '#c2b1e7', '#865fbc', fine) +
      p.C(-14, 35, 3.3, '#8261b2', 'none')
    );
  },

  amphisome(p) {
    const { C, at, scale, line, pale, light, deep, fine, glint } = p;
    return (
      p.E(0, 0, 69, 65) +
      p.E(0, 0, 62, 58, pale, line, fine) +
      C(-20, 6, 34, '#96ded4', '#267f79') +
      C(-20, 6, 29, '#edfaf7', '#267f79', fine) +
      at(-20, 6, scale(0.69, cargo(p))) +
      [
        [15, -32, 13],
        [43, -10, 10],
        [31, 18, 15],
        [6, 43, 7],
        [-18, -42, 6],
      ]
        .map(([x, y, r]) => at(x, y, C(0, 0, r, light) + C(0, 0, r * 0.58, '#ffffff', line, fine * 0.8)))
        .join('') +
      C(12, -9, 3, deep, 'none') +
      glint('M-47 -26Q-39 -41 -30 -42')
    );
  },

  'lc3-ii'(p) {
    const { P, S, C, band, glint, fine, light, deep } = p;
    return (
      S('M-5 22L-8 31L-5 42M4 22L8 29L6 42', '#b77827', 3.6) +
      C(0, 20, 6.5, '#ffdd8e', '#b77827', fine) +
      band('M-8 6Q-7 12 0 14', 4) +
      P(
        'M-32 -21C-38 -35 -23 -48 -11 -38Q0 -46 14 -35C32 -39 43 -19 30 -8Q35 8 16 9L-3 7Q-12 13 -23 5Q-40 2 -32 -21Z',
      ) +
      P('M-28 -18Q-17 -30 -6 -18L7 -5Q19 3 28 -8C22 10 2 7 -7 0Z', deep, 'none') +
      band('M-22 -12L-12 -23M-10 -7L0 -18M4 -6L14 -17', 4.5, light, undefined, fine) +
      glint('M-26 -29Q-21 -36 -14 -33')
    );
  },

  p62(p) {
    const { P, R, band, turn, at, light, deep, fine, glint, line } = p;
    return (
      band('M-35 0Q-21 14 -8 1T17 1Q25 12 35 5', 4) +
      P('M-61 1Q-62 -22 -42 -22Q-25 -23 -22 -6L-29 2L-23 10C-29 29 -59 26 -61 1Z') +
      glint('M-53 -6Q-50 -16 -40 -15') +
      at(-7, 0, turn(-35, R(-5, -9, 10, 18, 3, '#ffd981', '#aa7228', fine))) +
      at(13, -3, turn(27, R(-4, -8, 8, 16, 3, light, line, fine))) +
      at(
        43,
        0,
        turn(
          -19,
          [-1, 0, 1].map((i) => R(i * 10 - 5, -16 + i * i * 3, 10, 32, 5, i ? light : deep)).join(''),
        ),
      )
    );
  },

  polyubiquitin(p) {
    const pts = [
      [-53, 21, -23],
      [-21, -5, 11],
      [16, 5, 34],
      [53, -20, 19],
    ];
    return (
      p.band('M-53 21L-21 -5L16 5L53 -20', 4) +
      pts.map(([x, y, a], i) => p.place(x, y, a, ubiquitin(p, i % 2 ? p.light : p.fill))).join('')
    );
  },

  'protein-aggregate'(p) {
    const { band, C, fine, light } = p;
    return (
      band('M-46 13C-57 -13 -11 -17 3 -1S29 -31 11 -37S-25 0 -2 20S35 -1 31 -14', 6, light) +
      band(
        'M-36 3C-36 41 30 8 28 -14C26 -41 -39 -32 -21 -9S24 42 37 17',
        6,
        '#cbbef4',
        '#735cad',
        fine,
      ) +
      band('M-4 39C-23 38 -57 -31 -27 -37C-9 -40 23 1 0 4S-1 -26 25 -21Q53 -15 33 1', 7) +
      band('M42 -11C62 12 -7 41 -9 15C-10 -1 16 -9 18 18Q20 36 28 34', 6, '#ffe0a4', '#ba7a32', fine) +
      band('M-43 -13Q-20 -23 -11 5T-40 22Q-57 0 -29 -3', 6, light) +
      C(-44, -14, 4.5) +
      C(34, 1, 4.5) +
      C(-3, 38, 4.5)
    );
  },

  lamp1(p) {
    const { R, P, S, C, band, glint, line, deep, fine, sw } = p;
    const glycan =
      S('M0 0V-10L-6 -15M0 -10L6 -15', '#987035', sw) +
      C(-6, -15, 3.3, '#ffde92', '#a97729', fine) +
      C(6, -15, 3.3, '#ffde92', '#a97729', fine);
    return (
      band('M0 15V32Q-1 41 10 42L17 37', 5) +
      R(-7, -26, 14, 53, 6, deep) +
      P(
        'M-21 -43C-33 -60 -10 -77 3 -69Q22 -77 24 -58Q27 -44 14 -42Q26 -26 11 -19L-5 -17Q-29 -19 -21 -43Z',
      ) +
      S('M-21 -43Q-10 -35 14 -42', line, fine) +
      [
        [-21, -55, -72],
        [-18, -35, -102],
        [21, -54, 68],
        [18, -31, 112],
        [2, -65, 10],
      ]
        .map(([x, y, a]) => p.place(x, y, a, p.scale(0.76, glycan)))
        .join('') +
      glint('M-15 -57Q-11 -64 -5 -62')
    );
  },
};
