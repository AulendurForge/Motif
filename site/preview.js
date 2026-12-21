import { readFileSync } from 'node:fs';
import { siteFiles, writeSite } from './build.js';
import { serve } from './serve.js';

// The extra controls and alternative copy never enter the site build.
export async function pitchFiles() {
  const files = await siteFiles();
  files.set('pitches.js', readFileSync('site/pitches.js'));
  files.set('index.html', files.get('index.html')
    .replace('</head>', '<script type="module" src="./pitches.js"></script></head>')
    .replace('<header class="page masthead">', `<div class="review" role="group" aria-label="Preview a pitch" hidden>
      <strong>Pitch preview</strong>
      <button data-pitch="familiar" type="button">A · Familiar tools</button>
      <button data-pitch="column" type="button">B · Print size</button>
      <button data-pitch="cost" type="button">C · Cost</button>
      <button data-pitch="workflow" type="button">D · Workflow</button>
    </div>
    <header class="page masthead">`));
  files.set('site.css', files.get('site.css') + `
.review { background: #e9eff4; padding: 5px; display: flex; gap: .4rem; justify-content: center; align-items: center; font-size: .82rem }
.review strong { font-size: .69rem; text-transform: uppercase; letter-spacing: .12em; margin-right: .75rem }
.review button { min-height: 36px; padding: 0 1em; border-radius: .45rem; color: #344663; font-weight: 550 }
.review button:hover { background: #f7fafc }
.review [aria-pressed=true] { background: white; color: #204aac; box-shadow: 0 1px 4px #203c582b }
@media (max-width: 740px) {
  .review { gap: .18rem; font-size: clamp(.6rem, 2.65vw, .8rem) }
  .review button { padding: 0 .36em; min-height: 40px }
  .review strong { display: none }
}
`);
  return files;
}

// Browsers block module requests from file URLs. Both local scripts are
// already self-contained, so they can run as deferred scripts in this copy.
export function savePitch(files, directory) {
  const copy = new Map(files);
  copy.delete('_headers');
  copy.delete('404.html');
  copy.set('LICENSE', readFileSync('LICENSE'));
  for (const page of ['index.html', 'privacy/index.html']) {
    copy.set(page, files.get(page)
      .replaceAll('<script type="module" src=', '<script defer src=')
      .replace(/href="(\.\.?\/(?:editor\/|privacy\/)?)(?=["#])/g, 'href="$1index.html'));
  }
  writeSite(copy, directory);
}

if (import.meta.main) {
  const server = await serve(await pitchFiles(), Number(process.argv[2] || 43131));
  console.log('Local pitch preview at http://127.0.0.1:' + server.address().port + '/');
}
