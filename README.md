<p align="center">
  <img src="docs/brand/banner.svg" alt="Motif by Aulendur — an open-source figure editor for biology" width="100%">
</p>

<p align="center">
  <a href="https://motif.jordeng55.workers.dev/editor/"><strong>Open editor</strong></a> &nbsp;·&nbsp;
  <a href="https://motif.jordeng55.workers.dev/#examples">Try an example</a> &nbsp;·&nbsp;
  <a href="https://github.com/AulendurForge/Motif/releases/latest/download/Motif.html">Download Motif</a> &nbsp;·&nbsp;
  <a href="https://github.com/AulendurForge/Motif/releases/latest/download/Motif.zip">Offline kit with examples</a> &nbsp;·&nbsp;
  <a href="docs/guide.md">User guide</a> &nbsp;·&nbsp;
  <a href="examples/mapk.pdf">Sample PDF</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="https://github.com/AulendurForge/Motif/releases"><img alt="Latest GitHub release" src="https://img.shields.io/github/v/release/AulendurForge/Motif?label=release&amp;color=425da3"></a>
  <a href="LICENSE"><img alt="Code licensed under MIT" src="https://img.shields.io/badge/code-MIT-176659"></a>
  <a href="artwork/README.md"><img alt="Original figure artwork dedicated under CC0 1.0" src="https://img.shields.io/badge/figure_art-CC0_1.0-6845a6"></a>
  <a href="CITATION.cff"><img alt="Citation File Format" src="https://img.shields.io/badge/citation-CFF-425da3"></a>
</p>

**Motif helps biologists draw molecular mechanisms and pathways that stay editable through peer review.** Move a kinase and its arrows follow. Rename a protein across comparison panels, or change the label on just one copy. Export at the width your journal requests.

[Use Motif Web](https://motif.jordeng55.workers.dev/) or download one HTML file for offline use. Both work in a desktop browser without installation, sign-in or figure uploads. Editing and exports happen on your device. [Privacy and storage](https://motif.jordeng55.workers.dev/privacy/)

**Working across devices?** [Create a free account](https://motif.jordeng55.workers.dev/account/) with a school email as your passkey label. **File → Save online** keeps up to five private copies of 1 MiB each. Use [My figures](https://motif.jordeng55.workers.dev/account/#login) to reopen or download them. Keep your passkey and local backups. The service cannot verify your inbox or reset access by email.

**Trying Motif with a colleague?** Drag MEK on the [home page](https://motif.jordeng55.workers.dev/) and choose **Save editable file**. Your colleague can open it with **File → Open project** and revise the figure without an account. [Compare Motif and BioRender](https://motif.jordeng55.workers.dev/#compare) for team review, storage, publication and export options.

**New in [Motif 0.6.0](CHANGELOG.md)** · [Try the ERK example](https://motif.jordeng55.workers.dev/?format=nature) · [Check a journal, slide or poster layout](docs/publication.md#set-the-output-size) · [Save a project online](docs/guide.md#save-a-project-online) · [Send feedback](https://motif-feedback.jordeng55.workers.dev/)

<a href="docs/media/editor.png">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/editor.png">
    <img src="docs/media/demo.gif" alt="In Motif’s MAPK example, moving MEK reroutes both arrows. A reviewed edit renames ERK to ERK1/2 while preserving the new layout." width="100%">
  </picture>
</a>

*The offline Assistant example uses a scripted rename. [Open the full-size screenshot](docs/media/editor.png) or [try the same figure](examples/mapk.motif.json).*

## Make your first figure

1. **[Open the editor](https://motif.jordeng55.workers.dev/editor/)** or [download Motif.html](https://github.com/AulendurForge/Motif/releases/latest/download/Motif.html) and open it in your browser. The [offline kit](https://github.com/AulendurForge/Motif/releases/latest/download/Motif.zip) also includes editable examples and a coauthor exercise. Extract the ZIP first.
2. Choose **Sketch a pathway** above the example. Paste the two lines below, keep **New figure** selected and choose **Create figure**. You can also reach the sketcher from **Insert**.
3. Drag MEK, double-click a label, or pull a blue connection point into empty space to add another molecule.

```text
RAS -> RAF -> MEK -> ERK
Inhibitor -| MEK
```

Both lines refer to the same MEK object. The second line adds an inhibitory connection. [See the sketch preview](docs/media/sketch.png).

> [!IMPORTANT]
> **Save copy** downloads your full editable `.motif.json` project. Save before closing the standalone editor. To pick up where you left off, choose **File → Open project**. For a collaborator, use [**Export → Share a clean copy**](docs/guide.md#share-an-editable-figure) to review the title, notes and imported images first.

On a trusted device, use **File → Recovery & recent projects** for [automatic local drafts and named checkpoints](docs/guide.md#recover-an-offline-project). Motif Web and the downloaded editor start in **Session only** mode. To work on another device or switch between them, transfer the saved project file.

## Compare and share two conditions

Open `practice/two-conditions.motif.json` from the offline kit. Select **Relay** in panel B. Change **Shared label** to rename both copies, then move the object in B. Panel A keeps its original layout. Choose **View → Compare panels** to see the difference in state.

[![Motif compares two synthetic conditions. Only the Relay in panel B carries a P mark.](docs/media/compare.png)](docs/guide.md#compare-experimental-conditions)

| What you need | Choose |
| --- | --- |
| A working file with notes, sources and original images | **Save copy** |
| An editable project for a coauthor | **Export → Share a clean copy**. Check the title and preview. Working notes and images are optional. |
| A figure with its supporting evidence | **Export → References & package**. Choose the references for an editable project, SVG, artwork credits and optional CSV. |

Open the downloaded copy before sharing it. Including raster images also includes the cropped areas and embedded metadata. **Use the same version on both devices** for matching export presets and checks. Keep a backup of older files.

[Try the two-person exercise](docs/coauthor-review.md) · [See the sharing controls](docs/media/handoff.png) · [Review local data handling](SECURITY.md)

## What you can draw

| In the lab | In Motif |
| --- | --- |
| A receptor in a membrane | Drop a receptor, GPCR, channel, or transporter onto a lipid bilayer. Move or resize the membrane and its attachments follow. |
| A signaling cascade | Choose among 16 connection types, including activation, inhibition, binding, phosphorylation, and translocation. Drag endpoints, bend an arrow, or mark a proposed interaction. |
| Two experimental conditions | Duplicate a panel, change one molecular state, and keep shared labels consistent across the figure. |
| A recurring complex | Start with one of 12 [editable assemblies](docs/media/assemblies.png) or save a selection to [My assemblies](docs/guide.md#keep-a-personal-assembly-shelf) for other figures. |
| Consistent colors | [Exchange a lab palette](docs/guide.md#reuse-colors-across-figures) as a small file or copy formatting across a selection. |
| A composite figure | Combine diagrams with [SVG plots, PNGs or JPEGs](docs/guide.md#work-with-images). Edit supported plot text, crop images, add a calibrated scale bar and check source detail at print size. |

The [searchable library](docs/media/library.png) has **410 local assets**. It includes 117 Motif symbols and shapes plus 293 illustrations from [Bioicons](https://github.com/duerrsimon/bioicons). [Browse the examples](examples/README.md) for membrane proteins, gene expression, cell anatomy, and signaling.

### Explore the 50 cell biology drawings

Choose **50 new** in the library. Search for `MICAL-L1`, `F-actin`, or `scissors`. Try **Templates → Autophagosome formation and fusion**, then Option-click or Alt-click the autophagosome and use **Detail colors** to change its cargo.

[![Autophagosome formation and fusion in the offline editor, with the new cell biology library and detail colors open](docs/media/cell-biology.png)](artwork/cell-biology.md)

**[See all 50 drawings](artwork/cell-biology.md)** · [Print the one-page key](examples/cell-biology.pdf) · [Download individual SVGs](https://github.com/AulendurForge/Motif/releases/latest/download/Motif-Cell-Biology.zip)

For a [sketch with named proteins](docs/media/illustrated-sketch.png), paste `EHD1 -- MICAL-L1 -- Syndapin 2` into **Insert → Sketch a pathway** and check **Use matching cell biology drawings**. Each protein, caption, and binding line stays editable.

## Preparing a manuscript

**Export → Publication export** previews the figure at your chosen width. Review clipped labels, text sizes, stroke weights, image resolution, contrast and arrow overlaps. Choose a warning to edit the item. Choose SVG for vector editing, PNG or TIFF for a specified resolution, or Print / PDF for a PDF through your browser.

Try the [two-panel ERK figure](https://motif.jordeng55.workers.dev/?format=nature). Choose **Show original** to see which labels shrink below 5 pt at Nature’s column width. **Edit this figure** opens the example with editable artwork and simulated data. In Publication export you can enlarge small labels together and undo the changes in one step.

The [publication guide](docs/publication.md) covers IJMS, Cancer Letters, Nature, PLOS Biology and PLOS ONE, widescreen slides, print posters, AACR e-posters and custom sizes. Confirm your venue’s current instructions. Motif checks selected requirements and leaves the layout decisions to you.

[Inspect an example PDF at 180 mm](examples/mapk.pdf) · [See the export settings](docs/media/publication.png) · [Read the publication checklist](docs/publication.md)

### Can I use the artwork in a paper?

Yes. Aulendur dedicates Motif’s **original figure artwork and examples** under [CC0 1.0](LICENSES/CC0-1.0.txt). The included Bioicons illustrations are drawn from the upstream CC0 collection. Motif requires no publication fee or mandatory credit for these drawings. The editor’s **source code** is [MIT licensed](LICENSE).

Use **File → Artwork sources → Save credits** for the creators and links behind the Bioicons illustrations in your project. Keep that record with your manuscript. Imported images, third-party content, and research data remain subject to their own permissions. Check your journal’s requirements, including any disclosure rules for AI use.

[Artwork terms and provenance](artwork/README.md) · [Per-illustration source list](artwork/bioicons.csv) · [Software notices](THIRD_PARTY_NOTICES.md)

## Optional AI collaboration

The local workspace gives a connected AI assistant access to the same editable document through the Model Context Protocol (MCP). Select a molecule and try a request like this.

> Use Motif to propose renaming just this copy to ERK1/2. Keep the position and connections. Leave the change for me to review.

An assistant can search the library, lay out a pathway, preview a batch, and leave it in [AI edits](docs/media/review.png). Independent changes can merge. If both of you change the same field, Motif reports a conflict.

**Privacy matters for unpublished work.** The standalone editor has no model connection. A hosted client may receive figure contents and notes. The MCP server also exposes a direct write tool. [Read about review, local data, and client setup](docs/guide.md#work-with-an-assistant) before connecting a model.

## Run from source

The download above needs no installation. For local autosave, MCP, or development, use Node.js 24 or newer and npm.

```sh
git clone https://github.com/AulendurForge/Motif.git
cd Motif
npm ci
npm start
```

Open the loopback URL printed in the terminal. The workspace keeps one active document in `~/.motif/workspace.sqlite`. Save project copies for separate figures and backups. With a configured Codex CLI, `npm run codex` starts the editor and a client session together on macOS.

| Command | Result |
| --- | --- |
| `npm run build` | Build the portable `Motif.html` and a static `dist/index.html` |
| `npm run build:site` | Build the [public site](docs/hosting.md), gallery and browser editor in `artifacts/site/` |
| `npm run smoke:site` | Exercise the public site in Chrome on a temporary loopback server |
| `npm run test:feedback` | Build and test the [optional feedback service](docs/feedback.md) with simulated responses |
| `npm run smoke:feedback` | Test the feedback form and retry flow locally in Chrome without sending a ticket |
| `npm test` | Rebuild and test the document engine, catalog, exports, storage, and MCP protocol |
| `npm run smoke` | Exercise the editor in installed Chrome with a disposable database and an MCP client |
| `npm run check:examples` | Check the example files, sources, print sizing and handoff package |

[Architecture](docs/architecture.md) · [Hosting and accounts](docs/hosting.md) · [Security](SECURITY.md) · [Release notes](CHANGELOG.md)

## Help improve Motif

Which molecule did you end up drawing by hand? Which revision took ten clicks? A short report from a real figure is useful even if you never write code.

**[Send private feedback](https://motif-feedback.jordeng55.workers.dev/)** or choose **Help → Send feedback** in Motif Web. Report a bug, request a feature or illustration, suggest a scientific correction or leave a general comment. No account is required. Each report goes to a private Trello inbox. Your email and setup details are optional. The form never attaches your figure. [How feedback is handled](https://motif.jordeng55.workers.dev/privacy/#feedback)

### Public contributions on GitHub

- [Request a symbol or template](https://github.com/AulendurForge/Motif/issues/new?template=artwork.yml) with a description and a public reference.
- [Propose a teaching figure](https://github.com/AulendurForge/Motif/issues/new?template=example.yml) and list the sources behind its interactions.
- [Share feedback from a lab or classroom](https://github.com/AulendurForge/Motif/issues/new?template=feedback.yml) or [report a bug](https://github.com/AulendurForge/Motif/issues/new?template=bug.yml).
- [Contribute an illustration, example, documentation fix, or code change](CONTRIBUTING.md).

Please use public or synthetic examples. **Keep unpublished research, personal information, and restricted images out of public issues.** Motif is an early release. Its examples are simplified diagrams. Review the scientific claims and exported artwork before submission.

## Acknowledgments and citation

Motif is an open-source project by [Aulendur](https://github.com/AulendurForge). Thank you to [Bioicons](https://bioicons.com/) and the illustrators who shared their work, and to the researchers who help improve the editor.

If Motif helped with a paper, a software citation helps other researchers find the tool. Use **Cite this repository** on GitHub or [CITATION.cff](CITATION.cff). Citation is appreciated and optional.
