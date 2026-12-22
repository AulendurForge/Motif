# Motif user guide

Draw molecular mechanisms and pathways in your browser. The optional local workspace also supports editing with a connected assistant.

[Editor](media/editor.png) · [Sketch a pathway](media/sketch.png) · [Assets and layers](media/library.png) · [Assemblies](media/assemblies.png) · [AI review](media/review.png) · [Example PDF](../examples/mapk.pdf) · [Architecture](architecture.md)

## Try the editor

This guide covers Motif 0.6.0. For the [two-person exercise](coauthor-review.md), both participants should use the same version from the offline kit.

Open [Motif Web](https://motif.aulendur.com/editor/) in a desktop browser. To try an existing figure first, switch formats on the [home page](https://motif.aulendur.com/) and choose **Edit this figure**. The [gallery](https://motif.aulendur.com/#examples) opens six built-in examples. Each link starts a fresh copy. The URL does not save your edits.

For offline use, download [Motif.html](https://github.com/AulendurForge/Motif/releases/latest/download/Motif.html) or extract the [ZIP kit](https://github.com/AulendurForge/Motif/releases/latest/download/Motif.zip). The editor and its illustration library run locally. Both web and downloaded editions default to [session-only storage](#recover-an-offline-project). Use **Save copy** before closing the tab to keep an editable `.motif.json` project. **File → Open project** brings it back on either edition.

For an optional account on Motif Web, see [Save a project online](#save-a-project-online).

**Already used the earlier web address?** If you turned on browser recovery there, [open your earlier drafts](https://motif.jordeng55.workers.dev/editor/?recover=local) in the same browser profile. Restore a draft, choose **Save copy**, then use **File → Open project** in the [current editor](https://motif.aulendur.com/editor/). Browser storage and [anonymous count preferences](https://motif.aulendur.com/privacy/#usage) are separate for each address.

1. Choose **Sketch a pathway** above the example. Try the example below. Change the direction and watch the preview. **New figure** starts with only your sketch and its own title. Choose **New panel** to keep the original drawing. **Insert → Sketch a pathway** reopens the sketcher later.
2. Drag MEK. Its three arrows follow. Double-click the label to rename it, or hold Option on Mac or Alt on Windows while dragging the text to move just the label.
3. Drag a blue dot from MEK into empty space. Choose an interaction and search for a molecule. The editor inserts both the object and its connector. Drag to an existing object to connect it directly.
4. Select an arrow. Drag an endpoint to reconnect it or its middle handle to bend it. **Format** lets you change the relationship, route, label and attachment points, mark it as proposed or add a working note or a research source.
5. Use **Save copy** to preserve the editable project. Use **Export** for SVG, PNG, TIFF or the print dialog. Export one panel or the entire figure. Look over the result at its intended size.

```text
RAS -> RAF -> MEK -> ERK
Inhibitor -| MEK
```

Exact names repeated within one sketch refer to the same object. When you add `B → C` to a panel containing `A → B`, choose **Current panel** and then **Continue from B** to extend the existing path. **Create another B** keeps a separate copy. If several objects have that name, use their coordinates and the preview to choose. The parser runs locally without a model.

Sketches default to generic protein symbols. Select **Replace** to swap the artwork and keep the attached arrows. New connections try a clear curve around other objects. On an existing connection, **Route around objects** makes another attempt. Drag the middle handle to set a specific bend.

Check **Use matching cell biology drawings** to insert named illustrations. Try [this example](media/illustrated-sketch.png) with `EHD1 -- MICAL-L1 -- Syndapin 2`. The option recognizes the [50 cell biology drawings](../artwork/cell-biology.md), selected aliases, and built-in cells, organelles and vesicles. Unmatched names keep a generic symbol. Use `F-actin` or `G-actin` to specify the state. You supply the relationships.

| Input | Meaning |
| --- | --- |
| `A -> B` or `A → B` | Activation |
| `A -\| B` or `A ⊣ B` | Inhibition |
| `A -- B` | Binding |
| `A <-> B` or `A ↔ B` | Reversible transition |
| `A ~> B` | Indirect effect |
| `A [phosphorylates] B` | A named relationship from **More interactions** |

## Find the cell biology collection

Choose **50 new** at the bottom of the library. **Show all** clears the collection and search. You can also filter by category and press **/** to type a name. Try `autophagosomes`, `MICALL1`, `SQSTM1`, `PACSIN2`, or `cleavage`.

- Choose **Templates** to insert [an autophagy sequence](media/cell-biology.png), a MICAL-L1 recycling tubule, an actin severing site, or a kinesin with cargo.
- In **Format**, change the primary fill and outline, then use **Detail colors** for individual accent colors. **Reset** restores the original accents. A drawing is one selectable object. An assembly contains several such objects.
- Drag a side handle on F-actin, an actin bundle, a microtubule, or an intermediate filament to add or remove repeating subunits.
- Print the [visual key](../examples/cell-biology.pdf) or open [the editable sheet](../examples/cell-biology.motif.json) with **File → Open project**. The [separate SVG pack](https://github.com/AulendurForge/Motif/releases/latest/download/Motif-Cell-Biology.zip) works in other editors.

## Build and reuse figures

- **Assets** searches the current figure and the catalog. Choose a panel match to jump to an existing copy. For a name such as `ERK1/2`, choose **Add protein** to place a generic shape with your exact label. The same option appears when extending a connector. The clock shows artwork added in this tab. The star opens favorites saved in this browser.
- Click to place an object or drag to a precise location. **Shapes** contains geometry, text, lines, braces and callouts. Press **P** for a freehand path.
- **Layers** filters by visible label, interaction type or endpoint. Click a row to select the item. Hover over a molecule to trace incoming and outgoing connections and their other endpoints. These highlights stay in the editor.
- **Templates** offers 12 editable assemblies. Drag a receptor with ligand or a kinase cascade onto the canvas. Ungroup to select individual parts, or Option-click one member. The starting figures lower in the list open a new document after confirmation. **File → New figure** also offers a blank canvas.
- **Membranes** accept the built-in receptor, ion channel, GPCR, transporter, transferrin receptor and LAMP1. Enable the magnet and drop one on a straight or curved bilayer. Moving, resizing or rotating the membrane carries the attachment along. Drag it off to detach. Locking an attached object's position prevents the membrane from moving it.
- **Molecular states** stay with an individual copy. Drop a phosphate, Ub, Ac, Me, GTP or GDP on a protein to add a mark. Hold Option or Alt to place a separate mark. **Add state** creates a linked copy with a transition.
- **Copies** made with Duplicate have independent names. **Insert → Linked copy** and duplicated panels reuse molecular identities. A shared rename or palette change can affect every copy. Double-click and choose **Only this copy** for a local label. Clear **This copy** in Format to return to the shared name.
- **Save selection** in File creates a reusable project with only those objects and their internal interactions. Choose **Insert → Saved assembly from file** or drop the project file on a panel to insert an independent group. A multi-panel file lets you choose one source panel. Clicking an assembly looks for open space. If the panel is full, preview an enlarged page, a new panel or intentional overlap where available. A drop sets the location directly.
- **View → Fit panel to contents** adjusts the page around the artwork with a margin. Locked or position-synchronized objects keep the origin fixed. Use **Fit to window** to change only the view. The layout and publication checks flag possible label overlaps.
- **Local images** can be added from the toolbar or dropped onto a panel. PNG and JPEG imports remain single raster objects. Project JSON and browser SVG exports include their pixels. The document supports about 18 MB of imported images.
- **Panels** appear in the bottom bar. Use **+** for a linked duplicate or an empty page. Choose the tiles button to see all panels. Click the page background to edit page size and heading, or enable the automatic legend. Use **Layers** to select covered objects.

### Keep a personal assembly shelf

Select objects on one panel and choose **File → Save to my assemblies**. Review the thumbnail and give the group a name. Motif keeps connections between selected objects and drops working notes. You can include references. If you select images, the shelf stores the originals, including cropped areas and embedded metadata.

Choose **Templates → My assemblies** to find a saved group by name or visible label. **Insert** creates an independent group in the active figure. Ungroup it to edit individual parts. **Download** saves an editable project for use elsewhere. **Remove** deletes the browser copy and leaves inserted groups and downloads intact.

Use this feature on a trusted device. The shelf is stored separately from automatic drafts. It remains available at the same editor address in the same browser profile even when project recovery is off. If the browser blocks storage, choose **File → Save selection** for a full selection file including working notes.

### Arrange and inspect a selection

Select a reference object and choose **Edit → Copy formatting**. Shift-click the objects to restyle, then choose **Paste formatting**. You can also transfer formatting from one arrow to another. This preserves names, position, size, state marks and interaction details. Shared styles still follow the link settings for each copy. Use Undo once to restore every target.

Choose **Arrange → Spacing and alignment** to preview a horizontal or vertical layout. Choose the fixed object and set the gap between edges in drawing units. Turn off **Set edge gap** to align without changing spacing. A membrane and its attachments move together. Choose a locked object as your reference.

Press **Z** to zoom in on the selection and **Shift + Z** or **Back** to restore your previous view. Press **?** or choose **Help → Keyboard shortcuts** to search by action or key. Dismiss a tip with **×** and choose **Help → Show editing tips** to bring tips back.

### Reuse colors across figures

Choose **Lab palettes** in Format or Edit. Pick a target, then select a current, recent or saved color, use the color picker or enter a six-digit hex value. **Apply color** changes the selected objects together. With nothing selected, the target is the current page background.

Choose **New palette** in the browser list. Name it and choose **Add color** for each of up to 24 colors. **Save in browser** keeps this palette on your device until you delete it or clear browser data. Recent colors last for this tab only. **Download** creates a separate `.motif-palette.json` file containing only the name, color values and format version. **Import** opens one in the dialog. Save it there to keep it in this browser.

## Work with images

Select a PNG or JPEG and change its width or height. **Keep proportions** is on by default, including when resizing a group. **Crop** lets you drag on the source image or enter pixel coordinates. Use **Restore full image** to undo a crop later. Project and SVG files include the complete source, even outside the crop. Remove sensitive pixels and metadata before import.

For an image with square pixels, choose **Scale bar** and enter the known physical length of one original pixel and the desired bar length in the same unit. Confirm the calibration from the image source. The bar scales with the image. Remove it before unlocking proportions. **Replace image** changes this copy, retains the center and width where possible and resets crop and calibration. Check the placement of annotations after replacing it.

The print preview reports effective resolution using the visible pixels at the chosen physical width. A 240-pixel image spanning 120 mm has 50.8 effective ppi at any export resolution.

### Bring in a vector plot

Choose **Insert → Image or SVG plot** or drop an SVG on the page. Check the preview against your source, including fonts and clipping. Double-click a text element or choose **Edit plot text** to revise a label. Individual curves remain vector paths in the exported SVG. Change data and axes in the source plotting program, then use **Replace image**.

The importer accepts a subset of SVG, including solid-color paths and basic shapes, transforms, simple rectangular clips, local point symbols and single-line text. Export labels as plain SVG text and use inline styling. Text converted to outlines remains paths. External resources, scripts, embedded images, complex stylesheets, nested text spans and filters are unsupported. Use PNG when the drawing needs an unsupported feature. The import limit is 2 MB and 4,000 visible elements.

Motif stores typed drawing elements and text. The XML file and its metadata are excluded. Review the visible and clipped plot content before sharing. A clean editable copy replaces imported plots with placeholders unless you include the images.

## Compare experimental conditions

To try this with a synthetic diagram, open `practice/two-conditions.motif.json` from the offline kit. Compare [the linked copies](media/conditions.png) with [the list of differences](media/compare.png). Only panel B has the P mark.

Duplicate a panel with **+**. The new copies share their molecular identity. Hover over **All linked copies** to locate them on the canvas and in the panel tabs. A shared label or palette change applies across copies. Individual label overrides and custom fills take priority. **Reset** clears the local name and color overrides. **Unlink** preserves what you see and makes that object independent.

Use **Sync** to copy the selected object’s position or style to chosen copies and keep them synchronized. Positions use the same X and Y coordinates, so start with matching page sizes. Unlock a copy before moving it. A membrane attachment controls its own position. State marks and arrows stay local. **View → Compare panels** lists changes to objects, state marks, labels and interactions. Click a difference to select the relevant object.

Drag the tabs to reorder panels or choose **Arrange → Panel layout**. Set a row, stack or grid, change gutters and label style, and choose which headings to show. A full row scales proportionally to the grid width. A single-panel export uses its own page size. **Arrange → Figure legend** lets you name each interaction and replace the unedited MAPK starter keys. Review the preview before applying. Undo restores the previous keys.

## Save a project online

The [public app](https://motif.aulendur.com/) offers optional private storage. You can also use **Save copy** without an account.

1. Open [Create account](https://motif.aulendur.com/account/) and enter your school email. Save the passkey in a manager you can access on your other device. Motif receives the school domain only. Use **Sign in** with the original passkey when you return. Reentering an email creates a different account and cannot recover your files.
2. In the editor choose **File → Save online**. Check the account and destination. Confirm the upload only if you can store the whole project online, including notes, images and cropped areas. Each account can keep five projects up to 1 MiB each. Use a local download for larger work.
3. Open [My figures](https://motif.aulendur.com/account/#login) on another device. Choose a title to edit it. **Save online** lets you replace that copy or save a separate version. If the online copy has changed since opening it, download your edits and compare them with the latest version.
4. Use **My figures** to download or delete online copies. **Manage account** lets you delete the account after confirming your passkey. Signing out leaves local drafts, downloads and open tabs on this computer.

Keep your local backups. Accounts have no email reset. A link to a private copy requires its owner’s session. Share a reviewed project file with collaborators. [Online storage and usage controls](https://motif.aulendur.com/privacy/#online)

## Recover an offline project

On a shared computer, leave **Session only** on and avoid saving assemblies or named palettes to the browser. **Save copy** downloads a project. The time shown is when Motif requested the download. Check your download folder before closing the tab.

On a trusted device, select **File → Recovery & recent projects → Turn on recovery**. You can also click the status beside the figure title. After an edit, wait for **Draft saved**. Text still being typed into an open form is saved only after you apply it. Before a major revision, give it a name and choose **Save checkpoint**.

To resume, open the same editor at the same address in the same browser profile. Under **Recovery & recent projects**, check the thumbnail and timestamp and select **Restore**. A checkpoint stays intact when you edit the restored copy. **Forget** removes one local copy. **Forget all and switch to session only** clears drafts and checkpoints for this editor. These actions leave the current canvas and downloaded files in place.

Browser storage can be unavailable, full or cleared. Moving or renaming the HTML file can also change which drafts you see. Keep separate project files for important work. The live Node workspace continues to save to its own local database.

## Format scientific labels

Double-click a label or choose **Format label** in the inspector. Select characters, then choose italic, superscript or subscript. Insert a Greek letter from the menu. Enter applies, Escape cancels and Shift+Enter adds a line to an object label. For linked molecules, check the scope before applying. An edit to **Only this copy** leaves the shared name intact.

Use **Edit → Figure text styles** to change the typeface or set a size across the figure. The default setting enlarges text below your target and keeps larger labels. The target in points uses your last publication width and the selected panel scope. Review the preview for crowding. Formatted labels remain editable in the project and SVG. Use this build or newer to reopen projects that use the new formatting fields.

In a styled legend the symbols follow the text size. Long legends can take several rows. Recheck the page height after adjusting type. The layout and publication checks flag images that may cover text or state badges. Select the warning to move the image or send it behind an annotation. Transparent areas can trigger a warning. Always inspect the exported artwork.

## Record and share research sources

Select an arrow and choose **Sources**. Add a DOI, PMID or public HTTP or HTTPS URL and a short description of the claim it supports. Check **Proposed interaction** for a hypothesis. A solid arrow only means the author left this box clear. Motif checks identifier formats offline and leaves the interpretation to the author.

Keep unpublished comments in **Working note**. Save copy retains notes and sources. A connected MCP client can read these fields. The standard clean copy omits sources. To include selected ones, choose **Export → References & package**. Review each entry, including full URLs and descriptions. Nothing is preselected.

- **Selected references** creates a CSV keyed to panel and interaction in the current order. The table includes displayed endpoint labels or neutral object numbers for hidden names.
- **Figure package** creates a ZIP with a separate clean editable project, all-panel SVG at the requested width, artwork credits and an optional reference table. Only selected references enter the package. Working notes are excluded. Imported images and plots are placeholders unless you explicitly include them.

Reopen the ZIP and check the files before sending them. The [source-linked example in the repository](../examples/interaction-sources/README.md) illustrates the file format and is awaiting independent scientific review.

## Share an editable figure

Keep a **Save copy** download for yourself. It includes working names, unused records, working notes and original images. For a coauthor, choose **Export → Share a clean copy**. Edit the title and check the file name and preview. The separate project uses new internal IDs, replaces hidden panel names and drops unused objects and hidden labels. Linked copies, grouped objects, arrows and membrane attachments still work.

Working notes and original images are excluded by default. Omitted images become labeled boxes. If you [include images and plots](media/handoff.png), the recipient gets complete raster originals, including cropped pixels and metadata, and the imported vector content. Check visible text, the title, covered or clipped objects and imported material before sharing. Reopen the download with **File → Open project** to review it. Creating the copy leaves the working project and its save status unchanged.

Browser SVG downloads omit internal object identifiers and notes. They retain editable artwork, the figure title and embedded originals, including any metadata. Check these separately before sending an SVG.

## Export for a paper

Choose **Export → Publication export**. Choose the current panel or all panels, then select a [figure size preset](publication.md#set-the-output-size) or enter the journal’s requested width in millimeters. Width, format, resolution and warning minimums are remembered for the open project in this tab. Check the scope each time. The [export preview](media/publication.png) can fit the window or use the requested print dimensions. Screen scaling may affect apparent size.

When a label is too small, **Enlarge small text** opens a preview of changes across the figure. Select the text roles to update and check the spacing before applying. One undo restores the old sizes.

Set the minimum text size, line weight, effective image resolution and contrast ratio for your submission. Motif checks the browser’s rendered text, including marks, automatic legends, panel headings and individual lines. Hover over a warning to locate it. Click to return to the editor with that item selected. **Move inside** changes the label offset without shrinking the lettering. Undo reverses the move. Recheck the figure for new overlaps.

Warnings are advisory. Stroke checks report the thinnest stroke per item. Contrast estimates use the expected fill or panel background. The arrow check compares paths and tips to text bounds. Review layered objects, imported images and intentional overlaps yourself. Grayscale and color-vision simulations affect the preview only. A higher PNG export resolution cannot recover detail missing from the source.

SVG retains text and vector coordinates. PNG and TIFF set both the pixel count and print density at 144, 150, 300, 600 or 1,200 dpi, subject to canvas size limits. TIFF uses uncompressed 8-bit RGB on white. Print / PDF requests a page at the figure size. Check browser margins, scaling and paper settings before saving the PDF. The [MAPK example](../examples/mapk.pdf) was printed at 180 mm wide in Chrome.

For a presentation, choose **Talk slide** for a 16∶9 canvas. To print a full 48 × 36 inch sheet or make a 36 × 27 inch AACR e-poster, start with a 4∶3 canvas and choose the corresponding poster preset. Check page dimensions in the saved PDF. The [poster example](https://motif.aulendur.com/?format=poster) includes an editable title and simulated chart.

**Export → Copy figure** and **Copy current panel** put a PNG on the system clipboard. If the browser declines access, you can download the PNG. The ordinary **Copy** command still copies editable objects inside Motif.

## Keyboard and mouse

Press **?** to search the full list. On Windows and Linux, use Control in place of Command (⌘) and Alt in place of Option (⌥).

| Action | Shortcut |
| --- | --- |
| Search the library | / |
| Select, pan, text, pen, connect | V, H, T, P, C |
| Pan temporarily | Hold Space and drag |
| Zoom or fit | Command + scroll, +, −, 0 |
| Zoom to selection or return to the previous view | Z or Shift + Z |
| Select several objects | Shift-click or drag across blank space |
| Bypass snap or pick inside a group | Option or Alt |
| Move one or ten units | Arrow key or Shift + arrow key |
| Keep proportions or stretch | Drag a corner or Shift-drag a corner |
| Rotate in 15° steps | Shift-drag the rotation handle |
| Group or ungroup | ⌘G or ⇧⌘G |
| Duplicate, copy, paste | ⌘D, ⌘C, ⌘V |
| Copy or paste formatting | ⌥⌘C or ⌥⌘V |
| Undo or redo | ⌘Z or ⇧⌘Z |
| Save or open a project | ⌘S or ⌘O |

## Work with an assistant

The **Assistant** tab has scripted demonstrations and an operations preview. For a real model, use the live workspace.

With Node 24 or newer, follow the [source setup](../README.md#run-from-source) through `npm ci`. On macOS, if you have the Codex CLI installed and configured, run `npm run codex` or double-click **Motif with Codex.command** in the source folder. It opens a browser and starts your existing Codex CLI in Terminal with the `motif` MCP server enabled for this session. The launcher leaves global configuration alone. Exit Codex to stop the workspace. If you started with the standalone HTML, save a copy there and open that project in the live editor.

Select a molecule in the browser. Try this in the new Codex session.

> Use the Motif MCP tools. Call read_figure with nearby and compact set to true. Read my selection and suggest changing only this copy’s label to ERK1/2. Keep its position and interactions. Leave it for review in the editor.

While the suggestion is pending, drag a molecule. Choose **Review** and **Show original** to compare. **Apply edits** commits the batch. A competing edit to the same field requires a fresh proposal. Try a larger change with the same controls.

> Use Motif MCP to sketch a new panel with A → B → C and D ⊣ B. Show me a preview and leave the changes as a suggestion. Keep the original panel intact.

> Use Motif MCP to search the local assets for mitochondria. Show me the available illustrations before making any changes.

The connected client can also call `apply_edits` directly. Asking for suggestions is a workflow preference. It does not disable direct writes. Undo reverses a committed batch. A single pending suggestion can wait while you edit. Opening a project or using undo or redo clears pending review.

### Other clients and machines

**Start Motif.command** launches the live editor without Codex. Alternatively run `npm start` and open the loopback address it prints. Stop with Control-C. The browser and a local stdio MCP client share one active workspace. Point the client at your absolute Node executable, using the absolute path to `mcp.js` as its sole argument. By default both processes use `~/.motif/workspace.sqlite` under your home folder. To separate projects, set the same absolute `MOTIF_DB` for both processes.

The HTML file runs on its own. To use the live workspace on another computer, extract the source package, install Node 24 or later and run `npm ci` there. Only the combined Mac launcher needs an existing Codex CLI setup.

## Local data and artwork

The editor uses 117 original symbols and shapes plus 293 illustrations listed as CC0 by [Bioicons](https://github.com/duerrsimon/bioicons/tree/30f1dd71314bf99d22668318769e5f91834660ee/static/icons/cc-0). **File → Artwork sources** lists creators and source links for used Bioicons illustrations. See [artwork terms](../artwork/README.md) and the [publication checklist](publication.md). Keep track of the sources and permissions for your own imports. The editor uses no BioRender artwork, account or upload service.

Live mode saves the active project, recent undo history, last selection, pending proposal and imported files on disk. Old images may remain in the database after removal. Desktop sync or backups may copy these files. Use a trusted machine. There is no database encryption or per-user access control.

A hosted assistant can receive figure contents, including labels, shapes and notes. The included MCP tools substitute placeholders for imported image pixels. An agent with separate file access could still read local files. For sensitive work, keep the editor offline or use a client and model that process data locally. Browser SVG exports omit working notes but include imported images. Project files include notes.

The examples are schematic illustrations. The MAPK examples draw on Reactome’s [RAF/MAP kinase cascade](https://reactome.org/content/detail/R-HSA-5673001) and [nuclear events](https://reactome.org/content/detail/R-HSA-450282). A connection may summarize multiple steps. Review the biology, labeling, and layout before publication. Editing a relationship does not simulate downstream effects.

## Send feedback

Choose **Help → Send feedback** in Motif Web, or [open the private form directly](https://motif-feedback.jordeng55.workers.dev/) if you have an older download. It opens online in a separate tab. You can keep working on your figure.

Choose a topic. For a bug, mention the built-in example, the steps you took, what you expected and what happened. For a scientific correction, identify the specific illustration or label and include a public reference when available. Keep unpublished results, patient information and passwords out of the message. No figure or screenshot is attached.

Review the optional setup details and add an email only if you would like a reply. Complete the spam check and choose **Send privately**. Keep the reference for any follow-up. If delivery is uncertain, leave the form open and retry the unchanged message to reuse the reference. Closing or reloading the page can lose your draft.

The team reviews reports on a private Trello board. [Privacy and removal requests](https://motif.aulendur.com/privacy/#feedback) · [Public GitHub issues](https://github.com/AulendurForge/Motif/issues) · [Report a security concern](../SECURITY.md)

## Earlier projects

Motif 0.6.0 accepts earlier version 1 project JSON files, including files saved with the `.pathway.json` extension. Open a saved copy with **File → Open project**. Recheck labels and export settings, then save a new `.motif.json` copy. Older editors may reject files that use formatted text, panel synchronization, sources or new image data. Keep the original project and give collaborators the same editor version. Previously used local databases are not imported automatically.

## Development

See [Contributing](../CONTRIBUTING.md) for local setup, tests, artwork contributions, and release checks.
