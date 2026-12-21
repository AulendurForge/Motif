# How Motif works

The editable figure is the source of truth. The mouse, keyboard and AI client use the same validated operations. A researcher can rename one protein, move its label and ask for a second panel without reconstructing the figure.

## One document, two ways to work

The [public website](hosting.md) builds from the portable editor and enables an allowlist of built-in project links. The home page renders examples at build time. A small module uses the editor’s connection geometry while the visitor drags MEK. A separate example shares journal limits, point conversions and raster encoders with the editor. Links select a fixed example, a specific check view or a pair of bounded MEK coordinates. The editor reads the fragment once on startup. A later fragment change leaves the canvas alone.

The portable editor runs from one HTML file. It holds the current figure in memory, exports a self-contained project with its imported images and never requires a server. The drawing engine produces SVG with selectable objects, text, ports, handles and connectors. Export removes editor controls and evidence notes. The SVG is useful for finishing in another design tool. Open the JSON project to preserve relationships and return to Motif.

In the live workspace, the browser speaks to a loopback HTTP service and the AI client speaks stdio MCP. Both use the same SQLite store. By default the database lives in `~/.motif/workspace.sqlite` outside the source tree. Set `MOTIF_DB` to the same absolute path for the browser service and MCP server to work on a separate document. An idle editor polls every 700 ms and pauses refresh during a drag, form edit, dialog or review. The client can ask what the author selected. A save is one atomic batch, including any attached receptors that follow a membrane.

| Piece | Responsibility |
| --- | --- |
| `src/model.js` | Project and operation schemas, stable IDs, relationship validation, attachment constraints and field differences |
| `src/history.js` | Undo and redo, guarded replay of edits based on an earlier revision |
| `src/library.js`, `src/art.js`, `src/bioicons.json` | Search, asset metadata, procedural symbols, editable colors and locally bundled vector art |
| `src/illustrations/` | The cell biology index, native drawing functions, repeat geometry, and detail colors |
| `src/render.js` | Panel layout, geometry, shape and text rendering, arrowheads, SVG, approximate bounds and collision checks |
| `src/connection.js` | Connector routes and attachment points shared by the editor and interactive example |
| `src/web-start.js`, `src/web-link.js` | Built-in gallery projects, demonstration coordinates and launch links |
| `site/` | Static site, gallery thumbnails, privacy page, content security policy and output checks |
| `hosted/` | Optional [passkey accounts](hosting.md), private project copies, aggregate counts and a local report for operators |
| `src/feedback-link.js` | Separate feedback URL and the edition and release fragment |
| `feedback/` | [Optional form and Worker](feedback.md) with shared validation, spam checks and private Trello delivery |
| `src/publication.js` | Millimeter dimensions, label-size estimates and PNG print density |
| `src/raster.js`, `src/image-tools.js` | Source pixel geometry, cropping, proportional resizing and calibrated scale bars |
| `src/plot-import.js`, `src/plot.js` | Detached SVG import, typed plot validation and local vector rendering |
| `src/tiff.js` | [TIFF 6.0](https://www.itu.int/itudoc/itu-t/com16/tiff-fx/docs/tiff6.pdf) uncompressed RGB output with resolution tags |
| `src/citations.js`, `src/source-tools.js`, `src/handoff.js` | Offline identifier checks, author selection, reference table and cleaned project package |
| `src/archive.js` | [ZIP stored entries](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT) with fixed filenames and CRC checksums |
| `src/placement.js` | Free-space search, connector bends, placement previews and fitting |
| `src/preflight.js`, `src/proof.js` | Browser text and stroke measurements, advisory checks and export preview |
| `src/lettering.js`, `src/text-tools.js` | Plain-text labels with optional character ranges, inline editing and figure-wide type |
| `src/panels.js`, `src/comparison.js`, `src/panel-tools.js` | Shared geometry, optional bidirectional position and style links, condition comparison, layout and legend editing |
| `src/sketch.js`, `src/motifs.js` | Author-supplied paths and reusable assemblies expanded to ordinary operations |
| `src/fragments.js` | Selection projects and ID remapping when copying a subgraph |
| `src/arrange.js`, `src/guidance.js` | Format sampling, spacing relative to a fixed reference, selection previews, platform shortcuts and editing tips |
| `src/palettes.js`, `src/palette-tools.js` | In-memory recent colors, strict palette files and optional named palettes in local storage |
| `src/local-records.js`, `src/shelf.js`, `src/shelf-tools.js` | Transactional local index and payload storage, thumbnail generation and personal assembly reuse |
| `src/app.js` | Browser gestures, inspector, menus, review, files and export |
| `src/sharing.js` | Strip editor identifiers from exported SVG and build editable coauthor copies with remapped links |
| `src/recovery.js`, `src/recovery-dialog.js` | Opt-in IndexedDB drafts and checkpoints, per-project file status and isolated previews |
| `src/media.js`, `store.js` | Local image validation, workspace transactions, up to 30 undo steps, one pending proposal and the last selection |
| `web.js`, `mcp.js` | Loopback browser service and stdio protocol adapter |

## Local recovery

The standalone and static editors default to in-memory work. Only after opt-in does Motif write an IndexedDB recovery record at this editor path. A small index and the complete project are committed in one transaction. The index includes a revision token, so editing a draft that another tab changed creates a distinct copy. Previews use an isolated image map. Restoring uses the same validation as opening a file. The live SQLite workspace does not initialize browser recovery.

Named assemblies use a separate IndexedDB database at this address. A shelf write includes a thumbnail and a clean single-panel selection with opt-in references and selected image originals. Each insertion remaps graph identities and uses the destination project's placement and undo logic. Turning off recovery removes only drafts and checkpoints. Palettes use a separate browser preference containing names and hex values.

## Publication preview

The browser measures the unmodified export SVG inside an isolated shadow root. It converts text bounds and nested transforms back to drawing units, then to physical units using the chosen width. Highlighting and simulation filters are added to the preview alone. The approximate color-vision previews use the [Machado, Oliveira and Fernandes model](https://doi.org/10.1109/TVCG.2009.113) with [severity 1.0 matrices](https://rdrr.io/cran/PortinariColors/src/R/colorblind.R) in linear RGB.

## Cell biology drawings

The [collection](../artwork/cell-biology.md) is a filter across existing catalog entries. Each ID resolves to the same drawing in the Assets panel, saved projects, SVG export, and MCP previews. Palettes drive the main fill and outline. Detail colors use each node’s existing hex replacement map. The SVG renderer rebuilds repeat patterns from the placement’s aspect ratio, including after a save and reopen. Drawing counts are bounded for extreme aspect ratios.

The editor and MCP share the sketch planner. `sketch_pathway` accepts `{"source":"EHD1 -- MICAL-L1 -- Syndapin 2","illustrations":true}`. The planner matches normalized names, asset IDs and explicit aliases. General search keywords never pick a drawing automatically. The operations retain the supplied labels. Without the option, the existing layout and protein symbols are unchanged.

For an existing panel, `compose_assembly` accepts `autophagy`, `recycling`, `severing` and `motor` alongside the original assemblies. Read `search_assets` for their sizes and current IDs. Use the result of a preview to check label placement and avoid overlaps before submitting changes.

## Object identity

An **entity** stores a shared molecular identity, default label, artwork ID and palette. A **node** places the entity in one panel, with its own position, size, rotation, label override, label offset, marks, appearances and optional lock. A **connection** links two node IDs in the same panel. Its biological relationship determines the default line and endpoint symbols. The author can choose ports, routing, bend, custom labels, proposed status and evidence notes.

A normal duplicate creates independent entities. A linked copy or a duplicated panel shares entity IDs. A position change affects one node. An entity rename updates all linked copies except those with local overrides. A docked protein stores a membrane ID and a fractional anchor. The model recalculates its coordinates when the membrane changes. A saved selection carries only the chosen entities, their placements and internal connections. Import assigns fresh IDs, preserves links within the selection and drops references to omitted objects.

### A revision made together

Suppose the assistant reads revision 8. The author then drags ERK in panel A to the right, creating revision 9. The following request changes that copy’s label.

```json
{
  "baseRevision": 8,
  "operations": [
    {
      "op": "editNode",
      "panel": "A",
      "id": "erk",
      "changes": { "labelOverride": "ERK1/2" }
    }
  ]
}
```

The engine computes the requested change against revision 8 and then against revision 9. It checks the field paths and both old and new values. A drag affects different fields, so both edits survive. A competing change to that label, a deleted target or new edits inside a panel being duplicated can produce a conflict. Undo, redo, opening a document or a base revision outside the retained history can also require another read. After a conflict, reconsider the operation against a fresh document. Blindly changing the revision number defeats the protection.

The store can detect conflicting writes. It cannot decide whether a scientific assertion is correct or whether two individually valid edits tell a coherent biological story.

## Protocol for an assistant

| MCP tool | Purpose |
| --- | --- |
| `read_figure` | Read revision, figure, panel IDs and last selection. Optionally request one panel, a neighborhood, non-default properties or a PNG. |
| `search_assets` | Search the same local catalog as the author. Return metadata, assembly IDs and optionally a visual grid. |
| `compose_assembly` | Plan a built-in assembly at a given location. Return IDs, operations and a visual preview. |
| `sketch_pathway` | Lay out named paths in a new or existing panel. Return editable operations and a preview. |
| `preview_edits` | Dry-run any supported batch and inspect changes, approximate warnings and a PNG. |
| `suggest_edits` | Queue one proposal for author review. The document stays unchanged until acceptance. |
| `apply_edits` | Commit a batch directly as one undoable revision. |
| `export_figure` | Return an SVG or rendered PNG. Imported image pixels appear as placeholders. |

To work on a dense figure, request `read_figure` with `compact` set to true. It omits default node and edge fields. Setting `nearby` to true returns the current selection, directly connected neighbors and relevant membrane attachments. A neighborhood can exclude linked copies in other panels. Read the whole figure before making a shared rename. A partial read limits returned data without restricting write access.

Use `placeAsset` for an independent object or `addNode` for another placement of an existing entity. Use `editEntity` for shared fields and `editNode` for one placement. Use `addEdge` and `editEdge` for directed relationships. IDs for entities are global. Node and edge IDs are unique inside one panel. Positions are object centers in panel coordinates, increasing rightward and downward. A visible panel heading takes the first 46 units. Negative stacking values draw behind connections. An empty `labelOverride` restores the shared label.

Sketches use a directed graph, longest-path ranks, short-branch alignment and curved feedback edges. They reuse exact names within the sketch and leave existing molecules alone. The result consists of ordinary placed objects and arrows. Moving one item never reruns the whole layout. No scientific mechanism is inferred from the names.

Prefer a review flow for scientific changes. A planner returns `baseRevision` and `operations`. Pass these to `suggest_edits` with a short title. Let the author decide in the editor. Reserve `apply_edits` for requested direct edits. The current server exposes both tools, so this convention is not an access restriction.

## Assets and privacy

The bundle contains original programmatic drawings and a curated [Bioicons CC0 subset](https://github.com/duerrsimon/bioicons/tree/30f1dd71314bf99d22668318769e5f91834660ee/static/icons/cc-0). The catalog generator checks the upstream license field, reads from the CC0 directory, filters and normalizes SVG elements and attributes, and records creator, path and source revision. Source paths determine stable asset IDs. The bundle uses local fonts. The editor does not fetch artwork at runtime.

To reproduce the bundled catalog, run `python3 scripts/catalog.py /path/to/bioicons` against a checkout at `30f1dd71314bf99d22668318769e5f91834660ee` with `static/icons/icons.json` and `static/icons/cc-0` present. Building the app from the archive needs only the included catalog. Recheck metadata, visual fidelity and saved document compatibility before replacing it.

Imported PNG and JPEG data and typed vector plots live separately in the local image table. Browser requests can omit previously loaded image bytes. The portable project file embeds its placed images. The MCP renderer has no populated image cache and emits placeholders. A hosted model can still receive the structured figure, text, notes and vector previews. Agents with other filesystem tools may have separate access. The database retains recent history and can retain unreferenced images. Store the workspace in a suitable local folder.

The SVG importer reads a detached document. A plot stores a list of typed paths, transforms, paint values, clipping rectangles and text, checked again when loading a file. The renderer generates fresh markup and escapes text. Raw XML, resource URLs and CSS are excluded. Cropped raster objects preserve the original image data in an editable project and SVG. Only the browser hydrates these media records.

## Current limits

- One active document per database, one pending proposal and one last selection. The live mode is for a person and an assistant on one computer. There is no internet collaboration service.
- Up to 16 panels, 1,200 entities, 300 nodes and 500 connections per panel. A single sketch allows 40 objects and 64 connections. These are validation limits. Complex vector art and large projects can slow redraws before those limits.
- A graphic from the catalog can be resized, rotated and often recolored. Its internal shapes are not an editable biological assembly. PNG and JPEG remain raster images. The editor does not import BioRender project files or recover molecular structure from a screenshot.
- The layout check is approximate. It can miss clipped labels and crossed arrows. SVG uses system fonts. Printing relies on browser settings. Review line weights, fonts and any raster images at final publication size.
