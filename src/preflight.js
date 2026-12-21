import { displayed } from './model.js';
import { rotate, layout, typeNames } from './render.js';
import { dimensions, theme } from './art.js';
import { byId } from './library.js';
import { panelLetter } from './panels.js';
import { labelIssue, pointsPerUnit } from './print-targets.js';

// All geometry is in viewBox coordinates. getScreenCTM includes nested SVG
// viewports, CSS fit/zoom, rotations and the automatic legend's own scale.
const point = (m, { x, y }) => ({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f });
const extent = (el, matrix) => transformedBounds(el.getBBox(), matrix);
function transformedBounds({ x, y, width, height }, matrix) {
  const corners = [[x, y], [x + width, y], [x + width, y + height], [x, y + height]]
    .map(([x, y]) => point(matrix, { x, y }));
  return {
    x: Math.min(...corners.map((p) => p.x)),
    y: Math.min(...corners.map((p) => p.y)),
    r: Math.max(...corners.map((p) => p.x)),
    b: Math.max(...corners.map((p) => p.y)),
  };
}
const scale = (m) => Math.min(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
const overlaps = (a, b, margin = 0) =>
  a.x <= b.r + margin && a.y <= b.b + margin && a.r + margin >= b.x && a.b + margin >= b.y;
const overflow = (box, page) => Math.max(
  0, page.x - box.x, page.y - box.y, box.r - page.r, box.b - page.b,
);

function colors(s) {
  if (/^#[a-f0-9]{6}$/i.test(s)) return s.slice(1).match(/../g).map((c) => parseInt(c, 16));
  if (s?.startsWith('rgb(')) return s.match(/[\d.]+/g).map(Number);
}

export function contrastRatio(foreground, background, opacity = 1) {
  const front = colors(foreground), back = colors(background);
  if (!front || !back) return null;
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((v) => v / 255)
      .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = luminance(front.map((v, i) => v * opacity + back[i] * (1 - opacity)));
  const b = luminance(back);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function owners(f, focus) {
  return new Map(layout(f, focus).boxes.map(({ p, x, y, index, k }) => [p.id, {
    p,
    page: { x, y, r: x + p.width * k, b: y + p.height * k, k },
    letter: panelLetter(f, index) || String(index + 1),
    items: new Map([...p.nodes, ...p.edges].map((a) => [a.id, a])),
  }]));
}
function owner(el, panels) {
  const panel = panels.get(el.closest('[data-panel]')?.dataset.panel);
  if (!panel) return { role: 'Legend' };
  const node = el.closest('[data-node]'), edge = el.closest('[data-edge]');
  const id = node?.dataset.node || edge?.dataset.edge;
  const role = el.hasAttribute('data-plot-row') ? 'Plot label'
    : el.closest('[data-scale-bar]') ? 'Scale bar' : el.localName === 'image' ? 'Image'
    : node ? (el.hasAttribute('data-caption') ? 'Label' : 'Mark')
    : edge ? 'Arrow' : el.closest('[data-title]') ? 'Heading' : 'Backdrop';
  return { panel: panel.p.id, letter: panel.letter, page: panel.page,
    item: panel.items.get(id), id, role };
}

function background(f, where, panels) {
  const { item, role, panel } = where;
  if (role === 'Mark') return '#ffe196';
  if (role === 'Scale bar') return item.bar.color === 'white' ? '#000000' : '#ffffff';
  if (role === 'Arrow') return '#ffffff'; // White paint-order outline
  if (item?.entity) {
    const e = displayed(f.entities, item), asset = byId.get(e.shape);
    const position = item.placement === 'auto' ? asset.placement : item.placement;
    if (position === 'center' && e.shape !== 'text' && !asset.body && e.shape !== 'image') {
      const fill = theme(e, item)[0];
      if (fill !== 'none') return fill;
    }
  }
  return panels.get(panel)?.p.background || '#ffffff';
}

// Test the displayed image frame (including crop and rotation), not the full
// source pixels. An annotation painted on top of the image is intentional.
function imageLayers(root, f, panels) {
  const images = new Map(f.entities.filter((e) => e.shape === 'image').map((e) => [e.id, e]));
  if (!images.size) return [];
  const layers = [];
  for (const node of root.querySelectorAll('[data-node]')) {
    const info = owner(node, panels);
    const e = images.get(info.item?.entity);
    if (!e || !info.item.opacity) continue;
    const [w, h] = dimensions(e, info.item);
    layers.push({ node, inverse: node.getScreenCTM().inverse(),
      frame: { x: -w / 2, y: -h / 2, r: w / 2, b: h / 2 },
      target: { ...info, role: e.plotSize ? 'Plot' : 'Image', name: e.plotSize ? 'Plot' : 'Image' } });
  }
  return layers.reverse();
}

export function measureText(root, f, focus = null) {
  if (!root?.getScreenCTM()) return [];
  const inverse = root.getScreenCTM().inverse(), panels = owners(f, focus);
  const texts = [], layers = imageLayers(root, f, panels);
  for (const t of root.querySelectorAll('text')) {
    if (!t.textContent.trim() || t.closest('defs, [opacity="0"], [data-controls]')) continue;
    const style = getComputedStyle(t);
    if (style.fill === 'none' || style.visibility === 'hidden' || style.display === 'none') continue;
    const matrix = t.getScreenCTM(), m = inverse.multiply(matrix);
    const info = owner(t, panels);
    const sizes = [parseFloat(style.fontSize),
      ...Array.from(t.querySelectorAll('tspan'), (s) => parseFloat(getComputedStyle(s).fontSize))];
    const units = Math.min(...sizes) * scale(m), largestUnits = Math.max(...sizes) * scale(m);
    const badge = info.role === 'Mark' && t.parentElement.hasAttribute('data-node') &&
      t.previousElementSibling?.localName === 'circle';
    const visual = badge ? t.previousElementSibling : t;
    const box = extent(visual, m);
    const covering = layers.find(({ node, inverse, frame, target }) =>
      target.panel === info.panel && target.id !== info.id &&
      (t.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) &&
      overlaps(frame, extent(visual, inverse.multiply(matrix)), -0.5));
    const ratio = contrastRatio(style.fill, background(f, info, panels), (info.item?.opacity ?? 100) / 100);
    const panelLetter = info.role === 'Heading' && t.parentElement.querySelectorAll('text').length > 1 &&
      t === t.parentElement.querySelector('text');
    texts.push({ ...info, box, units, largestUnits, ratio, panelLetter, name: t.textContent, covering: covering?.target,
      outside: overflow(box, info.page || { x: 0, y: 0, r: root.viewBox.baseVal.width,
        b: root.viewBox.baseVal.height }) });
  }
  return texts;
}

export function labelOverlaps(texts) {
  const pairs = texts.filter((t) => t.covering).map((t) => ({
    ...t.covering, box: t.box, other: t.name, coveredRole: t.role.toLowerCase(),
  }));
  const seen = new Set();
  const ordered = texts.filter((t) => t.box).sort((a, b) => a.box.x - b.box.x);
  for (const [index, a] of ordered.entries()) {
    for (let j = index + 1; j < ordered.length; j++) {
      const b = ordered[j];
      if (b.box.x >= a.box.r) break;
      if (a.panel !== b.panel || (a.id && a.id === b.id && a.role === b.role && a.role !== 'Plot label')) continue;
      const overlap = Math.min(a.units, b.units) * 0.14;
      if (!overlaps(a.box, b.box, -overlap)) continue;
      const key = [a.panel, ...[a, b].map((t) => (t.id || t.name) + '-' + t.role).sort()].join('/');
      if (seen.has(key)) continue;
      seen.add(key);
      const [target, other] = a.item || !b.item ? [a, b] : [b, a];
      pairs.push({ ...target, other: other.name });
    }
  }
  return pairs;
}

// Move all lines of a caption together, converting the correction back into
// the object's local axes. Leave too-wide labels for manual wrapping.
export function fitCaption(entry, texts) {
  const { item, page, id, panel, role } = entry;
  if (!item || !['Label', 'Arrow'].includes(role)) return null;
  const lines = texts.filter((t) => t.id === id && t.panel === panel && t.role === role);
  const dx = page.x + 3 - Math.min(...lines.map((t) => t.box.x));
  const dy = page.y + 3 - Math.min(...lines.map((t) => t.box.y));
  const maxX = page.r - 3 - Math.max(...lines.map((t) => t.box.r));
  const maxY = page.b - 3 - Math.max(...lines.map((t) => t.box.b));
  if (dx > maxX || dy > maxY) return null;
  const { x, y } = rotate(Math.max(dx, Math.min(0, maxX)), Math.max(dy, Math.min(0, maxY)), -(item.rotation || 0));
  const labelX = item.labelX + Math.round(x / (page.k || 1)), labelY = item.labelY + Math.round(y / (page.k || 1));
  if (Math.max(Math.abs(labelX), Math.abs(labelY)) > 5000) return null;
  return { op: item.entity ? 'editNode' : 'editEdge', panel, id, changes: { labelX, labelY } };
}

function measureLines(root, f, inverse, panels) {
  const lines = new Map();
  for (const s of root.querySelectorAll('path, rect, circle, ellipse, polyline, polygon, line')) {
    if (s.closest('defs, clipPath, [opacity="0"]')) continue;
    const css = getComputedStyle(s);
    if (css.stroke === 'none' || !parseFloat(css.strokeOpacity) || !parseFloat(css.strokeWidth)) continue;
    const info = owner(s, panels);
    const key = [info.panel, info.id || info.role].join(':');
    const m = inverse.multiply(s.getScreenCTM()), units = parseFloat(css.strokeWidth) * scale(m);
    if (!units || lines.get(key)?.units <= units) continue;
    const item = info.item;
    const name = item?.entity ? displayed(f.entities, item).label
      : item ? typeNames[item.relation] : info.role;
    lines.set(key, { ...info, name, units, box: extent(s, m) });
  }
  return [...lines.values()];
}

function collisions(root, texts, inverse) {
  const result = [];
  for (const g of root.querySelectorAll('[data-edge]')) {
    const panel = g.closest('[data-panel]').dataset.panel;
    const path = g.querySelector(':scope > path');
    if (getComputedStyle(path).stroke === 'none') continue;
    const m = inverse.multiply(path.getScreenCTM()), box = extent(path, m);
    const radius = parseFloat(getComputedStyle(path).strokeWidth) / 2;
    const ends = Array.from(g.querySelectorAll(':scope > g path, :scope > g circle'), (el) =>
      extent(el, inverse.multiply(el.getScreenCTM())));
    // Ignore a connector's own centered caption, which intentionally masks its line.
    const candidates = texts.filter((t) => t.panel === panel && t.id !== g.dataset.edge &&
      (overlaps(box, t.box, radius) || ends.some((b) => overlaps(b, t.box))));
    if (!candidates.length) continue;
    const length = path.getTotalLength();
    const count = Math.min(2500, Math.max(1, Math.ceil(length / 2)));
    const points = Array.from({ length: count + 1 }, (_, i) =>
      point(m, path.getPointAtLength(i * length / count)));
    for (const t of candidates) {
      const { x, y, r, b } = t.box;
      if (ends.some((end) => overlaps(end, t.box)) ||
          points.some((p) => p.x >= x - radius && p.x <= r + radius && p.y >= y - radius && p.y <= b + radius))
        result.push({ ...t, arrow: g.dataset.edge });
    }
  }
  return result;
}

export async function imageDimensions(root, f, focus) {
  const panels = owners(f, focus), sources = new Map();
  return Promise.all(Array.from(root.querySelectorAll('image'), async (el) => {
    const info = owner(el, panels);
    const src = el.getAttribute('href');
    if (!sources.has(src)) {
      const image = new Image();
      image.src = src;
      sources.set(src, image.decode().then(() => image, () => null));
    }
    const item = info.item, entity = displayed(f.entities, item);
    const [w, h] = dimensions(entity, item);
    const box = transformedBounds({ x: -w / 2, y: -h / 2, width: w, height: h },
      root.getScreenCTM().inverse().multiply(el.closest('[data-node]').getScreenCTM()));
    const image = await sources.get(src);
    const pixels = image && (item.crop || { w: image.naturalWidth, h: image.naturalHeight });
    return { ...info, box, name: pixels ? pixels.w + ' × ' + pixels.h + ' px' : 'Imported image', density: pixels ?
      Math.min(pixels.w / w, pixels.h / h) / info.page.k : null };
  }));
}
export function measureArtwork(root, f, focus) {
  const inverse = root.getScreenCTM().inverse();
  const texts = measureText(root, f, focus);
  return { texts, lines: measureLines(root, f, inverse, owners(f, focus)),
    collisions: collisions(root, texts, inverse), width: root.viewBox.baseVal.width };
}

export const limits = { size: 5, line: 0.25, contrast: 3, ppi: 300 };
export const issueNames = {
  height: 'Figure height', file: 'File size', ratio: 'Page proportions',
  clip: 'Clipped text', labels: 'Overlapping labels', arrow: 'Arrow overlaps', size: 'Small text',
  large: 'Oversized text', line: 'Thin strokes', image: 'Image detail', contrast: 'Low contrast',
};

export function audit(measurements, mm, min = limits, journal) {
  const { texts, lines, collisions, images = [], width } = measurements;
  const pt = pointsPerUnit(mm, width);
  const issues = [];
  const add = (kind, t, detail, fix = null) => issues.push({ kind, ...t, detail, fix });
  for (const t of texts)
    if (t.outside > 0.05)
      add('clip', t, (t.outside * mm / width).toFixed(2) + ' mm outside the ' +
        (t.page ? 'panel' : 'figure'), fitCaption(t, texts));
  for (const t of labelOverlaps(texts))
    add('labels', t, t.coveredRole ? 'May cover ' + t.coveredRole + ' “' + t.other + '”' : 'May overlap “' + t.other + '”');
  for (const t of collisions) add('arrow', t, 'An arrow may cross this text');
  for (const t of texts) {
    // Panel letters have separate style guidance in Nature's instructions.
    if (journal?.skipPanelLetters && t.panelLetter) continue;
    const lo = t.units * pt, hi = (t.largestUnits ?? t.units) * pt;
    const target = journal ? ' · target ' + min.size + (journal.max ? '–' + journal.max : '+') + ' pt' : '';
    if (labelIssue(lo, min.size) === 'size') add('size', t, lo.toFixed(2) + ' pt' + target);
    if (journal && labelIssue(hi, min.size, journal.max) === 'large') add('large', t, hi.toFixed(2) + ' pt' + target);
  }
  for (const l of lines)
    if (l.units * pt < min.line - 1e-6) add('line', l, (l.units * pt).toFixed(2) + ' pt stroke');
  for (const image of images) {
    const ppi = image.density * 25.4 * width / mm;
    if (!ppi || ppi < min.ppi) add('image', image,
      ppi ? (ppi < 100 ? ppi.toFixed(1) : Math.round(ppi)) + ' effective ppi' : 'Source unavailable');
  }
  for (const t of texts)
    if (t.ratio && t.ratio < min.contrast) add('contrast', t, t.ratio.toFixed(1) + '∶1 estimated contrast');
  const smallest = texts.reduce((min, t) => Math.min(min, t.units * pt), Infinity);
  return { issues, smallest: texts.length ? smallest : null };
}
