import { build } from 'esbuild';
import fs from 'node:fs';
import pkg from './package.json' with { type: 'json' };

const read = (file) => fs.readFileSync(new URL(file, import.meta.url), 'utf8');

export async function editorHTML(online = false) {
  const result = await build({
    entryPoints: ['src/app.js'],
    bundle: true,
    write: false,
    minify: true,
    format: 'iife',
    charset: 'utf8',
    legalComments: 'inline',
    define: { __MOTIF_ONLINE__: String(online), __MOTIF_VERSION__: JSON.stringify(pkg.version) },
  });
  const mark = read('docs/brand/mark.svg').trim();
  const notice = [
    'Motif ' + pkg.version + ' · https://github.com/AulendurForge/Motif',
    'Original figure artwork and examples: CC0 1.0. Imported Bioicons artwork: listed as CC0 by Bioicons. See File → Artwork sources.',
    read('LICENSE'),
    'Zod',
    read('LICENSES/Zod.txt'),
    'esbuild',
    read('LICENSES/esbuild.txt'),
    read('LICENSES/CC0-1.0.txt'),
  ].join('\n\n');
  return read('src/index.html')
    .replace('</head>', () => '<!--\n' + notice.replaceAll('--', '–') + '\n-->\n</head>')
    .replace('/*FAVICON*/', () => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(mark))
    .replace('/*LOGO*/', () => mark)
    .replace('/*CSS*/', () => read('src/style.css'))
    .replace('/*APP*/', () => result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
}

if (import.meta.main) {
  const html = await editorHTML();
  fs.writeFileSync('Motif.html', html);
  fs.mkdirSync('dist', { recursive: true });
  fs.writeFileSync('dist/index.html', html);
  console.log('Built Motif.html and dist/index.html');
}
