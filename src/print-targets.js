// A few checks from each main-figure guide, reviewed 2026-12-21.
// Changing the target never changes a drawing or certifies a submission.
export const journals = new Map([
  ['nature', {
    name: 'Nature', preset: 'Nature · single column', mm: 89, size: 5, max: 7,
    format: 'svg', dpi: 300, height: 170, skipPanelLetters: true,
    url: 'https://research-figure-guide.nature.com/figures/building-and-exporting-figure-panels/',
  }],
  ['plos', {
    name: 'PLOS Biology', preset: 'PLOS Biology · text column', mm: 132, size: 8, max: 12,
    format: 'tiff', dpi: 300, height: 222.3, fileLimit: 10000000,
    url: 'https://journals.plos.org/plosbiology/s/figures',
  }],
]);

export function journalSettings(key) {
  const { mm, size, format, dpi } = journals.get(key);
  return { journal: key, mm, size, format, dpi };
}

export function pointsPerUnit(mm, width) {
  return mm * 72 / (25.4 * width);
}

export function labelIssue(points, min, max = Infinity) {
  if (points < min - 1e-6) return 'size';
  if (points > max + 1e-6) return 'large';
}
