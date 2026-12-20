import { encodePlot } from './plot.js';

const ns = 'http://www.w3.org/2000/svg';
const bad = (reason) => { throw Error(reason + ' Export a simple SVG with inline styling and text or use PNG.'); };
const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/;
function number(value, fallback) {
  if (value == null || value === '') {
    if (fallback !== undefined) return fallback;
    bad('The SVG is missing a dimension.');
  }
  const match = String(value).trim().match(numeric);
  if (!match) bad('Unsupported SVG length.');
  const unit = String(value).trim().slice(match[0].length);
  const factor = new Map([['', 1], ['px', 1], ['pt', 96 / 72], ['mm', 96 / 25.4], ['cm', 96 / 2.54], ['in', 96]]).get(unit);
  if (factor === undefined) bad('Use absolute SVG lengths.');
  return Number(match[0]) * factor;
}
const list = (s) => s.trim().split(/[\s,]+/).map((x) => number(x));
const read = (el, key) => el.getAttribute(key);
const at = (el, key) => number(read(el, key), 0);
const rect = (el) => [at(el, 'x'), at(el, 'y'), number(read(el, 'width')), number(read(el, 'height'))];
const array = (m) => m.isIdentity ? undefined : [m.a, m.b, m.c, m.d, m.e, m.f];
function transform(el, parent) {
  if (!read(el, 'transform')) return parent;
  const transforms = el.transform?.baseVal;
  if (!transforms?.numberOfItems) bad('Invalid SVG transform.');
  let matrix = parent;
  for (let i = 0; i < transforms.numberOfItems; i++) {
    const m = transforms.getItem(i).matrix;
    matrix = matrix.multiply(new DOMMatrix([m.a, m.b, m.c, m.d, m.e, m.f]));
  }
  return matrix;
}

function pathData(el) {
  switch (el.localName) {
    case 'path': return (read(el, 'd') || '').trim().replace(/\s+/g, ' ');
    case 'rect': {
      const [x, y, w, h] = rect(el);
      if (at(el, 'rx') || at(el, 'ry')) bad('Rounded plot rectangles are unsupported.');
      return `M${x} ${y}h${w}v${h}h${-w}Z`;
    }
    case 'line': return `M${at(el, 'x1')} ${at(el, 'y1')}L${at(el, 'x2')} ${at(el, 'y2')}`;
    case 'circle':
    case 'ellipse': {
      const x = at(el, 'cx'), y = at(el, 'cy');
      const a = at(el, 'r') || at(el, 'rx'), b = at(el, 'r') || at(el, 'ry');
      return `M${x - a} ${y}a${a} ${b} 0 1 0 ${a * 2} 0a${a} ${b} 0 1 0 ${-a * 2} 0Z`;
    }
    case 'polyline':
    case 'polygon': {
      const coords = list(read(el, 'points') || '');
      if (!coords.length || coords.length % 2) bad('Invalid SVG points.');
      return 'M' + coords.join(' ') + (el.localName === 'polygon' ? 'Z' : '');
    }
    default: bad('Unsupported plot element “' + el.localName.slice(0, 40) + '”.');
  }
}

const properties = new Set([
  'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'font-size', 'font-family', 'font-weight',
  'font-style', 'text-anchor', 'dominant-baseline', 'opacity', 'clip-path', 'visibility', 'display',
]);
function presentation(el, inherited) {
  const result = { ...inherited };
  delete result['clip-path'];
  delete result.opacity;
  for (const name of properties) {
    const value = el.style?.getPropertyValue(name) || read(el, name);
    if (value && value !== 'inherit') result[name] = value.trim();
  }
  return result;
}

export function importPlot(xml) {
  if (xml.length > 2000000) bad('Simplify the SVG to under 2 MB.');
  // The XML document is detached. Only numeric data and allow-listed
  // presentation values are read. No original markup is copied to the page.
  xml = xml.replace(/<!DOCTYPE\s+svg\s+PUBLIC\s+"-\/\/W3C\/\/DTD SVG 1\.1\/\/EN"\s+"https?:\/\/www\.w3\.org\/Graphics\/SVG\/1\.1\/DTD\/svg11\.dtd"\s*>/i, '');
  if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|<(?:\w+:)?(?:script|foreignObject|image|iframe|object|animate\w*|set|filter)\b/i.test(xml))
    bad('The file contains embedded, interactive or external content.');
  const doc = new DOMParser().parseFromString(xml, 'image/svg+xml'), root = doc.documentElement;
  if (doc.querySelector('parsererror') || root.localName !== 'svg' || root.namespaceURI !== ns)
    bad('Choose a valid SVG plot.');
  if (doc.getElementsByTagName('*').length > 10000) bad('The plot has too many elements.');
  const view = read(root, 'viewBox') ? list(read(root, 'viewBox')) : [0, 0, number(read(root, 'width')), number(read(root, 'height'))];
  if (view.length !== 4 || !(view[2] > 0 && view[3] > 0)) bad('The SVG needs a positive viewBox.');
  const context = document.createElement('canvas').getContext('2d');
  const color = (v) => {
    if (v === 'none') return v;
    if (!/^(?:#[a-f0-9]{3,8}|[a-z]+|rgba?\([0-9,.%\s]+\))$/i.test(v) ||
        !CSS.supports('color', v) || /^(?:currentcolor|inherit|unset|initial|revert)$/i.test(v)) bad('Use solid SVG colors.');
    context.fillStyle = v;
    if (context.fillStyle.startsWith('#')) return context.fillStyle;
    const rgba = context.fillStyle.match(/[\d.]+/g).map(Number);
    return '#' + rgba.map((part, i) => Math.round(i === 3 ? part * 255 : part).toString(16).padStart(2, '0')).join('');
  };
  const defaults = { fill: 'black', stroke: 'none', 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter' };
  for (const el of doc.querySelectorAll('*')) {
    if (el.closest('metadata')) continue;
    if (el.namespaceURI !== ns) bad('Unexpected non-SVG content.');
    if (el.localName === 'style') {
      const css = el.textContent.replace(/\s+/g, '');
      if (css && !/^\*\{stroke-linejoin:round;stroke-linecap:butt;?\}$/.test(css))
        bad('This plot uses a stylesheet.');
      if (css) defaults['stroke-linejoin'] = 'round';
    }
    for (const a of el.attributes) {
      if (/^on/i.test(a.localName) || (a.localName === 'href' && !/^#[\w.:-]+$/.test(a.value)))
        bad('Interactive elements and external links are unsupported.');
      if (/^(?:mask|filter|marker|vector-effect|textLength|rotate|letter-spacing)/.test(a.localName) ||
          (a.localName !== 'clip-path' && a.localName !== 'style' && /url\s*\(/i.test(a.value)))
        bad('Unsupported SVG appearance.');
    }
    if (el.style && [...el.style].some((name) => !properties.has(name) && !/^font-|^stroke-miterlimit$|^white-space$|^line-height$/.test(name)))
      bad('This plot uses unsupported styles.');
  }
  const items = [];
  function visit(el, parent, previous, clip, depth = 0) {
    if (depth > 40 || items.length >= 4000) bad('Simplify the plot before importing.');
    const tag = el.localName;
    if (['defs', 'style', 'metadata', 'desc', 'title', 'clipPath'].includes(tag)) return;
    const style = presentation(el, previous);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return;
    const m = transform(el, parent);
    if (style['clip-path'] && style['clip-path'] !== 'none') {
      const match = style['clip-path'].match(/^url\(["']?#([\w.:-]+)["']?\)$/);
      const def = match && doc.getElementById(match[1]);
      if (clip || def?.localName !== 'clipPath' || def.children.length !== 1 ||
          def.firstElementChild.localName !== 'rect' || read(def, 'clipPathUnits') === 'objectBoundingBox')
        bad('Use simple rectangular plot clips.');
      const box = def.firstElementChild;
      clip = { box: rect(box), transform: array(transform(box, transform(def, m))) };
    }
    if (el === root || tag === 'g') {
      if (Number(style.opacity ?? 1) !== 1) bad('Group opacity is unsupported.');
      for (const child of el.children) visit(child, m, style, clip, depth + 1);
      return;
    }
    if (tag === 'use') {
      const id = read(el, 'href') || el.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      const def = id?.startsWith('#') && doc.getElementById(id.slice(1));
      if (!def || !['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line'].includes(def.localName))
        bad('Use paths for plot symbols.');
      return visit(def, m.translate(at(el, 'x'), at(el, 'y')), style, clip, depth + 1);
    }
    const item = {
      transform: array(m), clip, fill: color(style.fill), stroke: color(style.stroke),
      width: number(style['stroke-width'], 1), cap: style['stroke-linecap'], join: style['stroke-linejoin'],
      rule: style['fill-rule'],
    };
    for (const [key, prop] of [['opacity', 'opacity'], ['fillOpacity', 'fill-opacity'], ['strokeOpacity', 'stroke-opacity'], ['offset', 'stroke-dashoffset']])
      if (style[prop]) item[key] = number(style[prop]);
    if (style['stroke-dasharray'] && style['stroke-dasharray'] !== 'none') item.dash = list(style['stroke-dasharray']);
    if (tag === 'text') {
      if (el.children.length) bad('Use plain SVG text without nested character spans.');
      const text = el.textContent.trim().replace(/\s+/g, ' ');
      if (!text) return;
      const weight = style['font-weight'] || 'normal';
      items.push({ ...item, type: 'text', x: at(el, 'x') + at(el, 'dx'), y: at(el, 'y') + at(el, 'dy'),
        text, size: number(style['font-size'], 16), font: style['font-family'] || 'Arial',
        weight: weight === 'normal' ? 400 : weight === 'bold' ? 700 : Number(weight),
        italic: ['italic', 'oblique'].includes(style['font-style']),
        anchor: style['text-anchor'] || 'start', baseline: style['dominant-baseline'] });
    } else {
      const d = pathData(el);
      if (d) items.push({ ...item, type: 'path', d });
    }
  }
  visit(root, new DOMMatrix(), defaults);
  if (!items.length) bad('The plot has no supported visible elements.');
  try { return encodePlot({ view, items }); }
  catch { bad('The plot contains unsupported geometry or text.'); }
}
