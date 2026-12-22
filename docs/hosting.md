# Hosting Motif

[Motif Web](https://motif.aulendur.com/) serves a home page and [browser editor](https://motif.aulendur.com/editor/) over HTTPS. The editor uses the same code and project format as the offline download. Each visitor edits in their own tab. The public deployment enables [optional accounts](#run-the-account-edition) and anonymous counts. You can also deploy the static site with no database, accounts or analytics.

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
npx wrangler dev --config wrangler.static.jsonc --local --ip 127.0.0.1 --port 8000
```

In a separate terminal, run `node test/site-browser.js http://127.0.0.1:8000` against the Wrangler preview. This command checks the production headers, so use the simpler Python server only for manual preview.

## Run the account edition

Use Node 24 or newer and `npm ci`. The [hosted build](../hosted/build.js) writes a separate directory, `artifacts/hosted/`. It enables a same-origin API for guest counts, passkeys and manual saves. No account code or counters ship in `Motif.html` or `artifacts/site/`. Both editions support local files and browser recovery. See [online saves](guide.md#save-a-project-online) for project limits and privacy.

Run the emulator with a local database. Use `localhost` in the browser so the WebAuthn relying party matches the configured origin.

```sh
npm run build:hosted
npx wrangler d1 migrations apply motif-web --local --persist-to artifacts/qa/cloud-state
npx wrangler dev --local --ip 127.0.0.1 --port 43142 --var APP_ORIGIN:http://localhost:43142 --persist-to artifacts/qa/cloud-state
```

In a second terminal, run `node test/hosted-browser.js`. Chrome uses disposable virtual passkeys and two synthetic accounts. It verifies private saves, sign-out, isolation, reopening and deletion. It also checks the browser opt-out, every counter and duplicate click suppression. The test prevents navigation to release downloads. `npm run usage -- --local` reads this test database and writes an offline report under `artifacts/qa/`.

### Account boundaries

- The full email labels a discoverable credential in the browser. The server stores an opaque account ID, the self-reported domain and the credential’s public information. An email cannot prove ownership or recover access. No invitation, billing, university SSO or verification email runs here.
- The Worker validates the origin and WebAuthn relying party using [SimpleWebAuthn](https://simplewebauthn.dev/docs/packages/server). A short-lived cookie binds a one-use challenge to that browser. User verification is required. Random session tokens are hashed for storage and sent in Secure, HttpOnly, SameSite=Strict cookies for up to seven days. Deleting an account requires another passkey ceremony and removes its sessions and online copies.
- Access requires the owner’s session. Saves check the account, project count, byte limit and revision at write time. Project identifiers in the fragment confer no access. Saved data includes original images and notes. Protect the Cloudflare account and local backups. The operator can read the database. Review [D1 recovery history](https://developers.cloudflare.com/d1/reference/time-travel/) for deletion expectations.
- Only the same-origin JSON API accepts account actions. Local [rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) use the connection IP transiently. People behind the same university gateway can share those limits. The project never writes IP addresses to its tables. The host can process request metadata.

### Planning a campus pilot

Guest editing and passkeys are suitable for a trial with synthetic examples. A school email is a label in the passkey manager. Two people can enter the same address and still have separate accounts. Never authorize access, merge accounts, issue discounts or report institutional adoption based on that label.

For a university login, arrange an application registration with the institution’s identity provider. For example, [UNMC uses Microsoft 365 and Duo](https://www.unmc.edu/newsroom/2026/03/24/duo-and-microsoft-365-login-experience-to-change/). [Microsoft Entra registration](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app) would be a separate integration. Account linking would need proof of access to the current Motif account and the institutional identity.

For inbox verification across schools, a [transactional email sender](https://developers.cloudflare.com/email-service/get-started/send-emails/) would need a verified sending domain and delivery to arbitrary recipients. Cloudflare Workers Free can only send to destinations already verified in the operator account. Neither email delivery nor campus login is configured for this release.

### View activity privately

Run `npm run usage` from a trusted checkout with a Cloudflare login that can read the configured D1 database. On macOS, open **Motif Usage.command** to refresh and open `artifacts/Motif-usage.html`. Keep this report private. [The report query](../hosted/report.js) reads aggregate counts and the public GitHub release API. There is no public analytics dashboard.

Home visits, editor opens, first edits, local saves, successful online saves, exports, sample downloads and app download clicks each count once per page load. Repeated visits and automated traffic can count more than once. Offline use, failed requests, opt-outs, Do Not Track and Global Privacy Control can lower totals. The school table reflects current accounts, independent of activity.

The GitHub table counts downloads by release. It includes direct downloads, tests and automated requests. The first successful report stores public asset IDs and counts in `artifacts/Motif-download-baseline.json` on this device. Future reports show the increase since that snapshot across published versions, including new releases. Removing that file starts a new comparison on the next refresh.

Share `/?via=bmb`, `/?via=unmc` or `/?via=friends` to compare link traffic. Only those labels have counters. A link view cannot identify an individual, establish affiliation or link a visitor to later actions. Counts are grouped by UTC day and trimmed to 90 days on the next count. The operator can inspect the [privacy controls](https://motif.aulendur.com/privacy/#usage).

## Deploy on Cloudflare

The public service uses [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) and [D1](https://developers.cloudflare.com/d1/). The [configuration](../wrangler.jsonc) [runs the Worker first](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) to redirect earlier links before serving files. Include page and asset requests when checking [request limits](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) and review [D1 storage and write quotas](https://developers.cloudflare.com/d1/platform/pricing/) before inviting a large group.

1. For a fork choose a fresh Worker name and a stable HTTPS origin. Run `npx wrangler d1 create motif-web` in your own account, then replace the database ID and `APP_ORIGIN` in `wrangler.jsonc`. Remove `LEGACY_ORIGIN` and set `assets.run_worker_first` to `["/api/*"]` if you have no previous hostname. The ID identifies a binding and grants no access. Use distinct rate-limit namespace IDs. Keep credentials outside the repository.
2. Update the privacy notice, project and release URLs, institutional references and feedback links. Keep the sign-in hostname stable. A hostname change can strand passkeys and local drafts. Have users download backups before migrating.
3. Check the account, run local tests, review migrations and dry-run the deployment. Publish only the tested build.

```sh
npx wrangler whoami
npm test
npm run build:hosted
npx wrangler deploy --dry-run
npx wrangler d1 migrations apply motif-web --remote
npx wrangler deploy --strict
```

Run `node test/site-browser.js https://your-site.example` to check the hosted editor. To exercise accounts, use `node test/hosted-browser.js https://your-site.example` only on your own deployment. It creates and removes its own two synthetic accounts. Use the Worker deployment history for rollback and preserve the database.

For a static-only installation use `npm run build:site` and `npx wrangler deploy --config wrangler.static.jsonc --strict` with your own Worker name. No Worker script, authentication service or database is required.

### The public Motif domain

The DNS zone and application use different Cloudflare accounts. The [Pages project](../hosted/domain/wrangler.jsonc) in the application account connects `motif.aulendur.com` to the existing `motif` Worker using a [service binding](https://developers.cloudflare.com/pages/functions/bindings/#service-bindings). The [routing function](../hosted/domain/public/_worker.js) forwards the original request so the browser, session cookies and passkeys all use the same origin. Only the application Worker accesses D1. Routine app updates use the Worker deployment above.

If you use this arrangement for a fork, change the Pages project name, service name and `APP_ORIGIN` to match your deployment. Create a Direct Upload Pages project in the Worker's account. Deploy the routing function from the repository root, substituting your own project name.

```sh
npx wrangler pages deploy --cwd hosted/domain --project-name motif-aulendur --branch main
```

Associate the hostname under [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) before adding the DNS record. The public deployment uses a DNS-only CNAME from `motif.aulendur.com` to `motif-aulendur.pages.dev`. Check that the domain is active and test guest editing and account access over HTTPS. A direct Worker deployment on a single account can use a [Workers custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) without this Pages project.

The earlier hostname redirects GET and HEAD requests with the same path and query. Browsers preserve the fragment for examples and editor links. The old site refuses API calls and uploads. Its [local recovery page](guide.md#try-the-editor) keeps access to browser drafts under the original origin and path. Check for existing passkey accounts and arrange a sign-in transition before changing an established domain. Changing DNS alone cannot move a passkey.

## Use another HTTPS server

Serve `artifacts/site/` as a static document root at a dedicated origin. Configure directory indexes and canonical trailing slashes, return `404.html` with HTTP 404 for missing pages, and serve HTML as UTF-8. Publish only this output. Keep the repository, other artifacts, local figures, credentials and databases outside the document root.

Cloudflare reads the generated [`_headers` file](https://developers.cloudflare.com/workers/static-assets/headers/) during deployment. On a different host, translate its rules into the server configuration and exclude the file from public downloads. Refresh the script hash on every build. Send the new header and editor in the same deployment. Allow compression, keep the HTML intact and disable analytics injection, script rewriting and automatic minification. The editor’s policy blocks outbound connections and permits its embedded image previews. Confirm that there are no requests to `/state` or third-party asset servers.

Use a separate origin for untrusted content. Review the privacy page for the chosen host and its request logs, including IP addresses. A new domain, browser profile or editor path can make existing drafts and saved assemblies unavailable. Before changing addresses, keep the old site available long enough for users to download important projects and selections. Have them open those files in the new editor.

## Host just the editor

Run `npm run build` and serve `dist/index.html` on its own at a dedicated HTTPS origin. This is byte-identical to `Motif.html` and has the standalone **Offline** status. It needs no Node.js process on the host. It omits the web gallery launch behavior. The [offline release](https://github.com/AulendurForge/Motif/releases/latest) is also suitable for researchers who need to work without visiting a site.
