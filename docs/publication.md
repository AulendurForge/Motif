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

| Preset | Example output | What to check |
| --- | --- | --- |
| [IJMS](https://www.mdpi.com/journal/ijms/instructions) | 127 mm, RGB TIFF at 600 dpi | IJMS specifies at least 1,000 pixels in width/height or 300 dpi and recommends 8-bit RGB. Motif chose the width and 8 pt minimum. |
| [Cancer Letters](https://www.sciencedirect.com/journal/cancer-letters/publish/guide-for-authors) | 90 mm, PNG at 1,200 dpi | For raster line art, use at least 1,000 dpi and 3,543 px for one column. The 7 pt label target follows [Elsevier sizing advice](https://www.elsevier.com/about/policies-and-standards/author/artwork-and-media-instructions/artwork-sizing). Photographs and mixed artwork have different guidance. |
| [Nature single column](https://research-figure-guide.nature.com/figures/building-and-exporting-figure-panels/) | 89 mm, editable SVG | 5–7 pt lettering, excluding panel letters. Maximum height 170 mm. |
| [PLOS Biology](https://journals.plos.org/plosbiology/s/figures) and [PLOS ONE](https://journals.plos.org/plosone/s/figures) | 132 mm, RGB TIFF at 300 dpi | 8–12 pt lettering. Maximum height 222.3 mm. Motif warns at 10 MB. You can also choose 600 dpi. |
| [Talk slide](https://www.ascb.org/cellbio2026/resource-center-2026/) | 338.7 mm, PNG at 144 dpi | A 16∶9 canvas gives 1920 × 1080 px. Motif suggests at least 18 pt. Insert the image into your slide deck and check the meeting instructions. |
| [Print poster](https://brandwise.unmc.edu/templates/) | 48 × 36 in, Print / PDF | One of UNMC’s landscape sizes. Confirm the available board space, select the correct sheet and print at 100%. |
| [AACR e-poster](https://www.aacr.org/wp-content/uploads/2026/01/AACR_Instructions_CreatingEPosters.pdf) | 36 × 27 in, Print / PDF | AACR suggests a 24–36 in wide PDF. Check for excess margins and confirm the saved PDF is at most 50 MB. |

We reviewed these instructions on 21 December 2026. PLOS permits several widths. The 132 mm preset fits the text column. Both poster examples use a 4∶3 canvas and a 32 pt minimum chosen by Motif. The editor checks the aspect ratio and keeps your original canvas proportions. Change the arrangement or choose a custom width for other shapes. The width range is 10–1,500 mm. Changing a setting outside a preset switches to **Custom**. Your other thresholds still apply, including minimum stroke weight, source resolution and contrast.

Try the [ERK example](https://motif.jordeng55.workers.dev/?format=nature) on the home page. An 18 pt slide label shrinks to about 4.7 pt when the diagram is scaled to 89 mm. Under **Nature**, **Show original** highlights 16 labels below 5 pt. Use **Show adjusted** to compare the prepared layout, then **Edit this figure** to work with either version. To adjust your own drawing, choose **Enlarge small text**, inspect the proposed changes, apply them and check spacing again. The chart uses simulated data throughout.

In the [offline kit](https://github.com/AulendurForge/Motif/releases/latest/download/Motif.zip), open `practice/ERK/slide.motif.json` and choose the Nature preset to try the same 89 mm check. Compare the result with `practice/ERK/nature.motif.json`. The six practice files contain editable layouts. Choose the corresponding preset in **Publication export** each time you open a file.

Check the current instructions for your article type. The presets cover selected sizes. Review fonts, embedding, panel lettering, compression, color, image integrity and other requirements separately. A clean check cannot guarantee acceptance.

| Format | Check before submitting |
| --- | --- |
| SVG | Inspect the text in the receiving editor. Font substitutions may change spacing. A raster image placed inside an SVG remains raster. |
| PNG | Set 144, 150, 300, 600 or 1,200 dpi and check the resulting pixel dimensions. The encoder writes the print density into the file. Lower the size if the editor reports a canvas limit. |
| TIFF | Use the same output resolutions as PNG. Verify that the journal accepts uncompressed RGB on white. Check pixel dimensions and print density. |
| Print / PDF | Choose Save as PDF in the browser. Check scaling, paper size, headers and footers, and margins. Inspect the saved page size because browser settings may override the requested size. |

For example, an 85 mm wide figure at 600 dpi is about 2,008 pixels wide. Increasing the output resolution cannot recover missing detail in a source image.

The preview measures rendered SVG text including marks, legends, headings and imported vector labels. Inspect rasterized lettering manually. PNG and TIFF output is limited to 8,192 pixels on the longest edge and 24 million pixels in total.

[Export dialog](media/publication.png) · [Example PDF](../examples/mapk.pdf) · [Artwork and permissions](../artwork/README.md)
