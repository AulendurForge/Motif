# Figure artwork and permissions

Motif separates the software license from the terms for drawings. You can keep a record of the artwork used in any project with **File → Artwork sources → Save credits**.

| Material | Terms | What to keep in mind |
| --- | --- | --- |
| Motif’s original scientific symbols, shapes, connectors, editable assemblies, and starter artwork | [CC0 1.0](../LICENSES/CC0-1.0.txt) | Use, adapt, and publish the artwork without a Motif attribution requirement. |
| Motif’s original example figures in [examples](../examples/README.md) | [CC0 1.0](../LICENSES/CC0-1.0.txt) | Check scientific claims and cite research sources independently. |
| The included Bioicons illustrations | Identified as CC0 by [Bioicons](https://github.com/duerrsimon/bioicons/tree/30f1dd71314bf99d22668318769e5f91834660ee/static/icons/cc-0) | See the [individual creators, source links, and hashes](bioicons.csv). Credit to the illustrators is appreciated. |
| Your text, data, plots, microscopy images, and other imports | Their existing terms | Verify permission and any required attribution before sharing. |
| Application code and documentation | [MIT](../LICENSE) | Preserve the license and copyright notice when redistributing the software or substantial portions of it. |

## Dedication for the original figure artwork

To the extent it holds the rights, Aulendur LLC dedicates the original figure artwork and example figures listed above to the public domain under the [Creative Commons CC0 1.0 Universal public domain dedication](https://creativecommons.org/publicdomain/zero/1.0/). The [full legal text](../LICENSES/CC0-1.0.txt) applies.

This covers Motif’s authored scientific drawings and example compositions, including the visual output of the built-in drawing functions. The JavaScript implementations remain MIT licensed. The dedication excludes third-party rights, fonts, project branding, and material supplied by users. Adding content to a project does not grant Motif ownership of that content or put your work under CC0. The dedication grants no trademark rights and implies no endorsement.

## Cell biology drawings

The [numbered key, identifiers and scientific references](cell-biology.md) cover 50 original drawings in [src/illustrations](../src/illustrations). These are part of the dedication above. The [artwork download](https://github.com/AulendurForge/Motif/releases/latest/download/Motif-Cell-Biology.zip) includes each drawing as a transparent SVG, a printable PDF, an editable Motif project, and the CC0 text.

## Where the imported vectors came from

The catalog includes 293 files from the [Bioicons source checkout](https://github.com/duerrsimon/bioicons/tree/30f1dd71314bf99d22668318769e5f91834660ee) at revision `30f1dd71314bf99d22668318769e5f91834660ee`. The generator requires both a `cc-0` entry in the upstream metadata and the corresponding file in the `static/icons/cc-0` directory. Other Bioicons files have different terms.

The generator normalizes SVG elements and styles, restricts external content, and rewrites internal IDs. The [source list](bioicons.csv) records the SHA-256 digest of each upstream file and the digest of the normalized SVG body. Source labels and creator names come from the upstream catalog. Resizing and color changes in the editor can change the final appearance. The source metadata documents why an illustration was included. Motif cannot independently verify ownership.

The [Bioicons authors](https://github.com/duerrsimon/bioicons#readme) encourage crediting individual artists. The credits export lists the source drawings actually placed in your project, identifies imported images by panel letter and object position in the project, and leaves out internal names, personal file paths, image pixels, and evidence notes.

## Reproduce the catalog

A normal build uses the checked-in catalog and needs no access to Bioicons. To regenerate it for an audit, use a separate checkout with the indicated files available.

```sh
git clone --filter=blob:none --sparse https://github.com/duerrsimon/bioicons.git ../bioicons
git -C ../bioicons sparse-checkout set static/icons/cc-0
git -C ../bioicons checkout 30f1dd71314bf99d22668318769e5f91834660ee
python3 scripts/catalog.py ../bioicons
git diff --exit-code -- src/bioicons.json artwork/bioicons.csv
```

If a source or credit appears wrong, [open an artwork issue](https://github.com/AulendurForge/Motif/issues/new?template=artwork.yml) with the asset name, a public source, and the concern. Please avoid posting private correspondence or artwork you do not have permission to share.
