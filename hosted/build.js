import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { editorHTML } from '../build.js';
import { siteFiles, writeSite } from '../site/build.js';
import { shareImage, previewMeta } from './share.js';

const read = (file) => readFileSync(file, 'utf8');
async function script(entry, license) {
  const bundle = await build({
    entryPoints: [entry], bundle: true, write: false, minify: true, format: 'esm',
    ...(license && { banner: { js: '/*\n' + read(license) + '\n*/' } }),
  });
  return bundle.outputFiles[0].text;
}

// Keep the standalone build and static-only forks independent of accounts.
// Only this deployment can talk to the same-origin Worker.
export async function hostedFiles() {
  const files = await siteFiles(await editorHTML(true));
  const { vars } = JSON.parse(read('wrangler.jsonc'));
  const { origin } = new URL(vars.APP_ORIGIN);
  files.set('motif-share.png', shareImage(files.get('mark.svg').toString()));
  for (const name of ['editor/index.html', '_headers']) {
    const src = files.get(name);
    if (!src.includes("connect-src 'none'")) throw Error('Unexpected CSP');
    files.set(name, src.replace("connect-src 'none'", "connect-src 'self'"));
  }
  files.set('index.html', files.get('index.html')
    .replace('  <title>', previewMeta(origin) + '\n  <title>')
    .replace('</head>', '  <script type="module" src="./public.js"></script>\n</head>')
    .replace('<a class="offline-link" href="#privacy">Work offline</a>', '')
    .replace('<a class="button compact"', '<a class="account-link" href="./account/#login">Sign in</a>\n      <a class="button compact"')
    .replace('<li>No sign-in</li>', '<li>Guest mode</li>')
    .replace('<li><a href="#rights">Free for coauthors</a></li>', '<li><a href="./account/">Free signup</a></li>')
    .replace('Save files on your device. Turn on local draft recovery or download the editor to work offline.',
      'Save locally, turn on browser recovery or sign in to keep five small projects online.')
    .replace('How saving works</a></p>', 'How saving works</a></p>\n        <p>Need a copy on another device? <a href="./account/">Create a free account</a> with your school email and a passkey. Choose <b>File → Save online</b> for up to five projects of 1 MiB each.</p>'));
  const privacy = files.get('privacy/index.html');
  const previous = vars.LEGACY_ORIGIN && new URL(vars.LEGACY_ORIGIN).origin;
  const drafts = previous && previous !== origin ? `
    <h2 id="old-drafts">Drafts at the previous address</h2>
    <p>Browser drafts and privacy settings stay with each website. If you enabled recovery at ${new URL(previous).hostname}, <a href="${previous}/editor/?recover=local" rel="noreferrer">open your earlier drafts</a> in the same browser profile. Restore a draft and choose <b>Save copy</b>. Open the file in the <a href="../editor/">current editor</a>. You can set your preference for anonymous counts above.</p>` : '';
  files.set('privacy/index.html', privacy
    .replace('</head>', '  <script type="module" src="../public.js"></script>\n</head>')
    .replace(/    <p>This public editor [^\n]+/, () => read('hosted/notice.html').trimEnd() + drafts)
    .replace(' The site includes no analytics or advertising scripts.', ''));
  files.set('site.css', files.get('site.css') + `
.account-link { color: var(--blue) }
@media (max-width: 740px) { .masthead .docs-link { display: none } }
@media (max-width: 540px) { .masthead .feedback { display: none } }
@media (max-width: 370px) { .benefits { font-size: .725rem } }
`);
  files.set('public.js', await script('hosted/public.js'));
  files.set('account/index.html', read('hosted/account.html'));
  files.set('account/account.css', read('hosted/account.css'));
  files.set('account/account.js', await script('hosted/account.js', 'node_modules/@simplewebauthn/browser/LICENSE.md'));
  return files;
}

if (import.meta.main) {
  const files = await hostedFiles();
  writeSite(files, 'artifacts/hosted');
  console.log('Built ' + files.size + ' public files in artifacts/hosted');
}
