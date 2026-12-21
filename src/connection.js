// Geometry shared by the full editor and the lightweight, draggable web preview.
export function rotate(x, y, deg) {
  const a = (deg * Math.PI) / 180;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
}

export function boundaryPoint(n, shape, w, h, port, toward, dist = 0) {
  let [x, y] =
    { left: [-w / 2, 0], right: [w / 2, 0], top: [0, -h / 2], bottom: [0, h / 2] }[port] || [];
  if (x === undefined) {
    const d = rotate(toward.x - n.x, toward.y - n.y, -n.rotation);
    const fx = d.x / (w / 2),
      fy = d.y / (h / 2);
    const k =
      1 /
      ((['rect', 'text', 'round', 'compartment', 'membrane', 'wavy'].includes(shape)
        ? Math.max(Math.abs(fx), Math.abs(fy))
        : Math.hypot(fx, fy)) || 1);
    x = k * d.x;
    y = k * d.y;
  }
  const point = rotate(x, y, n.rotation),
    scale = 1 + dist / (Math.hypot(x, y) || 1);
  return { x: n.x + point.x * scale, y: n.y + point.y * scale };
}

export function route(a, b, e, point) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.hypot(dx, dy) || 1;
  const bend = e.route === 'curve' ? e.bend : 0;
  const c = { x: (a.x + b.x) / 2 - (dy * bend) / len, y: (a.y + b.y) / 2 + (dx * bend) / len };
  const horiz =
    ['left', 'right'].includes(e.start) || (e.start === 'auto' && Math.abs(dx) >= Math.abs(dy));
  const elbow = e.route === 'elbow',
    sign = horiz ? Math.sign(dx) : Math.sign(dy);
  const first = elbow ? (horiz ? { x: a.x + sign, y: a.y } : { x: a.x, y: a.y + sign }) : c;
  const last = elbow ? (horiz ? { x: b.x - sign, y: b.y } : { x: b.x, y: b.y - sign }) : c;
  const start = point(a, e.start, first, 6),
    end = point(b, e.end, last, 7);
  let mx = (start.x + end.x) / 2,
    my = (start.y + end.y) / 2;
  const pts = elbow
    ? horiz
      ? [
          { x: mx + e.bend, y: start.y },
          { x: mx + e.bend, y: end.y },
        ]
      : [
          { x: start.x, y: my + e.bend },
          { x: end.x, y: my + e.bend },
        ]
    : [c];
  const straight = e.route === 'straight';
  const d =
    `M${start.x} ${start.y} ` +
    (straight ? 'L' : elbow ? pts.map((v) => `L${v.x} ${v.y} `).join('') : `Q${c.x} ${c.y} `) +
    `${end.x} ${end.y}`;
  const angle = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const mid = straight
    ? { x: mx, y: my }
    : elbow
      ? { x: mx + (horiz ? e.bend : 0), y: my + (horiz ? 0 : e.bend) }
      : { x: (mx + c.x) / 2, y: (my + c.y) / 2 };
  return {
    start,
    end,
    d,
    mid,
    points: straight ? [] : pts,
    horiz,
    begin: angle(straight ? end : pts[0], start),
    finish: angle(straight ? start : pts.at(-1), end),
  };
}
