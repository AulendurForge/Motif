import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Resvg } from '@resvg/resvg-js';
import { assets, byId, searchAssets } from '../src/library.js';

import { apply, validate, relations, sample, operations } from '../src/model.js';
import { render, geometry, thumb, warnings } from '../src/render.js';
import { templates, blank, signaling } from '../src/templates.js';
import { motifs, expandMotif, motifFigure } from '../src/motifs.js';
import { embeddedColors, artwork } from '../src/art.js';
import { checkImage, verifyImages } from '../src/media.js';
import { initial, update, propose } from '../src/history.js';

test('Catalog IDs and sanitized offline artwork are valid for browser and native renderers', () => {
  assert.equal(assets.length, 360);
  assert.equal(assets.filter((a) => a.body).length, 293);
  assert.equal(new Set(assets.map((a) => a.id)).size, assets.length);
  assert.ok(searchAssets('mitochond').length > 1);
  const parts = [];
  for (const [i, a] of assets.entries()) {
    assert.match(a.id, /^[a-zA-Z][\w-]{0,39}$/);
    assert.ok(a.h > 0 && a.w > 0);
    if (a.body) {
      assert.match(a.source, /^static\/icons\/cc-0\//);
      assert.ok(a.author);
      assert.doesNotMatch(
        a.body,
        /<(?:script|foreignObject|image|style)\b|\bon\w+=|(?:javascript|https?|data):/i,
      );
    }
    const s = decodeURIComponent(thumb(a).split(',').slice(1).join(','));
    assert.doesNotMatch(s, /NaN|undefined|Infinity/);
    const r = Math.min(80 / a.w, 80 / a.h);
    parts.push(
      '<g transform="translate(' +
        ((i % 15) * 96 + 48) +
        ' ' +
        (Math.floor(i / 15) * 96 + 48) +
        ') scale(' +
        r +
        ')">' +
        s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>')).replaceAll('thumb', 'item' + i + 's') +
        '</g>',
    );
  }
  const height = Math.ceil(assets.length / 15) * 96;
  const img = new Resvg(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="' +
      height +
      '">' +
      parts.join('') +
      '</svg>',
  ).render();
  const pixels = img.pixels;
  const empty = assets.filter((a, i) => {
    for (let x = 0; x < 96; x++)
      for (let y = 0; y < 96; y++) {
        if (pixels[((Math.floor(i / 15) * 96 + y) * 1440 + (i % 15) * 96 + x) * 4 + 3] > 0) return false;
      }
    return true;
  });
  assert.deepEqual(
    empty.map((a) => a.name),
    [],
  );
});
test('Every template and assembly is a valid, editable vector document', () => {
  for (const f of [...templates.map((t) => t[2]()), ...motifs.map(motifFigure)]) {
    assert.deepEqual(validate(f), f);
    assert.deepEqual(warnings(f), []);
    const output = render(f);
    assert.doesNotMatch(output, /NaN|undefined|Infinity|data-controls|data-port=/);
  }
  let doc = blank();
  for (const m of motifs) {
    const { ops, ids } = expandMotif(doc, doc.panels[0], m.id);
    doc = apply(doc, ops);
    const group = doc.panels[0].nodes.filter((n) => ids.includes(n.id));
    assert.ok(group.length >= 2);
    assert.equal(new Set(group.map((n) => n.group)).size, 1);
  }
});
test('A resized, moved and rotated bilayer carries the receptor and respects locks', () => {
  const f = signaling();
  const op = (id, changes) => ({ op: 'editNode', panel: 'A', id, changes });
  const next = apply(f, [op('membrane', { x: 500, y: 300, w: 600, rotation: 90 })]);
  const r = next.panels[0].nodes.find((n) => n.id === 'rtk');
  assert.equal(r.x, 500);
  assert.equal(r.y, 78);
  assert.equal(r.rotation, 90);
  assert.throws(() => apply(f, [op('rtk', { locked: true }), op('membrane', { y: 217 })]), /Unlock/);
  assert.throws(() => apply(f, [op('rtk', { x: 160 })]), /detach/);
  assert.throws(() => apply(f, [op('rtk', { dock: 'erk' })]), /bilayer/);
  assert.ok(apply(f, [op('rtk', { dock: '', x: 212 })]));
});
test('MCP asset placement can be followed by formatting and all kinds of connectors', () => {
  const f = apply(blank(), [
    { op: 'placeAsset', panel: 'A', id: 'one', asset: 'kinase', x: 180, y: 210 },
    { op: 'placeAsset', panel: 'A', id: 'two', asset: 'protein', x: 640, y: 460 },
    { op: 'addEdge', panel: 'A', edge: { id: 'link', from: 'one', to: 'two', relation: 'activates' } },
  ]);
  for (const relation of relations)
    for (const route of ['curve', 'straight', 'elbow']) {
      const next = apply(f, [
        {
          op: 'editEdge',
          panel: 'A',
          id: 'link',
          changes: { relation, route, start: 'bottom', end: 'top', bend: 25 },
        },
      ]);
      const p = next.panels[0],
        g = geometry(p, p.edges[0], next.entities);
      assert.equal(g.start.x, 180);
      assert.equal(g.end.x, 640);
      assert.doesNotMatch(render(next), /NaN|Infinity/);
    }
});
test('Color replacements are local and reject arbitrary paint expressions', () => {
  const a = byId.get('bio-2fb620b723'),
    key = embeddedColors(a)[0];
  const f = apply(blank(), [{ op: 'placeAsset', panel: 'A', id: 'art', asset: a.id, x: 100, y: 100 }]);
  const c = apply(f, [
    { op: 'editNode', panel: 'A', id: 'art', changes: { recolor: key + ':#1122dd' } },
  ]);
  assert.ok(render(c).includes('#1122dd'));
  assert.ok(!render(f).includes('#1122dd'));
  assert.throws(() =>
    apply(f, [{ op: 'editNode', panel: 'A', id: 'art', changes: { recolor: key + ':url(x)' } }]),
  );
});
test('MCP edits cannot silently move attached items after a conflicting change', () => {
  const f = signaling(),
    state = initial(f);
  const edit = (id, changes) => [{ op: 'editNode', panel: 'A', id, changes }];
  const after = update(
    state,
    { action: 'apply', baseRevision: 1, operations: edit('rtk', { anchor: 0.2 }) },
    'Editor',
  );
  assert.throws(() => propose(after, 1, edit('membrane', { w: 800 })), /Conflict/);
  assert.ok(propose(after, 1, edit('erk', { rotation: 20 })).rebased);
});
test('Legacy diagrams open without explicit dimensions, text attributes or legend', () => {
  const f = sample();
  delete f.legend;
  for (const p of f.panels) {
    for (const k of ['width', 'height', 'background', 'header']) delete p[k];
    for (const n of p.nodes)
      for (const key of Object.keys(n))
        if (!['x', 'y', 'id', 'entity', 'phosphorylated', 'locked', 'labelOverride'].includes(key))
          delete n[key];
  }
  const upgraded = validate(f);
  assert.equal(upgraded.panels[1].width, 440);
  assert.ok(upgraded.legend);
  assert.deepEqual(warnings(upgraded), []);
});
test('Media accepts local PNG and JPEG payloads only', () => {
  for (const value of [
    'https://external.invalid',
    'data:image/svg+xml,<svg/>',
    'data:text/html,',
    'data:image/jpeg;base64,zzz',
    'data:image/png;base64,iVBORw0KGgo" onload="',
  ]) {
    assert.throws(() => checkImage('a'.repeat(32), value));
  }
});

import { selectionProject, placement } from '../src/fragments.js';
test('A saved assembly keeps internal links, independent IDs, attachments and labels', () => {
  const original = signaling(),
    p = original.panels[0];
  const part = selectionProject(original, p, ['membrane', 'rtk', 'ligand', 'ras', 'raf']);
  assert.equal(part.entities.length, 5);
  assert.equal(part.panels[0].edges.length, 2);
  const { operations, ids } = placement(original, p, part, { x: 540, y: 455 });
  const next = apply(original, operations),
    inserted = next.panels[0].nodes.filter((n) => ids.includes(n.id));
  assert.equal(inserted.length, 5);
  assert.equal(new Set(inserted.map((n) => n.group)).size, 1);
  assert.ok(inserted[0].group);
  assert.equal(inserted.find((n) => n.id === 'rtk_2').dock, 'membrane_2');
  assert.equal(next.panels[0].edges.at(-1).from, 'ras_2');
  assert.equal(next.panels[0].edges.at(-1).note, p.edges[1].note);
  assert.equal(selectionProject(original, p, ['rtk']).panels[0].nodes[0].dock, '');
  assert.equal(p.nodes.length, 20);
  assert.equal(p.edges.length, 5);
  assert.throws(() => selectionProject(original, p, []), /at least/);
});
test('A label drag is independent of moving a molecule or rerouting an arrow', () => {
  const f = signaling(),
    first = { op: 'editNode', panel: 'A', id: 'raf', changes: { labelX: 14, labelY: 25 } };
  const moved = update(
    initial(f),
    {
      action: 'apply',
      baseRevision: 1,
      operations: [{ op: 'editNode', panel: 'A', id: 'raf', changes: { x: 450, y: 350 } }],
    },
    'Editor',
  );
  const merged = propose(moved, 1, [
    first,
    {
      op: 'editEdge',
      panel: 'A',
      id: 'raf-mek',
      changes: { label: 'Activation test', labelX: -15, labelY: 10, fontSize: 21 },
    },
  ]);
  const n = merged.figure.panels[0].nodes.find((n) => n.id === 'raf');
  assert.equal(n.x, 450);
  assert.equal(n.labelX, 14);
  assert.equal(n.labelY, 25);
  assert.match(render(merged.figure), /Activation test/);
  const hidden = apply(merged.figure, [
    { op: 'editEdge', panel: 'A', id: 'raf-mek', changes: { hideLabel: true } },
  ]);
  assert.doesNotMatch(render(hidden), /Activation test/);
});

import { planSketch, parseSketch } from '../src/sketch.js';
test('Pathway sketches place short branches beside targets, merge repeated names and route feedback', () => {
  const f = signaling(),
    source = 'RAS → RAF -> MEK → ERK\nInhibitor -| MEK\nERK ⊣ RAF';
  for (const vertical of [true, false]) {
    const plan = planSketch(f, { source, vertical });
    const next = apply(f, plan.operations),
      p = next.panels[1];
    assert.equal(p.nodes.length, 5);
    assert.equal(p.edges.length, 5);
    const coord = (name) => p.nodes.find((n) => n.id === name)[vertical ? 'y' : 'x'];
    assert.equal(coord('Inhibitor'), coord('RAF'));
    assert.ok(coord('MEK') > coord('RAF'));
    assert.equal(p.edges[3].bend, 0);
    assert.ok(p.edges[4].bend > 0);
    assert.equal(p.edges[3].relation, 'inhibits');
    assert.deepEqual(next.panels[0], f.panels[0]);
    assert.deepEqual(warnings(next), []);
    assert.doesNotMatch(render(next), /NaN|undefined/);
  }
  const names = relations.map((r, i) => 'A [' + r + '] Target ' + i).join('\n');
  assert.equal(parseSketch(names).edges.length, 16);
  assert.throws(() => parseSketch('A ->'), /name/);
  assert.throws(() => parseSketch('A [other] C'), /unknown/);
  assert.throws(() => parseSketch('A -> A'), /different/);
  assert.throws(() => parseSketch('A'.repeat(36) + ' -> ' + 'B'.repeat(37)), /36/);
  assert.throws(
    () => planSketch(blank('Tiny', 188, 190), { source: 'A -> B -> C', panel: 'A' }),
    /more space/,
  );
});

import { publicationSize, pngDensity } from '../src/publication.js';
import { crc32 } from 'node:zlib';
test('Physical export preserves vector coordinates and writes one PNG resolution chunk with a correct checksum', async () => {
  const svg = render(signaling()),
    s = publicationSize(svg, 85, 600);
  assert.equal(s.px, 2008);
  assert.equal(s.py, 1339);
  assert.ok(s.points > 3 && s.points < 5);
  assert.match(s.svg, /width="85mm" height="56.667mm" viewBox="0 0 1080 720"/);
  assert.ok(s.rasterOK);
  assert.equal(publicationSize(svg, 600, 1200).rasterOK, false);
  assert.throws(() => publicationSize(svg, NaN, 600), /width/);
  const png = new Resvg(svg).render().asPng();
  const first = new Uint8Array(await pngDensity(png, 300).arrayBuffer());
  const output = Buffer.from(await pngDensity(first, 600).arrayBuffer());
  assert.equal(first.length, output.length);
  assert.equal(output.readUInt32BE(41), 23622);
  assert.equal(output.readUInt32BE(50), crc32(output.subarray(37, 50)));
  const reconstructed = Buffer.concat([output.subarray(0, 33), output.subarray(54)]);
  assert.deepEqual(reconstructed, png);
});
