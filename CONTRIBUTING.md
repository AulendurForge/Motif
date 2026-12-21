# Contributing to Motif

Students, researchers, illustrators, teachers, and developers are welcome. A clear example of a difficult revision helps the project even if you never write code.

## Try a lab exercise

For a [two-person review](docs/coauthor-review.md), download the [offline kit](https://github.com/AulendurForge/Motif/releases/latest/download/Motif.zip). The ZIP includes a synthetic image, a worked example, an 89 mm proof and an observation sheet. The two-profile Chrome test covers the file transfer. Observing people use the editor helps reveal unclear choices.

To try a change from source, run `npm ci` and `npm run preview:kit`, then `python3 -m http.server 43129 --bind 127.0.0.1 --directory artifacts/preview` from the checkout. Open [the local preview](http://127.0.0.1:43129/). This serves the standalone editor and ZIP. The live SQLite workspace stays separate. Press Control-C to stop serving.

1. Download the [kit](https://github.com/AulendurForge/Motif/releases/latest/download/Motif.zip), open `Motif.html`, and pick an [example](examples/README.md).
2. Duplicate a panel and change one protein’s label in only the new panel. Add a branch. Move the branch, then export at a width you use in a paper.
3. [Tell us privately about the first step that was unclear](https://motif-feedback.jordeng55.workers.dev/) or [open a public discussion](https://github.com/AulendurForge/Motif/issues/new?template=feedback.yml). Mention the action you expected and what you tried instead.

The private form creates a labeled Trello card and gives you a reference. Use a built-in example or synthetic data and keep unpublished figures and patient information out of reports. Include your email only if you want the team to be able to follow up. For security concerns, use the [private vulnerability reporting process](SECURITY.md#report-a-security-concern).

**Everything in public issues and pull requests is public.** Use synthetic diagrams or published material you can share. Avoid unpublished research, private correspondence, identifiers, credentials, and restricted images. See [Security](SECURITY.md) for private concerns.

## Request or contribute artwork

Start with an [artwork request](https://github.com/AulendurForge/Motif/issues/new?template=artwork.yml). A name, an explanation of how the symbol is used, and a link to an appropriate public reference are helpful. Describe any behavior it needs, such as docking to a bilayer or keeping a state mark attached.

For artwork contributions, include creator, source, terms, and a summary of changes. Supply original work you can dedicate under CC0 or identify an upstream CC0 source. Do not trace commercial artwork or copy an illustration from a paper based only on its public availability. For the catalog pipeline, see [artwork provenance](artwork/README.md).

## Share a teaching example without writing code

Start with the [source-linked example](examples/interaction-sources/README.md). Add sources to individual arrows, mark proposed interactions and explain the simplifications. Choose **Export → References & package**, review every included source and download the ZIP. For a reusable group, use **File → Save selection** on a cleaned project. Check its contents, including original images, before sharing.

Use the [example submission form](https://github.com/AulendurForge/Motif/issues/new?template=example.yml). Provide an attribution for each piece of artwork with the creator, original source, license, changes and permission to distribute. Include a proof at the intended width. You can also propose an example using only a description and public references.

Maintainers should regenerate the example files, run `npm run check:examples`, inspect the proof and request a subject review before publication. Record the scope and outcome of that review. The checks cover files and references. They cannot confirm that a scientific interpretation is sound.

## Code and documentation

Fork the repository, clone your fork, and create a short-lived branch. Node.js 24 or newer and npm are required for the source checkout.

```sh
npm ci
npm start
```

Open the local URL printed in the terminal. Stop the service with Control-C. To use a separate workspace for development, set `MOTIF_DB` to a new absolute file path for both the browser service and MCP server.

| Command | What it checks or creates |
| --- | --- |
| `npm test` | Rebuild, model, graph layout, SVG catalog, publication exports, storage, MCP, and distribution checks |
| `npm run smoke` | Real Chrome interactions and MCP requests using a temporary workspace. Requires installed Google Chrome. |
| `npm run test:site` | Build the allowlisted public site and check links, browser isolation and gallery templates |
| `npm run smoke:site` | Test drag, recovery, editable examples and offline export using an isolated Chrome profile |
| `npm run build:hosted` | Build the optional account edition. See [hosting](docs/hosting.md) for the local D1 and Chrome checks. |
| `npm run test:feedback` | Check the separate form build, validation, privacy and ticket delivery with simulated services |
| `npm run smoke:feedback` | Exercise opt-ins, errors, retries, receipts and narrow screens locally in Chrome |
| `npm run examples` | Regenerate the project examples, SVG index and source-linked handoff from source |
| `npm run check:examples` | Check generated figures, references, editable assemblies, print dimensions and privacy for a pull request |
| `npm run preview:kit` | Build `artifacts/preview/Motif-Preview.zip` for local review with Python 3. Leaves release files untouched. |
| `npm run screenshots` | Regenerate screenshots and the two example PDFs in offline Chrome |
| `npm run release` | Assemble the offline kit, individual SVG pack, and checksums locally. Requires Python 3. |

For changes to the walkthrough, run `node test/look.js --record` after building the editor. Use `npm run encode-demo` with FFmpeg installed. The generated capture frames live in the ignored `artifacts/` directory. Use `node scripts/brand.js` to regenerate the header illustration.

Before opening a pull request, check that the affected feature also works in the standalone HTML. Include a regression test for fixes to editing, import, or export. Use the same document operations for UI and MCP edits so previews, conflicts, and undo keep working. [Read about the document model](docs/architecture.md).

## Contribution terms

Software and documentation contributions are made under the project’s [MIT license](LICENSE). Original scientific artwork and examples are contributed under [CC0 1.0](LICENSES/CC0-1.0.txt). Keep third-party notices and provenance intact. Please contribute only work you have permission to offer on these terms.

Be kind, critique the work, and make room for people new to GitHub. We aim to make a lab mate’s first contribution as welcome as a maintainer’s.
