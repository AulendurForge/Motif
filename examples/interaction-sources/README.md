# RAF to ERK

> [!NOTE]
> This example demonstrates Motif’s source and export features. Independent scientific review is pending. It is separate from the offline release kit.

This teaching figure shows the two activation steps of a simplified human kinase cascade. Labels group related kinases. P marks a phosphorylated state. The numbered arrows correspond to the interactions in the [source table](references.csv).

[Open the 89 mm proof](proof-89mm.svg) · [Edit the figure](figure.motif.json) · [Reuse the assembly](assembly.motif.json)

![An 89 mm schematic with RAF, MEK and ERK and two numbered links](proof-89mm.svg)

## Try a handoff

1. Open the figure in Motif 0.5.0 or newer. Select an arrow and choose **Sources**. Review the author’s description against the paper.
2. Add a working note. In **Export → References & package**, select just one source and set the width to 89 mm.
3. Open the ZIP. Check that the working note is absent and only the selected citation appears in the CSV and editable project.
4. Insert the assembly into another panel using **Insert → Saved assembly from file**. Its internal connections and sources should travel with it.

## Sources and scope

1. The first arrow summarizes the Raf-1 to MEK result reported in [the 1993 study indexed as PMID 8413257](https://pubmed.ncbi.nlm.nih.gov/8413257/) ([DOI](https://doi.org/10.1128/mcb.13.11.6615-6620.1993)). It is an in vitro result.
2. The second arrow summarizes MEK to ERK in [Reactome’s human RAF/MAP kinase cascade, R-HSA-5673001](https://reactome.org/content/detail/R-HSA-5673001). The figure omits other inputs, family-specific distinctions, subcellular locations and feedback.

The schematic uses the original Motif kinase cascade assembly and native labels, with numbered arrows and a caption added for this example. Original artwork is dedicated under [CC0 1.0](../../LICENSES/CC0-1.0.txt). The references identify the scientific basis of the diagram. No artwork from the cited sources was imported.

## Review status

The automated checks cover the source records, dimensions and file contents. Before adding the example to a teaching collection, ask a subject reviewer to check the scope and both arrows and record their assessment in the contribution discussion.
