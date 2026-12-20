<p align="center">
  <img src="docs/brand/banner.svg" alt="Motif by Aulendur — an open-source figure editor for biology" width="100%">
</p>

<p align="center">
  <a href="https://github.com/AulendurForge/Motif/releases/latest/download/Motif.html"><strong>Download Motif</strong></a> &nbsp;·&nbsp;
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

The editor runs in a desktop browser from a single file. You can work offline, without an account, a subscription, or a figure upload. Aulendur built Motif so labs can share both the finished figure and the source a colleague needs to revise it.

<a href="docs/media/editor.png">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/editor.png">
    <img src="docs/media/demo.gif" alt="In Motif’s MAPK example, moving MEK reroutes both arrows. A reviewed edit renames ERK to ERK1/2 while preserving the new layout." width="100%">
  </picture>
</a>

*The offline Assistant example uses a scripted rename. [Open the full-size screenshot](docs/media/editor.png) or [try the same figure](examples/mapk.motif.json).*

## Make your first figure

> [!NOTE]
> This branch describes work since 0.4.0. The download links above point to the published release. Run `npm ci` and `npm run build` in the source checkout for this preview, then open `Motif.html`. Use the same build for both people in a [coauthor review](docs/coauthor-review.md). Keep original project files because earlier editors may reject new features.

1. Open the preview’s **Motif.html** in a desktop browser. The published [ZIP kit](https://github.com/AulendurForge/Motif/releases/latest/download/Motif.zip) includes six editable examples and two PDFs.
2. Choose **Sketch a pathway** above the example. Paste the two lines below, keep **New figure** selected and choose **Create figure**. You can also reach the sketcher from **Insert**.
3. Drag MEK, double-click a label, or pull a blue connection point into empty space to add another molecule.

```text
RAS -> RAF -> MEK -> ERK
Inhibitor -| MEK
```

Both lines refer to the same MEK object. The second line adds an inhibitory connection. [See the sketch preview](docs/media/sketch.png).

> [!IMPORTANT]
> **Save copy** downloads your full editable `.motif.json` project. Save before closing the standalone editor. To pick up where you left off, choose **File → Open project**. For a collaborator, use [**Export → Share a clean copy**](docs/guide.md#share-an-editable-figure) to review the title, notes and imported images first.

On a trusted device, use **File → Recovery & recent projects** for [automatic local drafts and named checkpoints](docs/guide.md#recover-an-offline-project). The offline editor defaults to **Session only** for shared computers.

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

### Explore 50 new cell biology drawings

Choose **50 new** in the library. Search for `MICAL-L1`, `F-actin`, or `scissors`. Try **Templates → Autophagosome formation and fusion**, then Option-click or Alt-click the autophagosome and use **Detail colors** to change its cargo.

[![Autophagosome formation and fusion in the offline editor, with the new cell biology library and detail colors open](docs/media/cell-biology.png)](artwork/cell-biology.md)

**[See all 50 drawings](artwork/cell-biology.md)** · [Print the one-page key](examples/cell-biology.pdf) · [Download individual SVGs](https://github.com/AulendurForge/Motif/releases/latest/download/Motif-Cell-Biology.zip)

For a [sketch with named proteins](docs/media/illustrated-sketch.png), paste `EHD1 -- MICAL-L1 -- Syndapin 2` into **Insert → Sketch a pathway** and check **Use matching cell biology drawings**. Each protein, caption, and binding line stays editable.

## Preparing a manuscript

**Export → Publication export** previews the figure at your chosen width. Review clipped labels, text sizes, stroke weights, image resolution, contrast and arrow overlaps. Choose a warning to edit the item. Try **Figure text styles** to enlarge small text across the figure in one undoable edit. Choose SVG for vector editing, PNG or TIFF for a specified resolution, or Print / PDF for a PDF through your browser.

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
| `npm test` | Rebuild and test the document engine, catalog, exports, storage, and MCP protocol |
| `npm run smoke` | Exercise the editor in installed Chrome with a disposable database and an MCP client |

[Architecture](docs/architecture.md) · [Static hosting](docs/hosting.md) · [Security](SECURITY.md) · [Release notes](CHANGELOG.md)

## Help improve Motif

Which molecule did you end up drawing by hand? Which revision took ten clicks? A short report from a real figure is useful even if you never write code.

- [Request a symbol or template](https://github.com/AulendurForge/Motif/issues/new?template=artwork.yml) with a description and a public reference.
- [Share feedback from a lab or classroom](https://github.com/AulendurForge/Motif/issues/new?template=feedback.yml) or [report a bug](https://github.com/AulendurForge/Motif/issues/new?template=bug.yml).
- [Contribute an illustration, example, documentation fix, or code change](CONTRIBUTING.md).

Please use public or synthetic examples. **Keep unpublished research, personal information, and restricted images out of public issues.** Motif is an early release. Its examples are simplified diagrams. Review the scientific claims and exported artwork before submission.

## Acknowledgments and citation

Motif is an open-source project by [Aulendur](https://github.com/AulendurForge). Thank you to [Bioicons](https://bioicons.com/) and the illustrators who shared their work, and to the researchers who help improve the editor.

If Motif helped with a paper, a software citation helps other researchers find the tool. Use **Cite this repository** on GitHub or [CITATION.cff](CITATION.cff). Citation is appreciated and optional.
