// Scaled cross-sections of the endocytic and secretory compartments.
function lumen(p, d) {
  return p.P(d, p.pale, p.line, p.sw + 10) + p.P(d, p.pale, p.fill, 9) + p.P(d, p.pale, p.line, p.fine);
}
function coat(p, n, r, start, step) {
  const { S, C, turn, sw } = p;
  const leg = (2 * r * Math.sin((Math.PI * step) / 360)).toFixed(3);
  return p.repeat(n, (i) =>
    turn(
      start + i * step,
      p.at(
        0,
        r,
        (i === n - 1 && n * step !== 360
          ? ''
          : turn(step / 2, S('M0 0H-' + leg, '#715ca7', sw * 1.65))) +
          S('M0 0L-4 -7M0 0L4 -7', '#715ca7', sw) +
          C(0, 0, 3.3, '#c7b4ee', '#6e58a3', p.fine),
      ),
    ),
  );
}
const contents = (p, points) =>
  points
    .map(([x, y, r], i) =>
      p.C(
        x,
        y,
        r,
        ['#ffbf9b', '#b2dfcf', '#cabcf1', '#ffdc8b'][i % 4],
        ['#c66a4a', '#408a7e', '#815db6', '#bb7b26'][i % 4],
        p.fine,
      ),
    )
    .join('');

export const membranes = {
  'tubular-endosome'(p) {
    const { P, light, glint } = p;
    const d =
      'M-112 12C-108 -5 -91 -16 -70 -8Q-63 -6 -58 -7C-31 -8 -19 -25 -18 -34C-16 -44 1 -44 0 -29Q-1 -21 -8 -13Q2 -15 14 -13Q51 -4 85 -29Q98 -43 110 -35C123 -25 107 -10 92 -8C68 2 55 4 37 5Q54 17 76 16L101 13C118 12 118 32 103 34Q55 43 24 22Q7 8 -20 9Q-51 9 -69 26C-84 43 -118 37 -112 12Z';
    return (
      lumen(p, d) +
      P('M-103 16Q-96 -4 -78 2Q-64 6 -41 0Q-63 6 -76 19C-87 31 -103 28 -103 16Z', light, 'none') +
      glint('M-99 14Q-95 5 -85 6M-39 -6Q-17 -10 -12 -28M7 -5Q44 5 91 -24M38 15Q59 32 95 22', 3.4) +
      contents(p, [
        [-85, 14, 4.5],
        [-64, 6, 3],
        [12, -2, 3],
        [101, -24, 3.5],
        [84, 25, 2.7],
      ])
    );
  },

  'early-endosome'(p) {
    const d =
      'M-50 -21Q-74 -31 -72 -41C-71 -53 -58 -47 -47 -39Q-34 -31 -25 -34Q-9 -40 -2 -54Q8 -63 16 -53Q20 -47 5 -33Q14 -31 21 -24Q33 -13 56 -25C77 -38 85 -19 68 -11Q58 -5 39 -4Q29 -2 30 10Q30 18 47 24C65 28 63 47 47 43Q36 41 21 33Q12 46 -4 49Q-19 51 -28 46L-46 55C-63 62 -70 45 -54 38Q-46 34 -48 27Q-69 5 -50 -21Z';
    return (
      lumen(p, d) +
      p.P('M-45 5Q-37 -15 -16 -11C28 -14 33 34 -4 40Q-38 46 -45 5Z', p.light, 'none') +
      p.glint('M-39 -10Q-28 -26 -9 -23M-57 -32L-65 -38M33 -11Q55 -12 67 -21') +
      contents(p, [
        [-24, 9, 9],
        [1, -6, 6],
        [5, 23, 7],
        [-19, 28, 4],
        [36, -12, 3],
        [-33, -19, 3],
      ])
    );
  },

  'multivesicular-body'(p) {
    const { C, at, light, pale, line, deep, fine } = p;
    const vesicles = [
      [-24, -33, 12],
      [5, -40, 10],
      [31, -26, 14],
      [-4, -11, 13],
      [-39, -6, 12],
      [-28, 24, 14],
      [1, 38, 12],
      [31, 25, 13],
      [41, 0, 8],
      [9, 11, 8],
    ];
    return (
      C(0, 0, 65) +
      C(0, 0, 58, pale, line, fine) +
      vesicles
        .map(([x, y, r], i) =>
          at(
            x,
            y,
            C(0, 0, r, i % 3 ? light : deep, line, fine) +
              C(0, 0, r * 0.65, '#ffffff', line, 0.8 * fine) +
              C(1, 1, r * 0.25, i % 2 ? light : deep, 'none'),
          ),
        )
        .join('') +
      C(-12, 14, 3, deep, 'none') +
      C(19, -6, 2.4, deep, 'none') +
      C(-40, -23, 2.6, deep, 'none')
    );
  },

  'coated-pit'(p) {
    const d = 'M-86 -40H-55Q-37 -40 -37 -18C-37 50 37 50 37 -18Q37 -40 55 -40H86';
    return (
      p.P('M-37 -28H37C40 46 -40 46 -37 -28Z', p.pale, 'none') +
      p.band(d, 7) +
      p.at(0, -5, coat(p, 10, 49, -108, 24)) +
      contents(p, [
        [-14, -12, 7],
        [4, 11, 6],
        [18, -8, 6],
      ]) +
      p.glint('M-84 -41H-63M65 -41H83', 1.8)
    );
  },

  'coated-vesicle'(p) {
    const { C, line, pale, deep, repeat, turn, glint, fine } = p;
    return (
      C(0, 0, 48) +
      C(0, 0, 41, pale, line, fine) +
      coat(p, 15, 60, 0, 24) +
      contents(p, [
        [21, -14, 8],
        [-15, -13, 11],
        [-9, 19, 9],
        [17, 14, 5],
      ]) +
      repeat(5, (i) => turn(i * 72 + 7, C(31, 0, 2.4, deep, 'none'))) +
      glint('M-35 -8Q-30 -24 -19 -29', 2.4)
    );
  },

  caveola(p) {
    const { P, S, mirror, glint, light, pale, sw } = p;
    const half = 'M72 -45H26C6 -45 9 -27 23 -19C58 3 37 43 0 43';
    return (
      P('M-19 -36H19V-23C56 12 31 43 0 43C-31 43 -56 12 -19 -23Z', pale, 'none') +
      mirror(S(half, p.line, 7 + 2 * p.sw)) +
      mirror(S(half, p.fill, 7)) +
      P('M-26 2C-26 -15 25 -12 26 3C30 40 -30 40 -26 2Z', light, 'none') +
      mirror(
        S('M21 -24Q4 -33 22 -41', '#387977', sw * 1.45) +
          S('M27 -24C57 -8 55 30 24 45M17 -17Q45 10 15 42M8 -12Q21 9 4 45', '#357f76', sw * 1.1) +
          p.C(23, -26, 4.3, '#ffda8a', '#b47524', p.fine),
      ) +
      glint('M-70 -46H-43M43 -46H70', 2)
    );
  },

  'fusion-pore'(p) {
    const { P, S, mirror, pale, glint } = p;
    const half = 'M85 -14H33Q15 -14 23 -6C54 30 23 49 0 49';
    return (
      P('M-22 -10H22C52 25 24 49 0 49C-24 49 -52 25 -22 -10Z', pale, 'none') +
      mirror(S(half, p.line, 7 + 2 * p.sw)) +
      mirror(S(half, p.fill, 7)) +
      contents(p, [
        [-15, 19, 6],
        [14, 27, 6],
        [3, 1, 5],
        [3, -21, 6],
        [31, -40, 5],
        [-24, -35, 7],
        [-3, -48, 5],
      ]) +
      mirror(glint('M45 -15H80', 2)) +
      mirror(S('M11 -30L16 -36', '#637fb1', p.sw))
    );
  },

  'membrane-scission'(p) {
    const { P, S, mirror, at, repeat, pale, glint, fine } = p;
    const half = 'M80 -46H24Q7 -46 7 -31Q7 -21 19 -16C52 1 37 49 0 49';
    return (
      P('M-9 -41H9L16 -16C55 1 35 49 0 49C-35 49 -55 1 -16 -16Z', pale, 'none') +
      mirror(S(half, p.line, 7 + 2 * p.sw)) +
      mirror(S(half, p.fill, 7)) +
      repeat(3, (i) => at(0, -39 + i * 8, p.band('M-16 1Q-4 6 16 -1', 4, '#c9b8ef', '#7254a4', fine))) +
      contents(p, [
        [-12, 10, 9],
        [13, 22, 7],
        [9, 1, 4],
      ]) +
      mirror(glint('M38 -47H76', 2))
    );
  },

  'lipid-droplet'(p) {
    const { C, S, repeat, turn, line, light, deep, glint, fine } = p;
    return (
      C(0, 0, 54, light, 'none') +
      C(0, 0, 41, p.fill, 'none') +
      repeat(46, (i) =>
        turn(
          (360 * i) / 46,
          S('M-1 -53V-46L-2 -42M1 -53V-47L2 -44', line, fine * 0.72) +
            C(0, -56, 3.2, p.fill, line, fine * 0.84),
        ),
      ) +
      p.P('M-25 29Q13 39 32 -9C40 24 6 51 -25 29Z', deep, 'none') +
      glint('M-30 -4Q-28 -21 -10 -28', 5.8) +
      C(2, -30, 2.5, '#ffffff', 'none')
    );
  },

  peroxisome(p) {
    const { C, E, P, S, turn, at, line, light, pale, deep, glint, repeat, fine } = p;
    return (
      E(0, 0, 61, 56) +
      E(0, 0, 54, 49, pale, line, fine) +
      repeat(16, (i) => turn(i * 22.5, C(i % 2 ? 39 : 33, 5, i % 3 ? 2.7 : 1.9, deep, 'none'))) +
      turn(
        -14,
        P('M-23 -15L2 -26L24 -14V13L1 27L-23 13Z', light) +
          P('M-23 -15L0 -2V26L-23 13Z', deep) +
          P('M24 -14L0 -2V26L24 13Z') +
          repeat(3, (i) => at(0, i * 7, S('M-21 -9L0 3L22 -8', line, fine * 0.7))),
      ) +
      glint('M-38 -22Q-28 -37 -9 -39')
    );
  },
};
