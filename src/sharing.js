import { displayed, validate } from './model.js';
import { byId } from './library.js';
import { dimensions } from './art.js';
import { imageKeys, verifyImages } from './media.js';
import { legendTypes } from './render.js';
import { sourceKey } from './citations.js';

// Only for Motif-generated SVG. Object IDs can originate in a private sketch.
// Keep real SVG ids, clip paths, gradients, editable text and image hrefs intact.
export function artworkSVG(svg) {
  return svg.replace(/ data-(?:node|edge|panel|title|caption|scale-bar|plot-row)="[^"]*"/g, '');
}

export function sharingSummary(f) {
  const used = new Set(f.panels.flatMap((p) => p.nodes.map((n) => n.entity)));
  return {
    unused: f.entities.length - used.size,
    notes: f.panels.reduce((n, p) => n + p.edges.filter((e) => e.note).length, 0),
    images: imageKeys(f),
  };
}

// Build a new graph instead of anonymizing the editor's own copy. Node IDs are
// scoped to a panel, while entity and media references span the entire figure.
export function sharedProject(input, options = {}, readImage = () => null) {
  const { title = input.title, includeNotes, includeImages } = options;
  const f = validate(input);
  f.title = title;
  if (f.legendLabels) {
    const used = f.legend ? legendTypes(f.panels) : [];
    for (const key of Object.keys(f.legendLabels)) if (!used.includes(key)) delete f.legendLabels[key];
    if (!Object.keys(f.legendLabels).length) delete f.legendLabels;
  }
  const originals = includeImages ? verifyImages(f, readImage) : {};
  const files = {}, keys = new Map(), entities = new Map(), visibleLabels = new Set();
  for (const [i, p] of f.panels.entries()) {
    p.id = String.fromCharCode(65 + i);
    if (!p.header) p.title = 'Panel ' + (i + 1);
    const nodes = new Map(p.nodes.map((n, j) => [n.id, 'object' + (j + 1)]));
    const groups = new Map();
    for (const n of p.nodes) {
      const e = displayed(f.entities, n);
      const hidden = !n.opacity || n.textColor === 'none' ||
        (n.placement === 'auto' ? byId.get(e.shape).placement : n.placement) === 'hidden';
      if (!entities.has(n.entity)) entities.set(n.entity, 'entity' + (entities.size + 1));
      if (!hidden && !n.labelOverride) visibleLabels.add(n.entity);
      if (hidden) {
        // Legacy nodes can infer their width from a name that is about to be removed.
        if (!n.w || !n.h) [n.w, n.h] = dimensions(e, n);
        n.placement = 'hidden';
        n.labelOverride = '';
        delete n.labelStyles;
      }
      if (e.shape === 'image' && !includeImages) {
        delete n.crop;
        delete n.bar;
        delete n.keepRatio;
        [n.w, n.h] = dimensions(e, n);
        n.placement = 'center';
        n.labelOverride = '';
        delete n.labelStyles;
        n.labelX = n.labelY = 0;
        n.fill = '#f0f4fa';
        n.stroke = '#90a3b9';
        n.textColor = '#40566e';
        n.fontSize = Math.max(5, Math.min(15, Math.floor(n.w / 9)));
      }
      n.id = nodes.get(n.id);
      n.entity = entities.get(n.entity);
      if (n.dock) n.dock = nodes.get(n.dock);
      if (n.group) {
        if (!groups.has(n.group)) groups.set(n.group, 'group' + (groups.size + 1));
        n.group = groups.get(n.group);
      }
    }
    for (const [j, e] of p.edges.entries()) {
      if (e.sources) {
        e.sources = e.sources.filter((source, k) => options.references?.has(sourceKey(i, j, k)));
        if (!e.sources.length) delete e.sources;
      }
      e.id = 'link' + (j + 1);
      e.from = nodes.get(e.from);
      e.to = nodes.get(e.to);
      if (e.hideLabel) {
        e.label = '';
        delete e.labelStyles;
      }
      if (!includeNotes) e.note = '';
    }
  }
  f.entities = f.entities.filter((e) => entities.has(e.id));
  for (const e of f.entities) {
    if (!visibleLabels.has(e.id)) {
      e.label = byId.get(e.shape).name;
      delete e.labelStyles;
    }
    e.id = entities.get(e.id);
    if (e.shape === 'image' && includeImages) {
      if (!keys.has(e.media)) keys.set(e.media, crypto.randomUUID().replaceAll('-', ''));
      files[keys.get(e.media)] = originals[e.media];
      e.media = keys.get(e.media);
    } else {
      if (e.shape === 'image') {
        e.shape = 'rect';
        e.label = 'Image omitted';
        delete e.labelStyles;
      }
      delete e.media;
      delete e.pixels;
      delete e.plotSize;
    }
    if (e.shape !== 'ink') delete e.trace;
  }
  return { ...validate(f), ...(keys.size ? { images: files } : {}) };
}
