# Changelog

## Unreleased

- SVG downloads and MCP figure exports drop editor identifiers that could reveal earlier sketch labels. Artwork credits use neutral placement numbers.
- **Share a clean copy** previews a separate editable project with fresh IDs and no unused records. Authors can include evidence notes and original images. **Save copy** still keeps the full working project.
- **Publication export** now checks text, clipping, arrow overlaps, strokes, contrast and image detail at the requested width. Inspect warnings, move clipped captions, simulate color vision and adjust text sizes across the figure.
- Double-click to edit a label on the canvas, add Greek letters or format a range as italic, subscript or superscript. Earlier projects open unchanged. New optional label and figure styles require this build or newer.
- The offline editor offers optional browser drafts, named checkpoints, recent project thumbnails and warnings before replacing unsaved work. Session-only mode remains the default.
- Choose a sketch, blank canvas, template or existing project above the starter figure. A first sketch creates a clean one-panel project with its own title.
- Compare panels by linked identity, reset overrides, unlink copies or synchronize selected positions and styles. Reorder tabs, adjust the panel grid and edit a shared legend.
- Find molecules in the open figure, search by common abbreviations and Greek names, or insert a generic protein with an exact label. Reuse recent assets, filter layers by label or relationship and hover to trace connections.
- Assemblies look for space and preview alternatives on a crowded page. Extend a sketch from an existing object, fit a panel to its contents, route connections around objects and inspect overlapping labels.
- Image controls preserve proportions, crop reversibly, replace one copy and draw a calibrated scale bar. Publication export reports the visible source detail and supports RGB TIFF. Copy a panel or figure as PNG, with a download fallback.
- Import a supported SVG plot with a preview, edit plain text labels and retain vector artwork in SVG and browser PDF. The print page uses its own clipping paths.
- Keep interaction sources separate from working notes. Review DOI, PMID and URL entries for a CSV or a ZIP with editable project, SVG, credits and chosen references. A source-linked teaching example is ready for independent review.
- Copy formatting, preview exact gaps around a reference, zoom to the selection and return to the previous view. Search keyboard shortcuts with **?** and toggle editing tips in Help.
- Reuse recent colors in this tab. Save lab palettes in the browser or exchange named color sets as standalone JSON files.
- Save a selection to **My assemblies**. Search thumbnails by name or label and insert an independent group in another figure. Download or remove each saved assembly separately.
- Figure-wide type changes resize legend symbols and wrap long legends. Layout and print checks flag images placed over labels and state badges.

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
