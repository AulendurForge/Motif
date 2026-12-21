import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { esc, render } from '../src/render.js';
import { artworkSVG } from '../src/sharing.js';
import { webFigures } from '../src/web-start.js';
import { cellExample } from '../src/format-example.js';
import { journals } from '../src/print-targets.js';
import { assets } from '../src/library.js';
import { feedbackURL } from '../src/feedback-link.js';
import pkg from '../package.json' with { type: 'json' };

const repo = pkg.homepage;
const text = (name) => readFileSync(name, 'utf8');
const icon = (d) => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const arrow = icon('M4 12h16m-7-7 7 7-7 7');
const names = {
  'animal-cell': 'Cell anatomy',
  membrane: 'Membrane proteins',
  'gene-expression': 'Gene expression',
  mapk: 'MAPK signaling',
  autophagy: 'Autophagosome fusion',
  comparison: 'Compare two conditions',
};

function preview() {
  const figure = webFigures.get('mapk')();
  const formats = ['slide', ...journals.keys()].map((key) => {
    const svg = artworkSVG(render(cellExample(key))).replaceAll('clip0', 'cell-' + key);
    return `<div data-layout="${key}"${key === 'nature' ? '' : ' hidden'}>${svg}</div>`;
  }).join('\n');
  return { formats, diagram: render(figure), project: esc(JSON.stringify(figure)) };
}

function headers(editor) {
  const script = editor.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  if (!script || !editor.includes("connect-src 'none';")) throw Error('Expected an isolated editor');
  const digest = createHash('sha256').update(script).digest('base64');
  return `/*
  Content-Security-Policy: default-src 'none'; script-src 'self' 'sha256-${digest}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cache-Control: public, no-cache
`;
}

export async function siteFiles() {
  // Only the new site enables gallery links. Never use the local server's HTML.
  const editor = text('dist/index.html').replace('data-mode="standalone"', 'data-mode="web"');
  if (!editor.includes('data-mode="web"')) throw Error('Expected the browser build');
  const demo = await build({
    entryPoints: ['site/demo.js'], write: false, bundle: true, format: 'esm', minify: true,
  });
  const files = new Map([
    ['editor/index.html', editor],
    ['_headers', headers(editor)],
    ['site.css', text('site/site.css')],
    ['demo.js', demo.outputFiles[0].contents],
    ['mark.svg', text('docs/brand/mark.svg')],
    ['compare.png', readFileSync('site/compare.png')],
    ['checks.png', readFileSync('site/checks.png')],
  ]);
  const gallery = [];
  for (const [id, make] of webFigures) {
    const figure = make();
    const path = 'figures/' + id + '.svg';
    files.set(path, artworkSVG(render(figure)));
    const thumbnail = id === 'comparison' ? 'compare.png' : path;
    gallery.push(`<a href="./editor/#${id}"><img src="./${thumbnail}" alt="" loading="lazy"><span class="summary">${esc(names[id])} ${arrow}</span></a>`);
  }
  const tokens = {
    assetCount: assets.length,
    natureGuide: journals.get('nature').url,
    plosGuide: journals.get('plos').url,
    check: icon('M20 6 9 17l-5-5'),
    alert: icon('M12 7v6m0 4h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'),
    presentation: icon('M3 4h18v12H3zM12 16v5m-4 0h8'),
    column: icon('M5 2h14v20H5zM9 7h6m-6 5h6m-6 5h4'),
    down: icon('M12 4v16m-7-7 7 7 7-7'),
    feedback: feedbackURL('site', pkg.version),
    repo, release: repo + '/releases/latest/download', version: pkg.version,
    gallery: gallery.join('\n'), ...preview(), arrow,
    out: icon('M5 19 19 5M6 5h13v13'),
    plus: icon('M12 4v16M4 12h16'),
    reset: icon('M3 10a9 9 0 1 1 2 8M3 4v6h6'),
    download: icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'),
  };
  function page(name) {
    return text('site/' + name + '.html').replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (!Object.hasOwn(tokens, key)) throw Error('Unknown site placeholder ' + key);
      return tokens[key];
    });
  }
  files.set('index.html', page('index'));
  files.set('privacy/index.html', page('privacy'));
  files.set('404.html', page('404'));
  return files;
}

export function writeSite(files, directory) {
  // Fail closed before touching an existing output tree with unexpected files.
  const folders = new Set([...files.keys()].map(dirname));
  function inspect(folder) {
    const path = join(directory, folder);
    const stat = lstatSync(path, { throwIfNoEntry: false });
    if (!stat) return;
    if (stat.isDirectory() && folders.has(folder)) {
      for (const name of readdirSync(path)) inspect(join(folder, name));
    } else if (!stat.isFile() || stat.nlink !== 1 || !files.has(folder)) {
      throw Error('Unexpected entry in site output. Move it out before building: ' + path);
    }
  }
  inspect('.');
  for (const [name, contents] of files) {
    const path = join(directory, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, contents);
  }
}

if (import.meta.main) {
  const files = await siteFiles();
  writeSite(files, 'artifacts/site');
  console.log('Built ' + files.size + ' public files in artifacts/site');
}
