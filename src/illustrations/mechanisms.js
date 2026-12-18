function ring(p, x, y, r) {
  const { C, fill, line, sw } = p;
  return C(x, y, r, 'none', line, 7 + 2 * sw) + C(x, y, r, 'none', fill, 7);
}

// The loops have open centers so scissors work on colored figure panels.
function scissors(p) {
  const { P, S, C, fine, transform } = p;
  const blade = (color) =>
    P('M-21 10L-6 -1Q-2 -5 6 -6L44 -19Q41 -10 29 -6L1 4L-16 16Z', color, '#4c6478', fine) +
    S('M6 -2L34 -13', '#ffffff', 1.8) +
    p.band('M-18 13L-12 8', 6) +
    ring(p, -29, 20, 11) +
    S('M-37 14Q-34 9 -28 10', '#ffffff', 1.8);
  return (
    transform('scale(1 -1)', blade('#b0c6d9')) +
    blade('#e0eaf2') +
    C(0, 0, 5, '#ffffff', '#455e74', fine) +
    C(0, 0, 2.3, '#455e74', 'none')
  );
}

export const mechanisms = {
  scissors,

  'cut-site'(p) {
    const { S, P, C, mirror, at, line, sw, fine, repeat, glint } = p;
    return (
      repeat(4, (i) => at(0, 10 + i * 13, S('M0 0V6', line, sw * 1.6))) +
      mirror(
        P('M-5 -18L7 -31L15 -26L3 -14L-11 6Q-15 -1 -5 -18Z', '#dfe9f1', '#455e74', fine) +
          p.band('M9 -28L11 -31', 5) +
          ring(p, 18, -41, 10.5) +
          glint('M11 -46L15 -49', 2.1),
      ) +
      C(0, -17, 4.4, '#ffffff', '#455e74', fine) +
      C(0, -17, 1.9, '#455e74', 'none')
    );
  },

  protease(p) {
    const { P, C, S, repeat, deep, line, fine, glint, sw } = p;
    return (
      P(
        'M-51 7C-57 -13 -42 -32 -18 -28L-6 -1L7 0L19 -26C44 -33 54 -10 51 6Q48 26 26 32Q8 47 -5 33Q-30 42 -43 19Z',
      ) +
      P('M-39 8C-27 24 4 5 19 13Q29 17 41 10Q37 26 9 26Q-30 32 -39 8Z', deep, 'none') +
      S('M-21 -14L-11 4Q0 13 12 5L20 -11', line, sw) +
      S('M-37 -35L0 -17L37 -35', '#ab722d', sw * 1.6) +
      repeat(5, (i) => C(-36 + i * 18, -16 - 9 * Math.abs(i - 2), 6.7, '#ffdc93', '#b6792c', fine)) +
      glint('M-43 -3Q-42 -14 -32 -15')
    );
  },

  'cleaved-peptide'(p) {
    const { C, S, at, mirror, light, glint, line, sw } = p;
    return (
      mirror(
        S('M-79 2L-57 -9L-37 1L-18 9', line, sw * 2) +
          [
            [-78, 2],
            [-57, -9],
            [-36, 0],
            [-17, 9],
          ]
            .map(([x, y], i) =>
              at(x, y, C(0, 0, 9.8, i % 2 ? light : p.fill) + glint('M-5 -3L-2 -5', 2.1)),
            )
            .join('') +
          S('M-7 -16L-2 -6M-7 30L-3 22', '#b77632', sw * 1.5),
      ) + S('M0 -29V-19', '#b77632', sw * 1.5)
    );
  },

  phosphatase(p) {
    const { P, C, S, line, deep, sw, fine, glint } = p;
    return (
      P(
        'M-53 5Q-53 -15 -36 -21Q-15 -32 -8 -17Q-9 1 7 4Q17 9 26 -4L38 -12C57 -9 57 13 44 25Q28 43 8 35Q-7 45 -26 32Q-55 34 -53 5Z',
      ) +
      P('M-34 18C-24 25 -4 7 11 16Q23 23 41 11Q33 31 4 26Q-20 32 -34 18Z', deep, 'none') +
      glint('M-43 -5Q-37 -17 -24 -15') +
      S('M12 -11L24 -23M22 -10L28 -16', line, fine) +
      C(36, -29, 11.5, '#ffda81', '#b57921', sw) +
      C(32, -33, 3.1, '#ffffff', 'none')
    );
  },

  gfp(p) {
    const { E, P, at, turn, repeat, line, fill, light, deep, fine, glint } = p;
    return (
      E(0, -38, 38, 12, light) +
      P('M-38 -38V36C-37 56 37 56 38 36V-38Q0 -16 -38 -38Z', p.pale) +
      E(0, 36, 38, 12, 'none', line, fine) +
      repeat(5, (i) =>
        at(
          -31 + 15.5 * i,
          7 - Math.abs(2 - i) * 2,
          turn(i % 2 ? 177 : -3, P('M-5 30V-18H-8L0 -31L8 -18H5V30Z', i % 2 ? light : fill, line, fine)),
        ),
      ) +
      P('M0 -17L6 -5L19 0L6 6L0 19L-6 6L-19 0L-6 -5Z', '#fff5b0', '#a67d19', fine) +
      E(0, -38, 22, 5.3, deep, line, fine) +
      glint('M-29 -38Q-21 -44 0 -45', 1.8)
    );
  },

  'e3-ligase'(p) {
    const { P, S, R, at, turn, band, light, deep, line, fine, glint } = p;
    const arm = 'M-43 -3Q-32 48 35 8';
    return (
      band(arm, 15) +
      S('M-35 0L-47 8M-23 13L-29 28M-10 19V33M4 16L10 30M19 8L26 23', line, fine) +
      P('M-60 -17Q-62 -36 -51 -40L-42 -27L-28 -38Q-11 -30 -21 -10L-37 4Q-54 5 -60 -17Z', light) +
      P('M19 7Q13 -11 23 -25Q36 -42 45 -25L38 -14L57 -14Q67 4 49 14L36 21Z', deep) +
      at(16, 24, turn(-22, R(-10, -10, 22, 26, 7, '#ffdb94', '#ac7127'))) +
      glint('M-54 -21Q-56 -12 -49 -9M25 -9Q25 -17 30 -20')
    );
  },

  disulfide(p) {
    const { C, S, turn, mirror, line, light, fine, sw, glint } = p;
    const chain =
      S('M-61 -25L-35 -36L-12 -28L16 -36L43 -29L62 -35', '#507daf', sw * 2.5) +
      [
        [-61, -25],
        [-35, -36],
        [-12, -28],
        [16, -36],
        [43, -29],
        [62, -35],
      ]
        .map(([x, y], i) => C(x, y, 8.4, i === 2 ? light : '#b7d8f6', i === 2 ? line : '#507daf', fine))
        .join('');
    return (
      S('M-12 -28V0H12V28', line, sw * 2.4) +
      chain +
      turn(180, chain) +
      mirror(C(12, 0, 9) + glint('M8 -3L10 -5', 1.9))
    );
  },
};
