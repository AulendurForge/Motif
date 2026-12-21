import { journals, labelIssue, pointsPerUnit } from '../src/print-targets.js';
import { publicationSize } from '../src/publication.js';
import { rasterBlob } from '../src/raster-export.js';

const el = (id) => document.getElementById(id);
const card = el('formats');
const picker = card.querySelector('.format-picker');
const buttons = picker.querySelectorAll('button');
const before = el('before'), download = el('export-format');
const layouts = new Map([...card.querySelectorAll('[data-layout]')].map((div) => {
  const svg = div.querySelector('svg');
  return [div.dataset.layout, { div, svg, source: new XMLSerializer().serializeToString(svg) }];
}));

// This sample has only plain, unscaled text nodes. The editor also measures
// nested transforms, rich text, strokes, images, overlaps and clipping.
function labels(layout, journal) {
  const unit = pointsPerUnit(journal.mm, layout.svg.viewBox.baseVal.width);
  const items = [...layout.svg.querySelectorAll('text')].map((text) => ({
    text, points: unit * Number(text.getAttribute('font-size')),
  }));
  return {
    smallest: Math.min(...items.map((t) => t.points)).toFixed(1),
    issues: items.filter(({ points }) => labelIssue(points, journal.size, journal.max)),
    count: items.length,
  };
}

function highlight(text) {
  const { x, y, width, height } = text.getBBox();
  const box = document.createElementNS(text.namespaceURI, 'rect');
  for (const [key, value] of Object.entries({ x: x - 6, y: y - 4, width: width + 12, height: height + 8,
    rx: 5, fill: '#fff1c9', stroke: '#b65405', 'stroke-width': 2, 'data-warning': '' }))
    box.setAttribute(key, value);
  text.before(box);
}

let key, original, output;
function show(target, unadjusted = false) {
  key = target;
  original = unadjusted;
  const journal = journals.get(key);
  const visible = layouts.get(original ? 'slide' : key);
  for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.format === key);
  for (const layout of layouts.values()) layout.div.hidden = layout !== visible;
  for (const box of card.querySelectorAll('[data-warning]')) box.remove();
  const format = journal?.format || 'png';
  const spec = journal ? publicationSize(visible.source, journal.mm, journal.dpi)
    : { svg: visible.source, px: 1920, py: 1080, dpi: 144 };
  output = { spec, format, name: 'Motif-cell-' + key + (original ? '-before' : '') + '.' + format };
  download.querySelector('span').textContent = 'Download ' + format.toUpperCase();
  download.setAttribute('aria-label', 'Download ' + format.toUpperCase() + ' of the ' +
    (original ? 'original slide resized for ' : 'example for ') + (journal?.name || 'a talk'));
  el('format-error').hidden = true;
  el('edit-format').hash = '#cell/' + key + (original ? '/before' : '');
  card.classList.toggle('warning', original);
  el('warning-list').textContent = '';
  if (journal) {
    const { size, max } = journal;
    const baseline = labels(layouts.get('slide'), journal);
    const check = original ? baseline : labels(visible, journal);
    for (const { text } of check.issues) highlight(text);
    if (check.issues.length) el('warning-list').textContent = 'Highlighted labels include ' +
      new Intl.ListFormat('en').format(check.issues.map(({ text }) => text.textContent)) + '.';
    el('width-label').textContent = 'Example · ' + journal.mm + ' mm · ' + (key === 'nature' ? 'Single column' : '300 dpi');
    el('check-result').textContent = check.issues.length
      ? check.issues.length + ' labels below ' + size + ' pt'
      : 'All ' + check.count + ' labels within ' + size + '–' + max + ' pt';
    el('check-detail').textContent = 'Smallest label ' + baseline.smallest +
      (original ? ' pt at ' + journal.mm + ' mm' : ' → ' + check.smallest + ' pt');
    before.textContent = original ? 'Show adjusted' : 'Show original';
  } else {
    el('width-label').textContent = 'Example · 16∶9 · 1920 × 1080 px';
    el('check-result').textContent = '18–24 pt labels on a widescreen slide';
    el('check-detail').textContent = 'Try a journal to see what changes in print.';
    before.textContent = 'Try Nature →';
  }
}

for (const button of buttons) button.onclick = () => show(button.dataset.format);
before.onclick = () => key === 'slide' ? show('nature') : show(key, !original);
download.onclick = async () => {
  const { spec, format, name } = output;
  download.disabled = true;
  try {
    // Always use the clean source, without any on-screen warning outlines.
    const blob = format === 'svg' ? new Blob([spec.svg], { type: 'image/svg+xml' })
      : await rasterBlob(spec.svg, spec, format);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  } catch {
    el('format-error').textContent = 'Couldn’t download the example. Open it in the editor and use Export.';
    el('format-error').hidden = false;
  } finally {
    download.disabled = false;
  }
};

show('nature');
picker.hidden = download.hidden = card.querySelector('.check-bar').hidden = false;
