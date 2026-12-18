# Cell biology drawings

[Print the A4 key](../examples/cell-biology.pdf) · [Open the editable project](../examples/cell-biology.motif.json) · [Download 50 transparent SVGs](https://github.com/AulendurForge/Motif/releases/latest/download/Motif-Cell-Biology.zip)

Choose **50 new** at the foot of the Assets panel, or select **Cell biology** in the category list. The numbering here follows the order in the editor.

![Numbered visual index of the 50 cell biology drawings. Names and asset IDs are listed below.](../examples/cell-biology.svg)

## Why these 50

We compared the original 360 items with the objects needed to illustrate autophagy, endosomal recycling, and actin remodeling. A generic vesicle could stand in for a compartment, but it could not show a closing isolation membrane or a recycling tubule. The only scissors match was a laboratory jack.

We put the requested drawings first, followed by the structures and interaction partners needed to build a figure around them. Symbols that work across multiple mechanisms also earned a place. The order reflects those editorial priorities. We have no usage ranking or search telemetry. Each entry adds a distinct drawing or visual state. The four assemblies reuse them and count separately.

## Start with a mechanism

| In Templates | Try editing |
| --- | --- |
| **Autophagosome formation and fusion** | Option-click or Alt-click the autophagosome, then change a cargo color in **Format → Detail colors**. |
| **MICAL-L1 on a recycling tubule** | Ungroup and move EHD1. Add a Rab GTPase and give it the specific name appropriate to your model. |
| **Actin filament severing** | Align the scissors guide with the intended site. Drag the side handle of F-actin to extend the filament. |
| **Kinesin cargo transport** | Change the length of the microtubule or replace the cargo. |

For a drawing from text, choose **Insert → Sketch a pathway** and check **Use matching cell biology drawings**. Try `EHD1 -- MICAL-L1 -- Syndapin 2`. The two binding lines represent the relationships you entered. Review the [evidence for EHD1](https://pmc.ncbi.nlm.nih.gov/articles/PMC2793294/) and [Syndapin 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC3667729/) for the system you are drawing.

## Reading the symbols

- **Autophagy.** An outlined ribbon represents one membrane. The phagophore is open. Two membranes enclose the autophagosome. A single limiting membrane surrounds the autolysosome. The amphisome includes internal vesicles. The LC3-II symbol includes its lipid anchor. See [molecular definitions of autophagy](https://pmc.ncbi.nlm.nih.gov/articles/PMC5494474/), [amphisome morphology](https://pmc.ncbi.nlm.nih.gov/articles/PMC4728360/), and [p62 and LC3](https://pmc.ncbi.nlm.nih.gov/articles/PMC5939046/).
- **MICAL-L1.** From left to right, the symbol uses a rounded CH domain, a LIM domain with two zinc fingers, two gold NPF marks, and a coiled tail. Positions and lengths are schematic. Search `MICALL1` for [MICAL-like protein 1](https://www.uniprot.org/uniprotkb/Q8N3F8/entry). [MICAL1](https://www.uniprot.org/uniprotkb/Q8TDZ2/entry) is a different protein. See the [domain study](https://pmc.ncbi.nlm.nih.gov/articles/PMC2793294/) and [tubular recycling model](https://pmc.ncbi.nlm.nih.gov/articles/PMC3667729/).
- **Traffic.** A bulb with short tubules, an elongated recycling tubule, and a compartment filled with vesicles distinguish three endosomal views. The protein icons emphasize recognizable parts, with simplified shapes and distances. See [early endosomes](https://pmc.ncbi.nlm.nih.gov/articles/PMC2810677/), [vesicle coats and fusion](https://www.ncbi.nlm.nih.gov/books/NBK26859/), [EHD proteins](https://pmc.ncbi.nlm.nih.gov/articles/PMC5697904/), [transferrin](https://pmc.ncbi.nlm.nih.gov/articles/PMC3156180/), and [retromer](https://pmc.ncbi.nlm.nih.gov/articles/PMC10348044/).
- **Cytoskeleton.** Use G-actin for a monomer and F-actin for a filament. The branch symbol uses an approximate 70° junction. The number of repeat units varies with the drawing width. See [actin organization](https://www.ncbi.nlm.nih.gov/books/NBK9908/), [Arp2/3 and branching](https://pmc.ncbi.nlm.nih.gov/articles/PMC7221352/), and [microtubule-based transport](https://pmc.ncbi.nlm.nih.gov/articles/PMC5411697/).
- **Other organelles.** The lipid droplet shows a [single phospholipid layer](https://pmc.ncbi.nlm.nih.gov/articles/PMC6746329/). The peroxisome includes a [crystalline core seen in some tissues and species](https://pmc.ncbi.nlm.nih.gov/articles/PMC13236845/). Check whether that detail fits your model.

The drawings are schematic and carry no quantitative scale. Colors, cargo counts, and generic domain shapes are illustrative. Check the mechanism, orientation, labels, and relevant primary literature before submission. All 50 illustrations are original Motif artwork under [CC0 1.0](README.md). The references above provide scientific context. No figure artwork was imported from these papers.

## Names and asset IDs

Use the name in the editor or the ID with the MCP `placeAsset` operation. Call `search_assets` with `{"category":"Cell biology","image":true,"limit":24}` for previews. Set `offset` to 24 and then 48 for the remaining entries.

| Rank | Drawing | Category | Asset ID |
| ---: | --- | --- | --- |
| 1 | Autophagosome | Autophagy & turnover | `autophagosome` |
| 2 | MICAL-L1 | Trafficking proteins | `mical-l1` |
| 3 | F-actin | Cytoskeleton & motors | `f-actin` |
| 4 | Scissors | Mechanism symbols | `scissors` |
| 5 | G-actin | Cytoskeleton & motors | `g-actin` |
| 6 | Cut-site scissors | Mechanism symbols | `cut-site` |
| 7 | Phagophore | Autophagy & turnover | `phagophore` |
| 8 | Autolysosome | Autophagy & turnover | `autolysosome` |
| 9 | Tubular recycling endosome | Membrane traffic | `tubular-endosome` |
| 10 | Early endosome | Membrane traffic | `early-endosome` |
| 11 | Branched actin | Cytoskeleton & motors | `branched-actin` |
| 12 | Microtubule | Cytoskeleton & motors | `microtubule` |
| 13 | Multivesicular body | Membrane traffic | `multivesicular-body` |
| 14 | Rab GTPase | Trafficking proteins | `rab` |
| 15 | EHD1 | Trafficking proteins | `ehd1` |
| 16 | Syndapin 2 | Trafficking proteins | `syndapin2` |
| 17 | LC3-II | Autophagy & turnover | `lc3-ii` |
| 18 | p62 / SQSTM1 | Autophagy & turnover | `p62` |
| 19 | Actin bundle | Cytoskeleton & motors | `actin-bundle` |
| 20 | Arp2/3 complex | Cytoskeleton & motors | `arp2-3` |
| 21 | Clathrin-coated pit | Membrane traffic | `coated-pit` |
| 22 | Clathrin-coated vesicle | Membrane traffic | `coated-vesicle` |
| 23 | Clathrin triskelion | Trafficking proteins | `clathrin` |
| 24 | Dynamin | Trafficking proteins | `dynamin` |
| 25 | SNARE complex | Trafficking proteins | `snare` |
| 26 | Polyubiquitin chain | Autophagy & turnover | `polyubiquitin` |
| 27 | Protein aggregate | Autophagy & turnover | `protein-aggregate` |
| 28 | Mitophagosome | Autophagy & turnover | `mitophagosome` |
| 29 | Transferrin receptor | Trafficking proteins | `transferrin-receptor` |
| 30 | Transferrin | Trafficking proteins | `transferrin` |
| 31 | Myosin V | Cytoskeleton & motors | `myosin-v` |
| 32 | Kinesin | Cytoskeleton & motors | `kinesin` |
| 33 | Dynein | Cytoskeleton & motors | `dynein` |
| 34 | Tubulin dimer | Cytoskeleton & motors | `tubulin` |
| 35 | Cofilin | Cytoskeleton & motors | `cofilin` |
| 36 | Protease | Mechanism symbols | `protease` |
| 37 | Cleaved peptide | Mechanism symbols | `cleaved-peptide` |
| 38 | Phosphatase | Mechanism symbols | `phosphatase` |
| 39 | Fluorescent protein | Mechanism symbols | `gfp` |
| 40 | LAMP1 | Autophagy & turnover | `lamp1` |
| 41 | Amphisome | Autophagy & turnover | `amphisome` |
| 42 | Retromer | Trafficking proteins | `retromer` |
| 43 | Caveola | Membrane traffic | `caveola` |
| 44 | Fusion pore | Membrane traffic | `fusion-pore` |
| 45 | Membrane scission | Membrane traffic | `membrane-scission` |
| 46 | Lipid droplet | Cells & organelles | `lipid-droplet` |
| 47 | Peroxisome | Cells & organelles | `peroxisome` |
| 48 | Intermediate filament | Cytoskeleton & motors | `intermediate-filament` |
| 49 | E3 ligase | Mechanism symbols | `e3-ligase` |
| 50 | Disulfide bridge | Mechanism symbols | `disulfide` |
