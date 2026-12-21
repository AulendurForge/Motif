// Selected publication and presentation settings reviewed 2026-12-21.
// A suggested size is an editable design choice. Only named ranges are
// journal limits. None of these presets changes the source artwork.
export const printTargets = /* @__PURE__ */ new Map([
  ['ijms', {
    tab: 'IJMS', name: 'International Journal of Molecular Sciences',
    preset: 'IJMS · RGB figure', mm: 127, size: 8, format: 'tiff', dpi: 600,
    guide: 'IJMS asks for 1,000 px or 300 dpi. This example uses 127 mm and an 8 pt minimum chosen by Motif.',
    url: 'https://www.mdpi.com/journal/ijms/instructions',
  }],
  ['cancer', {
    tab: 'Cancer Letters', name: 'Cancer Letters', preset: 'Cancer Letters · line art',
    mm: 90, size: 7, format: 'png', dpi: 1200, minDpi: 1000,
    guide: 'For raster line art, use at least 1,000 dpi. The 90 mm column and 7 pt text target follow Elsevier’s general guidance.',
    url: 'https://www.sciencedirect.com/journal/cancer-letters/publish/guide-for-authors',
    sizing: 'https://www.elsevier.com/about/policies-and-standards/author/artwork-and-media-instructions/artwork-sizing',
  }],
  ['nature', {
    tab: 'Nature', name: 'Nature', preset: 'Nature · single column', mm: 89, size: 5, max: 7,
    format: 'svg', dpi: 300, height: 170, skipPanelLetters: true,
    guide: 'Checks 5–7 pt text except panel letters and a maximum height of 170 mm. Review the lettering and font embedding.',
    url: 'https://research-figure-guide.nature.com/figures/building-and-exporting-figure-panels/',
  }],
  ['plos', {
    tab: 'PLOS', name: 'PLOS Biology', preset: 'PLOS Biology / ONE · text column',
    mm: 132, size: 8, max: 12, format: 'tiff', dpi: 300, height: 222.3, fileLimit: 10000000,
    guide: 'Checks 8–12 pt text, height up to 222.3 mm and TIFF size below 10 MB. The 132 mm example fits the text column.',
    url: 'https://journals.plos.org/plosbiology/s/figures',
    one: 'https://journals.plos.org/plosone/s/figures',
  }],
  ['slide', {
    tab: 'Talk slide', name: 'Widescreen talk slide', preset: 'Talk slide · 16∶9',
    mm: 338.7, size: 18, format: 'png', dpi: 144, ratio: 16 / 9,
    guide: 'A 16∶9 figure exports at 1920 × 1080 px. Motif suggests 18 pt or larger. Confirm the meeting’s slide format.',
    url: 'https://www.ascb.org/cellbio2026/resource-center-2026/',
  }],
  ['poster', {
    tab: 'Poster', name: 'UNMC poster size', preset: 'Print poster · 48 × 36 in',
    mm: 1219.2, size: 32, format: 'pdf', dpi: 300, ratio: 4 / 3,
    guide: 'One landscape size in UNMC’s template library. Motif suggests at least 32 pt for this full sheet. Confirm the board size and print at 100%.',
    url: 'https://brandwise.unmc.edu/templates/',
  }],
  ['aacr', {
    layout: 'poster', name: 'AACR e-poster', preset: 'AACR e-poster · 36 × 27 in',
    mm: 914.4, size: 32, format: 'pdf', dpi: 300, ratio: 4 / 3,
    guide: 'AACR suggests a PDF 24–36 in wide. Check the saved file for extra margins and a 50 MB maximum. Motif chose 4∶3 and a 32 pt minimum.',
    url: 'https://www.aacr.org/wp-content/uploads/2026/01/AACR_Instructions_CreatingEPosters.pdf',
  }],
]);

export function targetSettings(key) {
  const { mm, size, format, dpi } = printTargets.get(key);
  return { journal: key, mm, size, format, dpi };
}

export function pointsPerUnit(mm, width) {
  return mm * 72 / (25.4 * width);
}

export function labelIssue(points, min, max = Infinity) {
  if (points < min - 1e-6) return 'size';
  if (points > max + 1e-6) return 'large';
}
