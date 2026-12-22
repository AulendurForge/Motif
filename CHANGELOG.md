# Changelog

## [0.6.0](https://github.com/AulendurForge/Motif/releases/tag/v0.6.0) · 2026-12-22

### Check a figure at publication size

- **Publication export** adds IJMS, Cancer Letters, Nature, PLOS Biology and PLOS ONE presets, 16∶9 slides, print posters and AACR e-posters. Review labels at output size and enlarge small text in one undoable edit. See the [guide to selected checks](docs/publication.md).
- The [home page](https://motif.jordeng55.workers.dev/?format=nature) shows an editable ERK pathway and simulated chart across six formats. Inspect the linked guidance, compare original and adjusted layouts, download the artwork or print either poster size.
- The [offline kit](https://github.com/AulendurForge/Motif/releases/download/v0.6.0/Motif.zip) includes the six editable layouts and a short exercise in `practice/ERK`. No account or network connection is needed.

### Use Motif Web

- Motif Web offers optional passkey accounts and **File → Save online** for five private projects of up to 1 MiB each. School emails label passkeys on your device. Editing without an account and downloading local files remain free.
- The hosted site counts anonymous usage by day with a browser opt-out. The static-only build and offline download omit account and counting code. See the [hosting guide](docs/hosting.md).
- [Motif Web](https://motif.jordeng55.workers.dev/) opens the browser editor without an account or installation. Drag MEK on the home page and carry the change into the editor or download the editable project to share with a collaborator.
- The public editor supports local draft recovery and the same editable files as the offline download. [Hosting instructions](docs/hosting.md) cover the full static site and an editor-only installation.
- **Help → Send feedback** opens a separate [private form](https://motif-feedback.jordeng55.workers.dev/) for bugs, requests, scientific corrections and comments. Reports receive a reference. Contact details and setup information are optional. The editor attaches no project data.

## [0.5.0](https://github.com/AulendurForge/Motif/releases/tag/v0.5.0) · 2026-12-20

### Revise figures with a coauthor

- Duplicate a condition, edit a label locally or across all linked copies, and compare changes to labels, states and connections. Optionally synchronize positions and styles. Reorder panels, set gutters and headings, and edit one shared legend.
- **Export → Share a clean copy** creates a separate editable project with fresh IDs. Working notes and images are optional. SVG downloads and MCP figure exports omit internal IDs derived from earlier sketch labels.
- Add DOI, PMID or URL references to an interaction. Choose the sources to include in a CSV or a ZIP with the figure, editable project and artwork credits. Working notes stay out of the package.
- Try the [two-person exercise](docs/coauthor-review.md) in the [offline kit](https://github.com/AulendurForge/Motif/releases/download/v0.5.0/Motif.zip). It includes a synthetic plot, an editable two-panel project and an 89 mm proof.

### Check artwork before submission

- [Publication export](docs/publication.md) checks lettering, clipping, overlaps, line weights, contrast and image detail at the requested width. Select warnings to inspect items. Preview grayscale and simulated color vision differences.
- Double-click labels to add Greek letters, italics, superscripts and subscripts. Figure-wide text changes resize legend symbols and wrap long legends.
- Keep image proportions, crop reversibly, replace one image or draw a calibrated scale bar. Import [supported SVG plots](docs/guide.md#bring-in-a-vector-plot) with editable text. Export RGB TIFF or copy a panel or figure as a PNG.
- Project files and SVGs retain original raster images, including cropped areas. Review them before sharing.

### Start, edit and recover work

- Start with a sketch, blank page, template or existing project. Optional local [drafts and checkpoints](docs/guide.md#recover-an-offline-project) support recovery in the same browser. Session-only mode is the default.
- Search the library, current figure and layers. Trace connections on hover. Continue an existing sketch or insert a separate copy. Assemblies look for open space and offer a placement preview on crowded panels.
- Copy formatting, apply an exact gap around a reference object, reuse named palettes and save selections to a personal assembly shelf. Press **Z** to zoom to a selection, **Shift + Z** to return and **?** to search shortcuts.

**Compatibility** — Motif opens older version 1 projects. Keep a backup and use 0.5.0 or newer to exchange projects using the new features. The [source-linked example](examples/interaction-sources/README.md) is available for review in the repository and awaits independent scientific review.

## [0.4.0](https://github.com/AulendurForge/Motif/releases/tag/v0.4.0) · 2026-12-18

### Cell biology collection

- [50 original CC0 drawings](artwork/cell-biology.md) bring the offline catalog to 410. Browse them together with **50 new** or search for names and aliases.
- Four new assemblies cover autophagy, endosomal recycling, actin severing, and kinesin transport. All 12 assemblies can be edited in the browser or composed through MCP.
- **Detail colors** adjusts the new drawings’ accents. Four filament drawings adapt their repeats as they resize. LAMP1 and the transferrin receptor dock to bilayers.
- **Use matching cell biology drawings** is optional in the pathway sketcher. The same option is available as `illustrations: true` in MCP `sketch_pathway`.
- A [printable key](examples/cell-biology.pdf), [editable project](examples/cell-biology.motif.json), and [individual SVG pack](https://github.com/AulendurForge/Motif/releases/download/v0.4.0/Motif-Cell-Biology.zip) accompany this release.

Earlier projects open as before. Use 0.4.0 or newer to open projects that reference these new drawing IDs.

## [0.3.0](https://github.com/AulendurForge/Motif/releases/tag/v0.3.0) · 2026-12-18

First public release of Motif by Aulendur.

- Standalone offline editor, editable projects, five example files, and a static build.
- 360 local assets, eight assemblies, and 16 connector types. Sketch pathways from text or arrange them manually.
- Linked molecular copies, draggable labels, membrane docking, layered panels, and undoable edits.
- Publication-size SVG, PNG, and browser PDF output, plus per-project artwork credits.
- Optional local SQLite workspace and eight MCP tools for reading a selection, planning, previewing, and reviewing edits.

Earlier version 1 projects with the `.pathway.json` extension can be opened and saved as `.motif.json`. For limitations and data handling, see the [guide](docs/guide.md).
