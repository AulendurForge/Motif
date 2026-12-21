# Hosting Motif

[Motif Web](https://motif.jordeng55.workers.dev/) serves a home page and [browser editor](https://motif.jordeng55.workers.dev/editor/) over HTTPS. The editor uses the same code and project format as the offline download. Each visitor edits in their own tab. There is no account service, shared storage or server-side rendering.

**Never expose the local workspace server to the public internet.** `web.js` serves one active document and has no user accounts or project isolation. Keep it and the optional MCP integration on a trusted local computer. A static host needs neither executable.

The [optional feedback form](feedback.md) runs on a separate origin with its own Worker configuration. The site and editor link to it only when a visitor chooses to open it. Hosting the editor requires no Trello account, Turnstile key or Worker secrets. Forks should review `src/feedback-link.js`, `site/privacy.html` and `feedback/index.html` before directing reports to a different team.

## Build the public site

Use Node.js 24 or newer and npm from the repository root. Chrome is needed for the browser checks.

```sh
npm ci
npm run test:site
npm run smoke:site
```

For a build alone run `npm run build:site`. The output is `artifacts/site/`. The build stops if the output tree already includes extra files or links. Review unexpected files and move them out of the public directory before trying again. Use a clean checkout for deployment.

| Address | Contents |
| --- | --- |
| `/` | Home page, format comparison, interactive pathway and six editable gallery examples |
| `/#compare` | File storage, collaboration, artwork terms and export options in Motif and BioRender |
| `/editor/` | Self-contained editor with optional local draft recovery |
| `/editor/#blank` | Empty workspace |
| `/editor/#mapk` | MAPK example |
| `/?format=ijms`, `/?format=cancer`, `/?format=nature`, `/?format=plos` | Journal examples on the home page |
| `/?format=slide`, `/?format=poster`, `/?format=aacr` | Talk, print poster and PDF e-poster examples |
| `/editor/#cell/slide`, `/editor/#cell/ijms` and the other format keys above | Two editable ERK panels with simulated data and the matching export preset |
| `/editor/#cell/nature/checks` | Original slide with 16 labels flagged at 89 mm |
| `/privacy/` | What happens to requests, projects and drafts |
| `/404.html` | Missing page document |

The home page embeds built-in examples. **Edit this figure** opens the chosen ERK layout. **Show original** uses the slide geometry with a journal preset. The browser calculates label sizes and builds the download locally. **Poster** switches between a print sheet and an AACR e-poster. Moving MEK in the separate pathway updates both the pathway link and **Save editable file**. The browser keeps the link fragment after `#` out of HTTP requests. Edits inside the editor never update its URL. Use **Save copy** in the editor to keep your work.

The [comparison](../site/index.html) links to BioRender’s published plans, features and license. When updating those claims, recheck the relevant sources and review date. The browser test checks the editable handoff in a separate offline profile. It captures the editor in `artifacts/qa/site/comparison.png` and the submission warnings in `artifacts/qa/site/checks.png`. Review those screenshots before refreshing `site/compare.png` and `site/checks.png`.

## Preview before deploying

For local copy review, run `npm run preview:pitch` and open [the preview](http://127.0.0.1:43131/). Add [the pitch switcher](http://127.0.0.1:43131/?pitch=cost) to compare four headlines and introductions while keeping the selected example. The preview serves an in-memory build on loopback. Restart it after editing. The review controls and alternative messages stay out of the public build.

The local `npm run smoke:site` check also creates and tests an offline review folder at `artifacts/pitch-preview/`. Keep the folder together and open `index.html`. The gallery, downloads of the demo figure and editor work offline. External resources such as GitHub and the feedback form require network access.

For a quick local look, serve only the generated directory. This Python preview does not apply the production response headers.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory artifacts/site
```

Visit [the home page](http://127.0.0.1:8000/) and [editor](http://127.0.0.1:8000/editor/). For the same routing and headers as Cloudflare, use the static assets configuration with Wrangler. The commands below use the version tested with this site.

```sh
npx wrangler@4.151.3 dev --local --ip 127.0.0.1 --port 8000
```

In a separate terminal, run `node test/site-browser.js http://127.0.0.1:8000` against the Wrangler preview. This command checks the production headers, so use the simpler Python server only for manual preview.

## Deploy on Cloudflare

The public version uses [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/). The [configuration](../wrangler.jsonc) publishes files from `artifacts/site/`. It has no user Worker script, secrets, database bindings or DNS routes. Cloudflare assigns the Worker a [default subdomain](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/). Static requests follow [Cloudflare's static asset pricing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).

1. Check the account and choose an unused Worker name for a new installation. Edit `name` in `wrangler.jsonc` before deploying a fork. Deploying to an existing name updates that service.
2. Review `site/privacy.html`, the download links and the references to the upstream repository. Keep all credentials outside the source tree and the site directory.
3. Run the build and tests above. Review the dry run. Publish the same output with the same configuration.

```sh
npx wrangler@4.151.3 whoami
npx wrangler@4.151.3 deploy --dry-run
npx wrangler@4.151.3 deploy --strict
```

Run `node test/site-browser.js https://your-site.example` with the new origin. Confirm that all links, offline downloads, recovery, printable output and privacy information match your deployment. To restore an earlier release, select the previous working version in the Worker’s deployment history and repeat the checks.

## Use another HTTPS server

Serve `artifacts/site/` as a static document root at a dedicated origin. Configure directory indexes and canonical trailing slashes, return `404.html` with HTTP 404 for missing pages, and serve HTML as UTF-8. Publish only this output. Keep the repository, other artifacts, local figures, credentials and databases outside the document root.

Cloudflare reads the generated [`_headers` file](https://developers.cloudflare.com/workers/static-assets/headers/) during deployment. On a different host, translate its rules into the server configuration and exclude the file from public downloads. Refresh the script hash on every build. Send the new header and editor in the same deployment. Allow compression, keep the HTML intact and disable analytics injection, script rewriting and automatic minification. The editor’s policy blocks outbound connections and permits its embedded image previews. Confirm that there are no requests to `/state` or third-party asset servers.

Use a separate origin for untrusted content. Review the privacy page for the chosen host and its request logs, including IP addresses. A new domain, browser profile or editor path can make existing drafts and saved assemblies unavailable. Before changing addresses, keep the old site available long enough for users to download important projects and selections. Have them open those files in the new editor.

## Host just the editor

Run `npm run build` and serve `dist/index.html` on its own at a dedicated HTTPS origin. This is byte-identical to `Motif.html` and has the standalone **Offline** status. It needs no Node.js process on the host. It omits the web gallery launch behavior. The [offline release](https://github.com/AulendurForge/Motif/releases/latest) is also suitable for researchers who need to work without visiting a site.
