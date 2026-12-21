import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, readdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { siteFiles, writeSite } from '../site/build.js';
import { webFigures, webStart } from '../src/web-start.js';
import { previewLink } from '../src/web-link.js';
import { geometry, render } from '../src/render.js';
import { artworkSVG } from '../src/sharing.js';
import { validate } from '../src/model.js';
import { feedbackURL } from '../src/feedback-link.js';
import { assets } from '../src/library.js';
import { printTargets } from '../src/print-targets.js';
import { cellExample } from '../src/format-example.js';
import { pitchFiles } from '../site/preview.js';
import pkg from '../package.json' with { type: 'json' };

const site = await siteFiles();
const figureGuides = [
  'https://www.mdpi.com/journal/ijms/instructions',
  'https://www.sciencedirect.com/journal/cancer-letters/publish/guide-for-authors',
  'https://research-figure-guide.nature.com/figures/building-and-exporting-figure-panels/',
  'https://journals.plos.org/plosbiology/s/figures',
  'https://www.ascb.org/cellbio2026/resource-center-2026/',
  'https://brandwise.unmc.edu/templates/',
  'https://www.aacr.org/wp-content/uploads/2026/01/AACR_Instructions_CreatingEPosters.pdf',
];
const additionalGuides = [
  'https://journals.plos.org/plosone/s/figures',
  'https://www.elsevier.com/about/policies-and-standards/author/artwork-and-media-instructions/artwork-sizing',
  'https://reactome.org/content/detail/R-HSA-5673001',
];
const comparisonSources = [
  'https://www.biorender.com/pricing',
  'https://www.biorender.com/features/publications',
  'https://help.biorender.com/hc/en-gb/articles/36413073765789-How-BioRender-keeps-your-files-safe-cloud-storage-backups-and-recovery',
  'https://www.biorender.com/solutions/industry',
  'https://help.biorender.com/hc/en-gb/articles/17605479621405-Exporting-illustrations',
  'https://www.biorender.com/industry-license',
];

test('Public output contains only the site, editor and approved gallery, with no stale files', () => {
  const expected = [
    'index.html', 'site.css', '404.html', 'privacy/index.html', 'editor/index.html',
    'demo.js', 'mark.svg', 'compare.png', 'checks.png', '_headers',
    ...['mapk', 'membrane', 'gene-expression', 'animal-cell', 'comparison', 'autophagy'].map((id) => 'figures/' + id + '.svg'),
  ];
  assert.deepEqual([...site.keys()].sort(), expected.sort());
  assert.ok(site.get('demo.js').length < 15000, 'Home should not download the editor or icon library');
  const directory = mkdtempSync(join(tmpdir(), 'motif-public-'));
  try {
    const out = join(directory, 'site');
    writeSite(site, out);
    writeSite(site, out);
    const stranger = join(out, 'figures/private.motif.json');
    writeFileSync(stranger, 'test');
    assert.throws(() => writeSite(site, out), /Unexpected entry/);
    assert.equal(readFileSync(stranger, 'utf8'), 'test');
    assert.equal(readdirSync(out).filter((n) => n.includes('sqlite')).length, 0);
    symlinkSync(out, join(directory, 'link'), 'dir');
    assert.throws(() => writeSite(site, join(directory, 'link')), /Unexpected entry/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('Web editor uses the portable build, isolated from the local workspace, with a matching script policy', () => {
  const page = site.get('editor/index.html');
  assert.ok(page.includes('data-mode="web"'));
  assert.ok(page.replace('data-mode="web"', 'data-mode="standalone"') === readFileSync('Motif.html', 'utf8'));
  assert.match(page.slice(0, 520), /connect-src 'none'/);
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  const digest = createHash('sha256').update(scripts[0][1]).digest('base64');
  const headers = site.get('_headers');
  assert.ok(headers.includes("'sha256-" + digest + "'"));
  assert.match(headers, /connect-src 'none'; frame-ancestors 'none'/);
  assert.match(headers, /Referrer-Policy: no-referrer/);
  assert.ok(headers.split('\n').every((line) => line.length < 2000));
  assert.doesNotMatch(site.get('index.html'), /<script[^>]+src="https?:|<form|<iframe/i);
  for (const file of ['index.html', 'editor/index.html', 'demo.js', 'privacy/index.html', '_headers']) {
    assert.doesNotMatch(Buffer.from(site.get(file)).toString(), /challenges\.cloudflare\.com|api\.trello\.com|TURNSTILE_SECRET_KEY|MOTIF_TRELLO/);
  }
  assert.ok(site.get('privacy/index.html').includes('id="feedback"'));
  assert.ok(site.get('privacy/index.html').includes(feedbackURL('site', pkg.version)));
});

test('Site links resolve and editor examples reproduce the exact public gallery', () => {
  for (const [name, body] of site) {
    if (!name.endsWith('.html') || name.startsWith('editor/')) continue;
    assert.ok(!body.includes('{{'), name);
    for (const [, link] of body.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(link, 'https://motif.test/' + name);
      if (url.origin !== 'https://motif.test') {
        assert.equal(url.protocol, 'https:');
        assert.ok(['github.com', 'www.cloudflare.com', 'www.atlassian.com'].includes(url.hostname) ||
          (name === 'index.html' && [...comparisonSources, ...figureGuides, ...additionalGuides].includes(url.href)) ||
          url.href === feedbackURL('site', pkg.version));
        continue;
      }
      const path = url.pathname.slice(1) + (url.pathname.endsWith('/') ? 'index.html' : '');
      assert.ok(site.has(path), name + ' → ' + link);
      if (!url.hash) continue;
      if (path === 'editor/index.html') assert.ok(webStart(url.hash), link);
      else assert.ok(site.get(path).includes('id="' + url.hash.slice(1) + '"'), link);
    }
  }
  for (const [key, make] of webFigures) {
    const doc = webStart('#' + key);
    assert.deepEqual(validate(doc), make());
    assert.equal(site.get('figures/' + key + '.svg'), artworkSVG(render(doc)));
    assert.ok(site.get('index.html').includes('href="./editor/#' + key + '"'), key);
  }
});

test('The print demo uses the same editable objects and only known layouts and journal links', () => {
  const home = site.get('index.html');
  assert.deepEqual([...printTargets.values()].map((j) => j.url), figureGuides);
  assert.deepEqual([...home.matchAll(/data-format="(\w+)"/g)].map((m) => m[1]),
    ['ijms', 'cancer', 'nature', 'plos', 'slide', 'poster']);
  assert.match(home, /Free to draw.<br><em>Free to publish./);
  const slide = webStart('#cell/slide');
  for (const [key, target] of printTargets) {
    const layout = target.layout ?? key;
    const figure = webStart('#cell/' + key);
    assert.deepEqual(validate(figure), cellExample(key));
    assert.deepEqual(figure.entities.slice(0, slide.entities.length), slide.entities);
    assert.equal(figure.panels.length, layout === 'poster' ? 3 : 2);
    const nodes = (f) => f.panels.map((p) => p.nodes.map((n) => n.id));
    assert.deepEqual(nodes(figure).slice(-2), nodes(slide));
    const svg = artworkSVG(render(figure)).replace(/clip(\d+)/g, 'sample-' + layout + '-clip$1');
    assert.ok(home.includes(svg), 'The site renders the same example as the editor');
    assert.equal((svg.match(/<text /g) || []).length, layout === 'poster' ? 27 : 26);
    assert.match(svg, /Simulated data/);
    assert.ok(home.includes('href="' + target.url + '" rel="noreferrer"'));
    if (!target.ratio) {
      assert.deepEqual(webStart('#cell/' + key + '/before'), slide);
      assert.deepEqual(webStart('#cell/' + key + '/checks'), slide);
    }
  }
  for (const bad of ['#cell', '#cell/', '#cell/slide/before', '#cell/poster/before', '#cell/poster/checks',
    '#cell/slide/checks', '#cell/plos/example', '#cell/nature/after',
    '#cell/nature?width=123', '#cell/__proto__', '#cell/%6eature', '#cell/../../', '#cell/https://example.org'])
    assert.equal(webStart(bad), undefined, bad);
});

test('Alternate pitches and the review bar are confined to the local preview', async () => {
  const preview = await pitchFiles();
  assert.equal((preview.get('index.html').match(/data-pitch=/g) || []).length, 4);
  assert.ok(preview.has('pitches.js'));
  assert.equal(site.has('pitches.js'), false);
  assert.doesNotMatch(site.get('index.html'), /Pitch preview|data-pitch=|pitches[.]js/);
  assert.doesNotMatch(site.get('site.css'), /[.]review /);
  assert.doesNotMatch(Buffer.from(site.get('demo.js')).toString(), /data-pitch|[?]pitch=|Can you read it/);
});

test('The comparison cites plan and export details, with no third-party assets or trackers', () => {
  const home = site.get('index.html');
  const comparison = home.match(/<section id="compare"[\s\S]*?<\/section>/)?.[0];
  assert.ok(comparison && home.includes('href="#compare"'));
  for (const address of comparisonSources) assert.ok(comparison.includes('href="' + address + '" rel="noreferrer"'));
  assert.match(comparison, /<time datetime="\d{4}-\d\d-\d\d">/);
  assert.match(comparison, /\/artwork\/README\.md/);
  assert.doesNotMatch(home, /(?:src|srcset)="(?:https?:)?\/\/|<link rel="(?:preconnect|dns-prefetch|prefetch)"/i);
  assert.ok(home.includes(String(assets.length) + ' symbols'));
  assert.ok(home.includes('href="./editor/#mapk"'));
  assert.ok(home.includes('href="./editor/#comparison"'));
});

test('Launch links restrict the input to known examples and bounded demo positions', () => {
  for (const value of ['', '#', '#__proto__', '#constructor', '#https://example.com', '#../../', '#mapk/3.2/0', '#mapk/8888/22', '#mapk/1/2/3', '#mapk?x=y', '#mapk%2F2%2F4'])
    assert.equal(webStart(value), undefined, value);
  assert.equal(webStart('#blank').panels[0].nodes.length, 0);
  for (const [x, y, wantX, wantY] of [[0, 999, 135, 495], [900, 0, 390, 418], [257, 462, 257, 462]]) {
    const f = webStart('#mapk/' + x + '/' + y);
    assert.deepEqual(f, webStart(previewLink(x, y)));
    const p = f.panels[0], n = p.nodes.find((node) => node.id === 'mek');
    assert.deepEqual([n.x, n.y], [wantX, wantY]);
    for (const edge of p.edges) assert.doesNotMatch(geometry(p, edge, f.entities).d, /NaN|undefined|Infinity/);
  }
  assert.deepEqual(webStart('#mapk'), webFigures.get('mapk')());
});
