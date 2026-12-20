import { byId, backShape, canDock, isTrack, dockPoint } from './library.js';
import { z } from 'zod';
import { reflowStyles } from './lettering.js';
import { mirrorEdit, validateLinks } from './panels.js';
import { proportional, validateRaster } from './raster.js';
import { citation } from './citations.js';

const id = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/);
const label = (max) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^\x00-\x1f\x7f]+$/);
export const colors = ['teal', 'blue', 'violet', 'gold', 'coral', 'slate', 'green', 'pink', 'white'];
export const shapes = [...byId.keys()];
export const relations = [
  'activates',
  'inhibits',
  'associates',
  'binds',
  'phosphorylates',
  'dephosphorylates',
  'translocates',
  'transcribes',
  'translates',
  'cleaves',
  'degrades',
  'reversible',
  'catalyzes',
  'indirect',
  'arrow',
  'line',
];
const hex = z.string().regex(/^(#[a-fA-F0-9]{6}|none|)$/);
const rotation = z.number().int().min(-360).max(360);
const shortText = z
  .string()
  .trim()
  .max(240)
  .regex(/^[^\x00-\x08\x0b-\x1f\x7f]*$/);
const offset = z.number().int().min(0).max(240);
const labelStyles = z.array(z.strictObject({
  style: z.enum(['italic', 'super', 'sub']), start: offset, end: offset,
})).max(480).optional();
export const fonts = ['Arial', 'Georgia', 'Verdana', 'Courier New', 'Helvetica', 'Times New Roman'];
const textSize = z.number().int().min(5).max(200);
const typography = z.strictObject({
  font: z.enum(fonts).optional(),
  marks: textSize.optional(),
  headings: textSize.optional(),
  legend: textSize.optional(),
});
const pixel = z.number().int().positive().max(1000000);
const pixels = z.strictObject({ w: pixel, h: pixel });
const entity = z.strictObject({
  id,
  pixels: pixels.nullish(),
  plotSize: z.strictObject({ w: z.number().positive().max(1e7), h: z.number().positive().max(1e7) }).nullish(),
  media: z
    .string()
    .regex(/^[0-9a-f]{32}$/)
    .optional(),
  trace: z
    .string()
    .max(60000)
    .regex(/^M[0-9 .L-]+$/)
    .optional(),
  label: shortText.min(1),
  labelStyles,
  shape: id.refine((v) => byId.has(v), 'Unknown shape. Use search_assets for a valid ID.'),
  color: z.enum(colors),
});
export const ports = ['auto', 'left', 'top', 'right', 'bottom'];
const size = z.number().int().min(0).max(5000);
const labelOffsets = {
  labelX: z.number().int().min(-5000).max(5000).default(0),
  labelY: z.number().int().min(-5000).max(5000).default(0),
};
const coord = z.number().int().min(0).max(10000);
const canvasSize = z.number().int().min(180).max(5000);
export const width = 440,
  height = 544;
const node = z.strictObject({
  id,
  entity: id,
  labelOverride: shortText.default(''),
  labelStyles,
  ...labelOffsets,
  x: coord,
  y: coord,
  w: size.default(0),
  h: size.default(0),
  rotation: rotation.default(0),
  flip: z.boolean().default(false),
  opacity: z.number().int().min(0).max(100).default(100),
  recolor: z
    .string()
    .max(10000)
    .regex(/^(?:#[a-f0-9]{6}:#[a-f0-9]{6}(?:,#[a-f0-9]{6}:#[a-f0-9]{6})*)?$/)
    .default(''),
  fill: hex.default(''),
  stroke: hex.default(''),
  textColor: hex.default(''),
  lineWidth: z.number().min(0).max(20).default(2),
  fontSize: textSize.default(17),
  font: z.enum(fonts).default('Arial'),
  bold: z.boolean().default(true),
  italic: z.boolean().default(false),
  placement: z.enum(['auto', 'center', 'top', 'bottom', 'left', 'right', 'hidden']).default('auto'),
  align: z.enum(['left', 'center', 'right']).default('center'),
  mark: z.enum(['', 'Ub', 'Ac', 'Me', 'GTP', 'GDP', '+', '−']).default(''),
  group: z.union([id, z.literal('')]).default(''),
  z: z.number().int().min(-100000).max(100000).default(0),
  dock: z.union([id, z.literal('')]).default(''),
  anchor: z.number().min(0).max(1).default(0.5),
  phosphorylated: z.boolean().default(false),
  locked: z.boolean().default(false),
  keepRatio: z.boolean().optional(),
  crop: pixels.extend({
    x: z.number().int().nonnegative(), y: z.number().int().nonnegative(),
  }).nullish(),
  bar: z.strictObject({
    pixelSize: z.number().positive().max(1e9),
    length: z.number().positive().max(1e9),
    unit: z.enum(['nm', 'µm', 'mm', 'cm']),
    color: z.enum(['white', 'black']),
    corner: z.enum(['bottom right', 'bottom left', 'top right', 'top left']),
  }).nullish(),
  syncPosition: z.boolean().optional(),
  syncStyle: z.boolean().optional(),
});
const edge = z.strictObject({
  id,
  from: id,
  to: id,
  relation: z.enum(relations),
  ...labelOffsets,
  hideLabel: z.boolean().default(false),
  fontSize: textSize.default(14),
  start: z.enum(ports).default('auto'),
  end: z.enum(ports).default('auto'),
  route: z.enum(['curve', 'elbow', 'straight']).default('curve'),
  label: shortText.default(''),
  labelStyles,
  stroke: hex.default(''),
  lineWidth: z.number().min(0.5).max(20).default(2.7),
  proposed: z.boolean().default(false),
  sources: z.array(z.strictObject({
    ref: z.string().trim().max(600).refine((s) => Boolean(citation(s)), 'Use a DOI, PMID or web URL.'),
    description: z.string().trim().max(600).regex(/^[^\x00-\x1f\x7f]*$/).default(''),
  })).max(20).optional(),
  bend: z.number().int().min(-4000).max(4000).default(0),
  note: z
    .string()
    .trim()
    .max(240)
    .regex(/^[^\x00-\x1f\x7f]*$/)
    .default(''),
});
const panel = z.strictObject({
  id,
  title: label(32),
  backdrop: z.enum(['cell', 'plain']),
  width: canvasSize.default(width),
  height: canvasSize.default(height),
  header: z.boolean().default(true),
  span: z.boolean().optional(),
  background: hex.default('#ffffff'),
  nodes: z.array(node).max(300),
  edges: z.array(edge).max(500),
});
const arrangement = z.strictObject({
  columns: z.number().int().min(1).max(16),
  gap: z.number().int().min(0).max(500),
  letters: z.enum(['upper', 'lower', 'number', 'none']),
});
const legendLabels = z.partialRecord(z.enum([...relations, 'Proposed', 'Phosphorylated']), label(60));
export const figure = z.strictObject({
  version: z.literal(1),
  title: label(64),
  legend: z.boolean().default(true),
  typography: typography.optional(),
  arrangement: arrangement.optional(),
  legendLabels: legendLabels.optional(),
  entities: z.array(entity).max(1200),
  panels: z.array(panel).min(1).max(16),
});

const operation = (op, fields) => z.strictObject({ op: z.literal(op), ...fields });
// Partial updates must never apply creation defaults to omitted fields.
const patch = (schema) =>
  z
    .strictObject(
      Object.fromEntries(
        Object.entries(schema.shape)
          .filter(([k]) => k !== 'id')
          .map(([key, s]) => [key, (s instanceof z.ZodDefault ? s.removeDefault() : s).optional()]),
      ),
    )
    .refine((x) => Object.keys(x).length > 0, 'Empty change');
const at = { panel: id };
export const operations = z
  .array(
    z.discriminatedUnion('op', [
      operation('setLegend', { visible: z.boolean(), labels: legendLabels.optional() }),
      operation('arrangePanels', { arrangement }),
      operation('orderPanels', { order: z.array(id).min(1).max(16) }),
      operation('styleText', {
        ...typography.shape, labels: textSize.optional(), arrows: textSize.optional(),
        enlargeOnly: z.boolean().optional(),
      }),
      operation('setTitle', { title: label(64) }),
      operation('addEntity', { entity }),
      operation('editEntity', { id, changes: patch(entity) }),
      operation('addPanel', panel.omit({ nodes: true, edges: true }).shape),
      operation('duplicatePanel', { ...at, id, title: label(32) }),
      operation('editPanel', {
        ...at,
        changes: patch(panel.omit({ nodes: true, edges: true })),
      }),
      operation('removePanel', at),
      operation('placeAsset', {
        ...at,
        id,
        asset: id,
        label: shortText.optional(),
        x: coord,
        y: coord,
        w: size.optional(),
        h: size.optional(),
        color: z.enum(colors).optional(),
      }),
      operation('addNode', { ...at, node }),
      operation('editNode', { ...at, id, changes: patch(node) }),
      operation('removeNode', { ...at, id }),
      operation('addEdge', { ...at, edge }),
      operation('editEdge', { ...at, id, changes: patch(edge) }),
      operation('removeEdge', { ...at, id }),
    ]),
  )
  .min(1)
  .max(1500);

export function get(items, id) {
  const item = items.find((i) => i.id === id);
  if (!item) throw Error('Unknown ID “' + id + '”');
  return item;
}
function unique(items) {
  const seen = new Set();
  for (const i of items) {
    if (seen.has(i.id)) throw Error('Duplicate ID “' + i.id + '”');
    seen.add(i.id);
  }
}
export function syncDocks(f, p) {
  for (const n of p.nodes.filter((n) => n.dock)) {
    const track = get(p.nodes, n.dock),
      shape = get(f.entities, track.entity).shape;
    if (!canDock(get(f.entities, n.entity).shape) || !isTrack(shape) || !track.w || !track.h)
      throw Error('Dock receptors or channels to a sized lipid bilayer.');
    const point = dockPoint(track, shape, n.anchor);
    if (point.x < 0 || point.y < 0 || point.x > 10000 || point.y > 10000)
      throw Error('Keep docked objects inside the workspace.');
    if (n.locked && (point.x !== n.x || point.y !== n.y || point.rotation !== n.rotation))
      throw Error('Unlock the attached object first.');
    Object.assign(n, point);
  }
}
function checkStyles(item, text) {
  if (item.labelStyles?.some((r) => r.start >= r.end || r.end > text.length))
    throw Error('Formatting must be inside the label.');
}
export function validate(input) {
  const f = figure.parse(input);
  unique(f.entities);
  for (const e of f.entities) {
    checkStyles(e, e.label);
    if (e.shape === 'image' && !e.media) throw Error('Local images must be inserted from the editor.');
    if (!e.pixels) delete e.pixels;
    if (!e.plotSize) delete e.plotSize;
    if ((e.pixels || e.plotSize) && e.shape !== 'image') throw Error('Only images have source dimensions.');
    if (e.pixels && e.plotSize) throw Error('Choose a vector plot or a raster image.');
    if (e.shape === 'ink' && !e.trace) throw Error('Missing freehand path.');
  }
  unique(f.panels);
  for (const p of f.panels) {
    unique([...p.nodes, ...p.edges]);
    syncDocks(f, p);
    for (const n of p.nodes) {
      const item = get(f.entities, n.entity);
      if (!n.crop) delete n.crop;
      if (!n.bar) delete n.bar;
      validateRaster(n, item);
      checkStyles(n, n.labelOverride);
    }
    for (const e of p.edges) {
      if (!e.sources?.length) delete e.sources;
      else if (new Set(e.sources.map((s) => citation(s.ref).url)).size < e.sources.length)
        throw Error('Use each source only once per interaction.');
      checkStyles(e, e.label);
      get(p.nodes, e.from);
      get(p.nodes, e.to);
      if (e.from === e.to) throw Error('Self-loops are unsupported');
    }
  }
  validateLinks(f);
  return f;
}
export const sample = () => {
  const ref = 'Reactome R-HSA-5673001 · simplified signaling pathway';
  const a = {
    id: 'A',
    title: 'Core cascade',
    backdrop: 'cell',
    nodes: [
      ['rtk', 92, 117],
      ['ras', 237, 158],
      ['raf', 299, 238],
      ['mek', 180, 290, true],
      ['erk', 125, 383, true],
      ['elk', 270, 458],
    ].map(([id, x, y, phosphorylated = false]) => ({ id, entity: id, x, y, phosphorylated })),
    edges: [
      ['rtk', 'ras', 32],
      ['ras', 'raf', -10],
      ['raf', 'mek', 0],
      ['mek', 'erk', 0],
      ['erk', 'elk', 12],
    ].map(([from, to, bend]) => ({
      id: from + '-' + to,
      from,
      to,
      bend,
      relation: 'activates',
      note:
        from === 'rtk'
          ? 'Indirect via adaptors and an exchange factor. ' + ref
          : to === 'elk'
            ? 'Simplified nuclear signaling · Reactome R-HSA-450282'
            : ref,
    })),
  };
  const b = structuredClone(a);
  b.id = 'B';
  b.title = 'Feedback hypothesis';
  b.edges.push({
    id: 'feedback',
    from: 'erk',
    to: 'raf',
    relation: 'inhibits',
    proposed: true,
    bend: 146,
    note: 'Illustrative hypothesis for editing practice. Verify in the relevant biological context.',
  });
  return validate({
    version: 1,
    title: 'MAPK signaling',
    entities: [
      ['rtk', 'RTK', 'receptor', 'teal'],
      ['ras', 'RAS', 'protein', 'gold'],
      ['raf', 'RAF', 'kinase', 'teal'],
      ['mek', 'MEK', 'kinase', 'blue'],
      ['erk', 'ERK', 'kinase', 'violet'],
      ['elk', 'ELK1', 'factor', 'coral'],
    ].map(([id, label, shape, color]) => ({ id, label, shape, color })),
    panels: [a, b],
  });
};

function applyChanges(item, changes, key = 'label') {
  if (key in changes && item.labelStyles && !('labelStyles' in changes))
    item.labelStyles = reflowStyles(item[key], changes[key], item.labelStyles);
  Object.assign(item, changes);
  if (!item.labelStyles?.length) delete item.labelStyles;
}
function styleText(f, style) {
  const size = (original, wanted) => style.enlargeOnly ? Math.max(original, wanted) : wanted;
  const type = f.typography || {};
  if (style.font) type.font = style.font;
  for (const [key, initial] of [['marks', 14], ['headings', 20], ['legend', 15]])
    if (style[key]) type[key] = size(type[key] ?? initial, style[key]);
  if (Object.keys(type).length) f.typography = type;
  for (const p of f.panels) {
    for (const n of p.nodes) {
      if (style.font) n.font = style.font;
      if (style.labels) n.fontSize = size(n.fontSize, style.labels);
    }
    if (style.arrows) for (const e of p.edges) e.fontSize = size(e.fontSize, style.arrows);
  }
}
export function apply(input, raw) {
  const f = validate(input),
    ops = operations.parse(raw);
  for (const action of ops) {
    const { op, id, changes, title } = action;
    const p = action.panel && get(f.panels, action.panel);
    switch (op) {
      case 'styleText':
        styleText(f, action);
        break;
      case 'setLegend':
        f.legend = action.visible;
        if (action.labels) {
          if (Object.keys(action.labels).length) f.legendLabels = action.labels;
          else delete f.legendLabels;
        }
        break;
      case 'arrangePanels':
        f.arrangement = action.arrangement;
        break;
      case 'orderPanels':
        if (action.order.length !== f.panels.length) throw Error('Include every panel exactly once.');
        f.panels = action.order.map((id) => get(f.panels, id));
        break;
      case 'setTitle':
        f.title = title;
        break;
      case 'addEntity':
        f.entities.push(action.entity);
        break;
      case 'editEntity':
        applyChanges(get(f.entities, id), changes);
        break;
      case 'addPanel':
        {
          const { op, ...spec } = action;
          f.panels.push({ ...spec, nodes: [], edges: [] });
        }
        break;
      case 'duplicatePanel':
        f.panels.push({ ...structuredClone(p), id, title });
        break;
      case 'editPanel':
        Object.assign(p, changes);
        if (!p.span) delete p.span;
        break;
      case 'removePanel':
        f.panels.splice(f.panels.indexOf(p), 1);
        break;
      case 'placeAsset': {
        const a = byId.get(action.asset);
        if (!a || action.asset === 'image' || action.asset === 'ink')
          throw Error('Unknown asset. Call search_assets for available IDs.');
        f.entities.push({
          id,
          label: action.label || a.label,
          shape: a.id,
          color: action.color || a.color,
        });
        p.nodes.push(
          node.parse({
            id,
            entity: id,
            x: action.x,
            y: action.y,
            w: action.w || a.w,
            h: action.h || a.h,
            placement: action.label && a.placement === 'hidden' ? 'bottom' : a.placement,
            z: backShape(a.id) ? -5 : 0,
            bold: a.id !== 'text',
            font: f.typography?.font,
          }),
        );
        break;
      }
      case 'addNode':
        p.nodes.push(action.node);
        break;
      case 'editNode': {
        const n = get(p.nodes, id);
        const entity = get(f.entities, changes.entity || n.entity);
        if ((entity.pixels || entity.plotSize) && (changes.keepRatio ?? n.keepRatio) !== false) {
          const ratio = ('crop' in changes ? changes.crop : n.crop) || entity.pixels || entity.plotSize;
          if (('w' in changes) !== ('h' in changes) || (changes.keepRatio && n.keepRatio === false && !changes.h)) {
            const axis = 'h' in changes ? 'h' : 'w';
            Object.assign(changes, proportional(ratio, axis, changes[axis] || n[axis]));
          }
        }
        if (n.locked && ['x', 'y', 'w', 'h', 'rotation', 'dock', 'anchor'].some((k) => k in changes))
          throw Error('Unlock ' + id + ' before moving it');
        if (n.dock && changes.dock !== '' && ('x' in changes || 'y' in changes || 'rotation' in changes))
          throw Error('Move the attachment using anchor, or detach by setting dock to an empty string.');
        mirrorEdit(f, n, changes);
        applyChanges(n, changes, 'labelOverride');
        break;
      }
      case 'removeNode': {
        const n = get(p.nodes, id);
        if (n.locked) throw Error('Unlock ' + id + ' before removing it');
        if (p.edges.some((e) => e.from === id || e.to === id))
          throw Error('Remove connected edges first');
        p.nodes.splice(p.nodes.indexOf(n), 1);
        break;
      }
      case 'addEdge':
        p.edges.push(action.edge);
        break;
      case 'editEdge':
        applyChanges(get(p.edges, id), changes);
        break;
      case 'removeEdge':
        p.edges.splice(p.edges.indexOf(get(p.edges, id)), 1);
        break;
    }
  }
  return validate(f);
}

export function diff(before, after) {
  const rows = [];
  function compare(a, b, fields, path) {
    for (const key of fields)
      if (a[key] !== b[key] && (typeof a[key] !== 'object' || JSON.stringify(a[key]) !== JSON.stringify(b[key])))
        rows.push({ path: path + '.' + key, before: a[key], after: b[key] });
  }
  function list(a, b, path, comparePair) {
    for (const old of a) {
      const item = b.find((el) => el.id === old.id);
      if (!item) rows.push({ path: path + old.id, before: old });
      else if (comparePair) comparePair(old, item, path + old.id);
      else compare(old, item, [...new Set([...Object.keys(old), ...Object.keys(item)])], path + old.id);
    }
    for (const item of b)
      if (!a.some((el) => el.id === item.id)) rows.push({ path: path + item.id, after: item });
  }
  compare(before, after, ['title', 'legend', 'legendLabels', 'arrangement'], 'figure');
  const a = before.panels.map((p) => p.id), b = after.panels.map((p) => p.id);
  if (a.filter((id) => b.includes(id)).join() !== b.filter((id) => a.includes(id)).join())
    rows.push({ path: 'figure.panelOrder', before: a.join(' · '), after: b.join(' · ') });
  compare(before.typography || {}, after.typography || {}, Object.keys(typography.shape), 'figure.typography');
  list(before.entities, after.entities, 'entities.');
  list(before.panels, after.panels, 'panels.', (a, b, path) => {
    compare(a, b, ['title', 'backdrop', 'width', 'height', 'header', 'background', 'span'], path);
    for (const group of ['nodes', 'edges']) list(a[group], b[group], path + '.' + group + '.');
  });
  return rows;
}
export function explain(error) {
  return (
    error.issues
      ?.slice(0, 3)
      .map((i) => i.path.join('.') + ' ' + i.message)
      .join(' · ') || error.message
  );
}
export function displayed(entities, n) {
  const e = get(entities, n.entity);
  return n.labelOverride ? { ...e, label: n.labelOverride, labelStyles: n.labelStyles } : e;
}
export function nextId(list, base) {
  let result = base,
    i = 2;
  while (list.some((x) => x.id === result)) result = base.slice(0, 35) + '_' + i++;
  return result;
}
export function examples(f) {
  const b = f.panels[1]?.id === 'B' ? f.panels[1] : null,
    has = (p, id) => p?.nodes.some((n) => n.id === id);
  const list = [];
  if (has(b, 'mek') && !has(b, 'blocker')) {
    list.push({
      title: 'Add a MEK inhibitor',
      summary: 'Place the inhibitor and connect it to MEK in panel B only.',
      ops: [
        ...(f.entities.some((e) => e.id === 'blocker')
          ? []
          : [
              {
                op: 'addEntity',
                entity: { id: 'blocker', label: 'MEKi', color: 'coral', shape: 'inhibitor' },
              },
            ]),
        { op: 'addNode', panel: 'B', node: { id: 'blocker', entity: 'blocker', x: 61, y: 254 } },
        {
          op: 'addEdge',
          panel: 'B',
          edge: {
            id: 'block-mek',
            from: 'blocker',
            to: 'mek',
            relation: 'inhibits',
            note: 'Illustrative intervention. Downstream states have not been inferred.',
          },
        },
      ],
    });
  }
  const erk = f.entities.find((e) => e.id === 'erk');
  if (erk && f.panels.some((p) => p.nodes.some((n) => n.entity === 'erk'))) {
    const label = erk.label === 'ERK1/2' ? 'ERK' : 'ERK1/2';
    list.push({
      title: 'Rename ' + erk.label + ' to ' + label,
      summary: 'Update every copy using the shared label. Keep positions and local labels.',
      ops: [{ op: 'editEntity', id: 'erk', changes: { label } }],
    });
  }
  const feedback = b?.edges.find((e) => e.id === 'feedback');
  if (feedback)
    list.push({
      title: 'Remove the feedback loop',
      summary: 'Delete the proposed interaction in B. Preserve all molecules.',
      ops: [{ op: 'removeEdge', panel: 'B', id: 'feedback' }],
    });
  if (f.panels.length < 16) {
    const p = f.panels[0],
      id = nextId(
        f.panels,
        'ABCDEFGHIJKLMNOP'.split('').find((c) => !f.panels.some((p) => p.id === c)),
      );
    list.push({
      title: 'Make a comparison panel',
      summary: 'Copy the first layout and keep the molecule names linked.',
      ops: [{ op: 'duplicatePanel', panel: p.id, id, title: 'Comparison' }],
    });
  }
  return list;
}

// Compact tool responses round-trip through validate() with no loss of appearance.
// Derive defaults from the actual schemas so unrecognized or new fields are retained.
function shortened(schema) {
  const defaults = new Map(
    Object.entries(schema.shape)
      .filter(([, rule]) => rule instanceof z.ZodDefault)
      .map(([key, rule]) => [key, rule.parse(undefined)]),
  );
  return (item) =>
    Object.fromEntries(
      Object.entries(item).filter(([k, v]) => !defaults.has(k) || defaults.get(k) !== v),
    );
}
const compactNode = shortened(node),
  compactEdge = shortened(edge);
export function compactFigure(f) {
  return {
    ...f,
    panels: f.panels.map((p) => ({
      ...p,
      nodes: p.nodes.map(compactNode),
      edges: p.edges.map(compactEdge),
    })),
  };
}
