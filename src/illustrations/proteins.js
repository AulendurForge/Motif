// Domain motifs and interaction cartoons. Names stay in the editable
// label layer so they can be changed, hidden, or placed in a legend.
export const proteins = {
  'mical-l1'(p) {
    const { P, S, C, at, repeat, light, deep, line, fine, glint, band } = p;
    const coil = 'M27 0Q34 -15 42 0T57 0T72 0T85 0';
    const flag =
      band('M0 1V-10', 2.5, '#ffd379', '#b57820', fine) +
      P('M-5 -17L0 -21L5 -17L5 -10H-5Z', '#ffdb8e', '#b57820', fine);
    return (
      band('M-73 0H-32C-14 0 -6 9 6 4Q15 -1 28 0', 4) +
      P('M-86 2Q-88 -14 -73 -18Q-56 -22 -51 -7Q-46 8 -56 15Q-68 24 -79 15Q-87 12 -86 2Z') +
      glint('M-78 -6Q-75 -13 -66 -12') +
      at(
        -33,
        0,
        repeat(2, (i) =>
          at(
            i * 14 - 7,
            0,
            P('M-7 -8L-2 -14H5L9 -6L5 0L9 6L3 14H-5L-9 7L-5 0Z', light, line, fine) +
              C(0, 0, 2.6, deep, line, 0.9),
          ),
        ),
      ) +
      at(-8, 3, flag) +
      at(12, 1, flag) +
      band(coil, 6, deep, line, fine) +
      band('M27 0Q34 15 42 0T57 0T72 0T85 0', 6, light, line, fine) +
      band('M42 0Q49 15 57 0M72 0Q79 15 85 0', 5.6, deep, line, fine) +
      S('M29 1Q35 11 40 1M59 1Q65 11 70 1', '#ffffff', 1.6)
    );
  },

  rab(p) {
    const { P, S, C, band, glint, deep, sw, fine } = p;
    return (
      S('M21 24V33L18 39M30 24L34 31L31 39', '#aa7324', sw * 1.65) +
      band('M5 7Q1 22 12 22L26 21', 4) +
      C(21, 22, 4.2, '#ffde92', '#b97826', fine) +
      C(31, 21, 4.2, '#ffde92', '#b97826', fine) +
      P(
        'M-36 -2C-46 -24 -25 -44 -6 -36C11 -44 31 -34 31 -19L19 -13L27 -4Q27 9 11 14Q-3 23 -17 14Q-32 17 -36 -2Z',
      ) +
      P('M-29 -8Q-20 11 -6 4Q10 -4 22 0C15 16 -20 23 -29 -8Z', deep, 'none') +
      P('M14 -17L27 -24L38 -17L34 -7L20 -6Z', '#ffde92', '#aa7324', fine) +
      glint('M-30 -19Q-26 -30 -13 -29')
    );
  },

  ehd1(p) {
    const { mirror, P, S, C, band, glint, line, light, deep, fine } = p;
    return mirror(
      band('M12 2Q39 -2 42 -17', 5) +
        P('M1 -1C-3 -18 10 -29 22 -22Q36 -17 29 -3Q24 5 32 12L50 23Q58 29 48 34Q12 31 1 10Z') +
        P('M3 2Q16 12 28 3L27 11Q16 18 6 12Z', deep, 'none') +
        S('M7 12Q22 21 26 8M12 18Q24 24 31 14M21 24Q30 29 36 19', line, fine) +
        P('M35 -24Q40 -38 52 -31Q64 -23 51 -12Q40 -6 34 -16L42 -19Z', light) +
        C(14, -5, 5, '#ffe09b', '#b98430', fine) +
        glint('M9 -14Q14 -20 21 -16'),
    );
  },

  syndapin2(p) {
    const { P, S, band, mirror, glint, light, line, sw, fine } = p;
    return (
      mirror(
        band('M24 6Q24 -6 41 -12', 4) +
          P('M35 -22L40 -29L51 -30Q65 -25 58 -13L49 -6L36 -11Z', '#ffdb97', '#b27a2f', fine) +
          S('M42 -22Q50 -29 54 -21', '#ffffff', 2.4),
      ) +
      P('M-71 -9Q0 24 69 -8Q72 -8 69 -3C49 35 -22 35 -70 -3Z', light) +
      P('M-70 -7Q-32 15 10 13Q46 12 70 -8Q58 23 11 29C-21 33 -62 19 -70 -7Z') +
      S('M-59 2Q-27 3 2 18Q28 26 50 13', line, sw) +
      glint('M-39 14Q-26 21 -6 22', 2.8)
    );
  },

  clathrin(p) {
    const { P, C, turn, at, repeat, band, line, light, deep, fine, glint } = p;
    const leg =
      band('M0 0L18 -27L12 -47L-2 -53', 9) +
      band('M8 0L26 -26L21 -40', 3.8, '#ffe09b', '#b67d2b', fine) +
      C(17, -26, 6.3, light) +
      at(-5, -52, turn(19, P('M-9 2L-6 -6L2 -7L9 -1L5 7L-4 8Z', deep))) +
      glint('M3 -9L12 -23', 2.5);
    return at(
      2,
      7,
      repeat(3, (i) => turn(12 + i * 120, leg)) +
        P('M-11 0L-4 -10L7 -8L12 1L4 11L-7 9Z', light) +
        C(0, 0, 4, deep, line, fine),
    );
  },

  dynamin(p) {
    const { C, at, repeat, band, deep, light, glint } = p;
    // Back arcs precede every front turn so the winding stays unbroken.
    return (
      repeat(3, (i) => at(-42 + i * 28, 0, band('M0 33C19 33 29 -33 14 -33', 10, deep))) +
      repeat(3, (i) =>
        at(
          -42 + i * 28,
          0,
          band('M14 -33C-7 -33 8 33 28 33', 10, light) + C(6, -9, 6.7) + glint('M4 -10L6 -12', 1.7),
        ),
      )
    );
  },

  snare(p) {
    const { S, band, deep } = p;
    return (
      band('M-71 -25Q-56 -7 -37 -7C-2 -9 37 8 71 18', 8, deep) +
      band('M-70 23Q-49 8 -37 9C0 12 33 -9 73 -20', 8, '#ffca9a', '#b56931') +
      band('M-67 5Q-50 -1 -27 -11C7 -22 30 10 67 28', 7, p.fill) +
      band('M-66 -12Q-27 24 5 9Q38 -8 56 -11L71 -5', 7, '#c8b6fa', '#7252ad') +
      band('M-14 -13C6 -13 21 2 42 15', 7, p.fill) +
      S('M-16 -14Q-2 -15 18 1', '#ffffff', 1.7)
    );
  },

  'transferrin-receptor'(p) {
    const { P, S, C, R, mirror, line, sw, light, deep, fine, band, glint } = p;
    return (
      mirror(
        band('M9 11L9 34Q13 42 22 42L25 49Q26 58 40 58', 5) +
          R(3, -36, 13, 63, 6, deep) +
          P('M1 -56C3 -70 22 -76 32 -65Q51 -63 49 -47Q49 -33 31 -32L22 -24Q14 -17 6 -26Q0 -40 1 -56Z') +
          P(
            'M22 -65C33 -62 26 -51 21 -48Q15 -40 29 -33L22 -26Q6 -30 10 -44Q15 -47 22 -65Z',
            light,
            line,
            fine,
          ) +
          C(39, 58, 4, light, line, fine) +
          glint('M33 -58Q43 -56 42 -46'),
      ) + S('M-6 -29H6M-6 -24H6', line, sw * 1.3)
    );
  },

  transferrin(p) {
    const { P, C, turn, at, light, deep, fine, band, glint } = p;
    const lobe = (f) =>
      P('M-19 10Q-26 -5 -18 -17Q-7 -30 6 -21L13 -12L1 -5L17 1C31 21 -4 35 -19 10Z', f) +
      P('M-18 7Q-10 -7 4 -6L15 0L8 10Z', deep, 'none') +
      C(5, -4, 5.4, '#e49376', '#974237', fine) +
      glint('M-14 -10Q-9 -19 -3 -17');
    return (
      band('M-18 6Q-13 -6 3 -6T20 -15', 5) +
      at(-29, 5, turn(-18, lobe(p.fill))) +
      at(29, -4, turn(162, lobe(light)))
    );
  },

  retromer(p) {
    const { P, at, repeat, R, place, band, light, line, fine, glint } = p;
    const rail = band('M-46 27Q-45 -43 46 -23', 14);
    const spine = repeat(9, (i) => {
      const t = i / 8;
      const x = -46 * (1 - t) ** 2 - 90 * t * (1 - t) + 46 * t * t;
      const y = 27 * (1 - t) ** 2 - 86 * t * (1 - t) - 23 * t * t;
      const r = (Math.atan2(-70 + 90 * t, 1 + 90 * t) * 180) / Math.PI;
      return place(x, y, r - 12, R(-4, -11, 8, 22, 4, i % 2 ? light : p.fill, line, fine));
    });
    return (
      rail +
      spine +
      at(
        -48,
        24,
        P('M-17 -7C-13 -25 15 -24 18 -7Q28 -4 18 12Q4 20 -4 12Q-24 17 -20 0Z', '#ccbdf3', '#7658ad') +
          glint('M-11 -8Q-6 -15 2 -12'),
      ) +
      at(
        51,
        -23,
        P('M-17 -2L-12 -14Q1 -26 14 -12Q21 2 11 12L-3 18L-14 10Z', '#ffda97', '#b5762b') +
          glint('M-8 -8Q-1 -15 8 -9'),
      )
    );
  },
};
