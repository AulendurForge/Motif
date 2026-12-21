# Preparing a figure for submission

Motif can set physical dimensions and export a figure. Confirm the journal’s figure rules and inspect the exported file at final size.

## Before export

- Check the source and target of each arrow, proposed interactions, and molecular states. A diagram can compress several steps. Motif does not validate mechanisms or calculate downstream effects.
- Review abbreviations, superscripts, colors, line weights, contrast, labels, and panel order. A **Layout** check flags some overlaps and boundary issues. It can miss cropped text and crossing arrows.
- Use **File → Artwork sources → Save credits**. Record the sources and permissions for imported images separately. A research citation, an image license, and a disclosure of AI use can address different requirements.
- Keep a `.motif.json` copy for revisions. It may include unpublished notes and complete imported images. Check the contents before sharing the editable project.
- Use [References & package](guide.md#record-and-share-research-sources) to select the evidence for a handoff. Reopen the ZIP and check the editable file, SVG, credits and any included reference table. For a trial run, use the [coauthor exercise](coauthor-review.md).
- Cropping a raster image preserves the original in SVG and project files. Check calibration before using a scale bar. After importing a vector plot, compare the axes, text, data marks and any clipping with the original.

## Set the output size

Choose **Export → Publication export** and select the entire figure or the active panel. Enter a custom width in millimeters or choose a preset. Changing a preset recalculates the warnings and leaves your drawing intact.

| Main figure preset | Width and output | Selected checks |
| --- | --- | --- |
| [Nature single column](https://research-figure-guide.nature.com/figures/building-and-exporting-figure-panels/) | 89 mm, editable SVG | 5–7 pt lettering, excluding panel letters. Maximum height 170 mm. |
| [PLOS Biology text column](https://journals.plos.org/plosbiology/s/figures) | 132 mm, RGB TIFF at 300 dpi | 8–12 pt lettering. Maximum height 222.3 mm. Motif warns at 10 MB. You can also choose 600 dpi. |

These examples use guidance reviewed on 21 December 2026. PLOS Biology permits a range of widths. The 132 mm preset follows its suggestion for aligning with the text column. Editing the width, file type, text minimum or resolution outside a preset switches to **Custom**. Your other thresholds still apply, including minimum stroke weight, source resolution and contrast.

Try the cell example on the home page. On a 13⅓-inch slide an 18 pt label shrinks to about 4.7 pt when you scale the whole diagram to 89 mm. **Show original** highlights three labels below 5 pt. The sample includes prepared layouts for comparison. To adjust your own drawing, choose **Enlarge small text**, inspect the proposed changes, apply them and check spacing again.

Check the current instructions for your article type. The presets cover selected sizes. Review fonts, embedding, panel lettering, compression, color, image integrity and other requirements separately. A clean check cannot guarantee acceptance.

| Format | Check before submitting |
| --- | --- |
| SVG | Inspect the text in the receiving editor. Font substitutions may change spacing. A raster image placed inside an SVG remains raster. |
| PNG | Set 150, 300, 600, or 1,200 dpi and check the resulting pixel dimensions. The encoder writes the print density into the file. Lower the size if the editor reports a canvas limit. |
| TIFF | Use the same output resolutions as PNG. Verify that the journal accepts uncompressed RGB on white. Check pixel dimensions and print density. |
| Print / PDF | Choose Save as PDF in the browser. Check scaling, paper size, headers and footers, and margins. Inspect the saved page size because browser settings may override the requested size. |

For example, an 85 mm wide figure at 600 dpi is about 2,008 pixels wide. Increasing the output resolution cannot recover missing detail in a source image.

The preview measures rendered SVG text including marks, legends, headings and imported vector labels. Inspect rasterized lettering manually. PNG and TIFF output is limited to 8,192 pixels on the longest edge and 24 million pixels in total.

[Export dialog](media/publication.png) · [Example PDF](../examples/mapk.pdf) · [Artwork and permissions](../artwork/README.md)
