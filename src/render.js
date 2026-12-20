import { get, displayed } from './model.js';
import { styledLabel } from './lettering.js';
import { scaleBarSVG } from './raster.js';
import { layout, panelLetter } from './panels.js';
export { layout };
import { byId, backShape } from './library.js';
import { esc, theme, dimensions, artwork, circle, path, repeat, transform } from './art.js';
export { esc, dimensions };
const ink = '#243849';
const txt = (x, y, label, size = 16, fill = ink, weight = 500, anchor = 'middle', attr = '', styles, offset) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" ${attr}>${styledLabel(label, styles, offset)}</text>`;
const backdrop = () => {
  const y = (x) => 114 + 4 * Math.sin(x / 64);
  const lipids = repeat(40, (i) => {
    const x = i * 11 + 5.5;
    return [1, -1]
      .map(
        (dir) => `<g transform="translate(${x} ${y(x) + dir * 13}) scale(1 ${-dir})">
      ${path('M-2 3 L-2 7 l-1 3 1 2 M2 3 L2 8 l1 2 -1 2', '#9abcc2', 1.45)}
      ${circle(0, 0, 4.2, '#bce0e0', '#70a6af', 1.1)}</g>`,
      )
      .join('');
  });
  const envelope = 'M 135 544 C 143 432 236 401 318 401 Q 389 401 440 435';
  const dna = repeat(
    5,
    (i) => `<g transform="translate(${196 + i * 41} 501)">
    ${repeat(6, (j) => {
      const x = ((j + 0.5) * 41) / 6,
        v = 10 * Math.cos((Math.PI * x) / 41);
      return path(`M ${x} ${-v} V${v}`, '#ad9eca', 1.8);
    })}
    ${path('M0 10 C17 10 24 -10 41 -10', i % 2 ? '#816bb1' : '#a393cc', 3.5)}
    ${path('M0 -10 C17 -10 24 10 41 10', i % 2 ? '#a393cc' : '#816bb1', 3.5)}
  </g>`,
  );
  return `<rect x="0" y="116" width="440" height="428" fill="#f5fafb"/>
    ${lipids}${txt(426, 83, 'Extracellular', 14, '#627481', 400, 'end')}
    ${txt(426, 162, 'Cytosol', 14, '#627481', 400, 'end')}
    ${path(envelope + ' V544 Z', 'none', 0, '#f0ecfb')}
    ${path(envelope, '#b3a7d6', 2.2)}<g transform="translate(0 0)">${path('M 144 544 C 150 444 236 409 318 409 Q 389 409 440 445', '#b3a7d6', 1.8)}</g>
    ${txt(415, 476, 'Nucleus', 14, '#675b87', 400, 'end')}${dna}`;
};
const cell = backdrop();
export const typeNames = {
  activates: 'Activation',
  inhibits: 'Inhibition',
  associates: 'Association',
  binds: 'Binding',
  phosphorylates: 'Phosphorylation',
  dephosphorylates: 'Dephosphorylation',
  translocates: 'Translocation',
  transcribes: 'Transcription',
  translates: 'Translation',
  cleaves: 'Cleavage',
  degrades: 'Degradation',
  reversible: 'Reversible',
  catalyzes: 'Catalysis',
  indirect: 'Indirect effect',
  arrow: 'Arrow',
  line: 'Line',
};
export function glyphs(r) {
  return {
    activates: ['', 'arrow'],
    inhibits: ['', 'bar', '#bd494a'],
    associates: ['', ''],
    binds: ['dot', 'dot', '#217f79'],
    phosphorylates: ['', 'arrow', '#6744a0', '+P'],
    dephosphorylates: ['', 'arrow', '#6744a0', '−P'],
    translocates: ['', 'open', '#157c92', 'Move'],
    transcribes: ['', 'arrow', '#217664', 'Transcription'],
    translates: ['', 'arrow', '#25649d', 'Translation'],
    cleaves: ['', 'arrow', '#ba5d3b', 'Cut'],
    degrades: ['', 'cross', '#b05a44'],
    reversible: ['open', 'open'],
    catalyzes: ['', 'dot', '#147657'],
    indirect: ['', 'open'],
    arrow: ['', 'arrow'],
    line: ['', ''],
  }[r];
}
function marker(type, c, sw) {
  const s = Math.max(0.7, Math.min(2, sw / 2.6));
  return transform(
    `scale(${s})`,
    {
      arrow: path('M-11 -5L0 0L-11 5Z', c, 1.5, c),
      bar: path('M0 -9V9', c, 3.5),
      dot: circle(0, 0, 4.5, 'white', c, 2.4),
      cross: path('M-6 -6L6 6M-6 6L6 -6', c, 2.7),
      open: path('M-10 -6L0 0L-10 6', c, 2.8),
    }[type] || '',
  );
}
export function edgeIcon(r) {
  const [a, b, c = '#344966', tag] = glyphs(r);
  return `<svg width="49" height="20" viewBox="0 0 59 24" stroke-linecap="round" stroke-linejoin="round">${path('M6 12H52', c, 2.2, 'none', r === 'indirect' ? 'stroke-dasharray="3 4"' : '')}${transform('translate(6 12) rotate(180)', marker(a, c, 2))}${transform('translate(52 12)', marker(b, c, 2))}${tag ? circle(27, 12, 9, 'white') + txt(27, 16, tag.slice(0, 2), 11, c, 700) : ''}</svg>`;
}
export function rotate(x, y, deg) {
  const a = (deg * Math.PI) / 180;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
}
export function bounds(n, entities) {
  const [w, h] = dimensions(displayed(entities, n), n);
  const a = rotate(w / 2, 0, n.rotation),
    b = rotate(0, h / 2, n.rotation);
  const dx = Math.abs(a.x) + Math.abs(b.x),
    dy = Math.abs(a.y) + Math.abs(b.y);
  return { x: n.x - dx, y: n.y - dy, w: 2 * dx, h: 2 * dy, r: n.x + dx, b: n.y + dy };
}
export function portPoint(n, entities, port, toward, dist = 0) {
  const e = displayed(entities, n),
    [w, h] = dimensions(e, n);
  let [x, y] =
    { left: [-w / 2, 0], right: [w / 2, 0], top: [0, -h / 2], bottom: [0, h / 2] }[port] || [];
  if (x === undefined) {
    const d = rotate(toward.x - n.x, toward.y - n.y, -n.rotation);
    const fx = d.x / (w / 2),
      fy = d.y / (h / 2);
    const k =
      1 /
      ((['rect', 'text', 'round', 'compartment', 'membrane', 'wavy'].includes(e.shape)
        ? Math.max(Math.abs(fx), Math.abs(fy))
        : Math.hypot(fx, fy)) || 1);
    x = k * d.x;
    y = k * d.y;
  }
  const point = rotate(x, y, n.rotation),
    scale = 1 + dist / (Math.hypot(x, y) || 1);
  return { x: n.x + point.x * scale, y: n.y + point.y * scale };
}
export function geometry(p, e, entities) {
  const a = get(p.nodes, e.from),
    b = get(p.nodes, e.to),
    dx = b.x - a.x,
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
  const start = portPoint(a, entities, e.start, first, 6),
    end = portPoint(b, entities, e.end, last, 7);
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
function edgeSVG(p, e, entities, selected, interactive) {
  const { start, end, d, mid, begin, finish } = geometry(p, e, entities);
  const [tail, head, stroke = '#385167', tag] = glyphs(e.relation);
  const c = e.stroke || stroke,
    sw = e.lineWidth,
    label = e.hideLabel ? '' : e.label || tag;
  const cap = (t, v, deg) => transform(`translate(${v.x} ${v.y}) rotate(${deg})`, marker(t, c, sw));
  const labelSize = e.fontSize || 14;
  const lettering = label
    ? txt(
        mid.x + (e.labelX || 0),
        mid.y + (e.labelY || 0) + labelSize * 0.32,
        label,
        labelSize,
        c,
        600,
        'middle',
        'data-caption="" paint-order="stroke" stroke="white" stroke-width="5"',
        e.labelStyles,
      )
    : '';
  return `<g data-edge="${e.id}">${selected ? path(d, '#ccdfff', sw + 8) : ''}${path(d, c, sw, 'none', e.proposed ? 'stroke-dasharray="8 7"' : e.relation === 'indirect' ? 'stroke-dasharray="2 6"' : '')}${cap(tail, start, begin)}${cap(head, end, finish)}${interactive ? path(d, 'transparent', 17, 'none', 'class="hit"') : ''}${lettering}</g>`;
}
export function labelLayout(e, n, w, h) {
  const a = byId.get(e.shape),
    po = n.placement === 'auto' ? a.placement : n.placement;
  if (po === 'hidden') return null;
  const fontSize = n.fontSize,
    lines = e.label.split('\n');
  let x = 0,
    y = 0,
    anchor = { left: 'start', center: 'middle', right: 'end' }[n.align];
  const lh = fontSize * 1.2;
  if (po === 'left' || po === 'right') {
    x = (po === 'left' ? -1 : 1) * (w / 2 + 9);
    anchor = po === 'left' ? 'end' : 'start';
    if (e.shape === 'receptor') y = -h * 0.3;
  } else if (po === 'bottom' || po === 'top') {
    y = (po === 'top' ? -1 : 1) * (h / 2 + 8 + (lines.length * lh) / 2);
  } else if (n.align !== 'center') x = (n.align === 'left' ? -1 : 1) * (w / 2 - 4);
  x += n.labelX || 0;
  y += n.labelY || 0;
  return { x, y, lines, lh, anchor, fontSize };
}
export function lettering(e, n, w, h) {
  const config = labelLayout(e, n, w, h);
  if (!config) return '';
  const { x, y, lines, lh, anchor, fontSize } = config;
  let offset = 0;
  return lines
    .map((s, i) => {
      const line = txt(
        x,
        y + (i - (lines.length - 1) / 2) * lh + fontSize * 0.34,
        s,
        fontSize,
        theme(e, n)[2],
        n.bold ? 700 : 400,
        anchor,
        `data-caption="" font-family="${n.font}" font-style="${n.italic ? 'italic' : 'normal'}"`,
        e.labelStyles, offset,
      );
      offset += s.length + 1;
      return line;
    })
    .join('');
}
export function nodeSVG(n, e, uid, interactive = false, markSize = 14, images) {
  const [w, h] = dimensions(e, n),
    k = markSize / 14,
    mark = (x, v) =>
      circle(x * k, -h / 2 - 3 * k, (v.length >= 3 ? 17 : 12) * k, '#ffe196', '#b6872b', 1.7) +
      txt(x * k, -h / 2 + 2 * k, v, markSize, '#66470c', 700);
  const badges =
    (n.phosphorylated ? mark(0, 'P') : '') + (n.mark ? mark(n.phosphorylated ? 30 : 0, n.mark) : '');
  const content = artwork(e, n, uid, images);
  const hit = interactive
    ? `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="transparent"/>`
    : '';
  const bar = n.bar && content.includes('<image ') ? scaleBarSVG(n, e.pixels) : '';
  return `<g transform="translate(${n.x} ${n.y}) rotate(${n.rotation})" data-node="${n.id}" opacity="${n.opacity / 100}">${hit}${n.flip ? transform('scale(-1 1)', content) : content}${bar}${lettering(e, n, w, h)}${badges}</g>`;
}
export function thumb(a) {
  const e = { label: a.label, shape: a.id, color: a.color },
    n = {
      w: a.w,
      h: a.h,
      lineWidth: 2,
      font: 'Arial',
      bold: true,
      fontSize: 16,
      placement: 'auto',
      align: 'center',
    };
  const body = artwork(e, n, 'thumb') + (a.placement === 'center' ? lettering(e, n, a.w, a.h) : '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-a.w / 2 - 3} ${-a.h / 2 - 3} ${a.w + 6} ${a.h + 6}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function guides(n, e, scale) {
  const [w, h] = dimensions(e, n),
    u = 1 / scale;
  const corners = [
    [-1, -1, 'nw'],
    [1, -1, 'ne'],
    [1, 1, 'se'],
    [-1, 1, 'sw'],
    [0, -1, 'n'],
    [0, 1, 's'],
    [-1, 0, 'w'],
    [1, 0, 'e'],
  ];
  const handles = corners
    .map(
      ([x, y, dir]) =>
        `<rect data-handle="${dir}" x="${(x * w) / 2 - 4 * u}" y="${(y * h) / 2 - 4 * u}" width="${8 * u}" height="${8 * u}" rx="${1.5 * u}" style="cursor:${dir}-resize"/>`,
    )
    .join('');
  const knob =
    path(`M0 ${-h / 2 - 4 * u}v${-20 * u}`, '#4b6fde', 1.3 * u) +
    `<circle cy="${-h / 2 - 25 * u}" r="${5 * u}" data-handle="rotate" style="cursor:grab"/>`;
  const ports = [
    ['left', -1, 0],
    ['top', 0, -1],
    ['bottom', 0, 1],
    ['right', 1, 0],
  ]
    .map(([name, x, y]) => {
      const cx = x * (w / 2 + 13 * u),
        cy = y * (h / 2 + 13 * u);
      return `<circle data-port="${name}" cx="${cx}" cy="${cy}" r="${4.3 * u}" fill="#3472e9" stroke="white" style="cursor:crosshair"/>`;
    })
    .join('');
  return `<g data-controls="${n.id}" transform="translate(${n.x} ${n.y}) rotate(${n.rotation})" stroke="${n.locked ? '#7c8799' : '#3472e9'}" fill="white" stroke-width="${1.5 * u}"><rect pointer-events="none" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="none"/>${n.locked ? '' : handles + knob}${n.id === '$group' ? '' : ports}</g>`;
}
export function sorted(p) {
  return [...p.nodes].sort((a, b) => a.z - b.z);
}
function drawPanel(p, f, index, select, scale, interactive, images) {
  const ids = select?.panel === p.id ? select.ids || [select.id] : [];
  const ns = sorted(p),
    // The editor and print page coexist. Hidden editor definitions cannot
    // supply the print page's clip paths, gradients or masks.
    renderNode = (n) =>
      nodeSVG(n, displayed(f.entities, n), (interactive ? 'editor' : '') + 'v' + index + 'n' +
        p.nodes.indexOf(n) + 's', interactive, f.typography?.marks, images);
  const picked = ns.filter((n) => ids.includes(n.id));
  const handles =
    picked.length > 1
      ? guides(selectionBox(f, picked), { shape: 'rect', label: '' }, scale)
      : picked.map((n) => guides(n, displayed(f.entities, n), scale)).join('');
  const edge = p.edges.find((e) => e.id === ids[0]);
  let bend = '';
  if (edge) {
    const { mid, start, end } = geometry(p, edge, f.entities);
    bend = [
      ['bend', mid],
      ['from', start],
      ['to', end],
    ]
      .map(
        ([k, v]) =>
          `<circle data-edit-edge="${k}" cx="${v.x}" cy="${v.y}" r="${5.5 / scale}" stroke="#3069ea" fill="${k === 'bend' ? '#adc9ff' : 'white'}" stroke-width="${1.7 / scale}" style="cursor:move"/>`,
      )
      .join('');
  }
  const cellArt =
    p.backdrop === 'cell' ? transform(`scale(${p.width / 440} ${p.height / 544})`, cell) : '';
  const headingSize = f.typography?.headings ?? 20;
  const letter = panelLetter(f, index);
  const heading = p.header
    ? `<g data-title="${p.id}">${letter ? txt(8, 29, letter, headingSize + 5, ink, 700, 'start') : ''}${txt(letter ? Math.max(44, headingSize + 22) : 8, 28, p.title, headingSize, ink, 600, 'start')}${path('M0 45H' + p.width, '#d7e0e3', 1.5)}</g>`
    : '';
  const content =
    cellArt +
    heading +
    ns
      .filter((n) => n.z < 0)
      .map(renderNode)
      .join('') +
    p.edges.map((e) => edgeSVG(p, e, f.entities, ids.includes(e.id), interactive)).join('') +
    ns
      .filter((n) => n.z >= 0)
      .map(renderNode)
      .join('');
  return `<g data-panel="${p.id}"><rect width="${p.width}" height="${p.height}" fill="${p.background || '#ffffff'}"/>${interactive ? content : `<clipPath id="clip${index}"><rect width="${p.width}" height="${p.height}"/></clipPath><g clip-path="url(#clip${index})">${content}</g>`}${handles}${bend}</g>`;
}
export function legendTypes(panels) {
  const edges = panels.flatMap((p) => p.edges);
  const types = [...new Set(edges.map((e) => e.relation))];
  if (edges.some((e) => e.proposed)) types.push('Proposed');
  if (panels.some((p) => p.nodes.some((n) => n.phosphorylated))) types.push('Phosphorylated');
  return types;
}
// The original compact legend remains unchanged in older projects. Once a
// figure-wide size is set, the symbols follow that size, including the P in
// the badge. Wrap whole entries before shrinking an unusually long entry.
function legendSymbol(type, styled) {
  if (type === 'Proposed') return path('M0 0H38', ink, 2, 'none', 'stroke-dasharray="5 5"');
  if (type === 'Phosphorylated') return styled
    ? circle(20, 0, 12, '#ffe196', '#aa7b20', 1.7) + txt(20, 5, 'P', 15, ink, 700)
    : circle(20, 0, 10, '#ffe196', '#aa7b20') + txt(20, 4, 'P', 12, ink, 700);
  if (!styled) return edgeIcon(type).replace('<svg ', '<svg x="-5" y="-10" ');
  const [start, end, color = '#344966', tag] = glyphs(type);
  return path('M0 0H40', color, 2.4, 'none', type === 'indirect' ? 'stroke-dasharray="3 4"' : '') +
    transform('rotate(180)', marker(start, color, 2.6)) + transform('translate(40 0)', marker(end, color, 2.6)) +
    (tag === '+P' || tag === '−P' ? circle(18, 0, 12, 'white') + txt(18, 5, tag, 15, color, 700) : '');
}

export function figureLegend(f, { w, h, boxes }) {
  const types = f.legend ? legendTypes(boxes.map(({ p }) => p)) : [];
  const styled = !!f.typography?.legend;
  const k = (f.typography?.legend || 15) / 15;
  const rows = [], rowHeight = Math.max(54, Math.ceil(40 * k));
  for (const type of types) {
    const label = f.legendLabels?.[type] || typeNames[type] || type;
    const advance = styled ? Array.from(label).reduce((width, c) =>
      width + (/[ilI.,\s]/.test(c) ? 5 : /[MW@]|\p{Script=Han}/u.test(c) ? 15 : 9.5), 0) : label.length * 7.5;
    const width = 67 + advance;
    let row = rows.at(-1);
    if (!row || (styled && (row.width + width) * k > w - 15)) {
      row = { width: 0, items: '' };
      rows.push(row);
    }
    row.items += transform(`translate(${row.width} 0)`,
      legendSymbol(type, styled) + txt(47, 5, label, 15, ink, 400, 'start'));
    row.width += width;
  }
  const svg = rows.map(({ items, width }, index) => {
    const scale = Math.min(k, (w - 15) / width);
    const y = h + (index + 0.5) * rowHeight;
    return transform(`translate(${(w - width * scale) / 2} ${y}) scale(${scale})`, items);
  }).join('');
  return { svg, height: rows.length * rowHeight };
}

export function render(f, select = null, options = {}) {
  const { w, h, boxes } = layout(f, options.focus);
  const panels = boxes
    .map(({ x, y, p, index, k }) =>
      transform(
        `translate(${x} ${y})` + (k !== 1 ? ` scale(${k})` : ''),
        drawPanel(p, f, index, select, (options.scale || 1) * k, options.interactive, options.images),
      ),
    )
    .join('');
  const legend = figureLegend(f, { w, h, boxes });
  const H = h + legend.height;
  const view = options.frame || { x: 0, y: 0, w, h: H };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${view.w}" height="${view.h}" viewBox="${view.x} ${view.y} ${view.w} ${view.h}" font-family="${f.typography?.font || 'Arial, Helvetica, sans-serif'}" stroke-linecap="round" stroke-linejoin="round"><title>${esc(f.title)}</title>${boxes.length > 1 || legend.height ? '<rect width="100%" height="100%" fill="white"/>' : ''}${panels}${legend.svg}</svg>`;
}
export function warnings(f) {
  const issues = [];
  for (const p of f.panels)
    for (const [i, n] of p.nodes.entries()) {
      const e = displayed(f.entities, n),
        b = bounds(n, f.entities);
      if (b.x < -0.2 || b.y < (p.header ? 45 : 0) - 0.2 || b.r > p.width + 0.2 || b.b > p.height + 0.2)
        issues.push(p.id + ' · ' + e.label + ' extends outside the drawing area');
      if (n.z < 0 || backShape(e.shape)) continue;
      for (const o of p.nodes.slice(i + 1)) {
        const oe = displayed(f.entities, o);
        if (o.z < 0 || backShape(oe.shape) || (n.group && n.group === o.group)) continue;
        const a = bounds(o, f.entities);
        if (Math.hypot((o.x - n.x) / ((a.w + b.w) / 2), (o.y - n.y) / ((a.h + b.h) / 2)) < 0.86)
          issues.push(p.id + ' · ' + e.label + ' overlaps ' + oe.label);
      }
    }
  return issues;
}
export function selectionBox(f, nodes) {
  const items = nodes.map((n) => bounds(n, f.entities)),
    x = Math.min(...items.map((b) => b.x)),
    y = Math.min(...items.map((b) => b.y));
  const w = Math.max(...items.map((b) => b.r)) - x,
    h = Math.max(...items.map((b) => b.b)) - y;
  return {
    id: '$group',
    x: x + w / 2,
    y: y + h / 2,
    w,
    h,
    rotation: 0,
    locked: nodes.some((n) => n.locked),
  };
}
