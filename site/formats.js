import { labelIssue, pointsPerUnit } from '../src/print-targets.js';
import { publicationSize } from '../src/publication.js';
import { rasterBlob } from '../src/raster-export.js';

const el = (id) => document.getElementById(id);
const card = el('formats');
const picker = card.querySelector('.format-picker');
const buttons = picker.querySelectorAll('button');
const before = el('before'), download = el('export-format');
const print = el('print-poster');
const dialog = el('figure-view'), expand = el('expand-figure');
const details = card.querySelectorAll('[data-state]');
const layouts = new Map([...card.querySelectorAll('[data-layout]')].map((div) => {
  const svg = div.querySelector('svg');
  return [div.dataset.layout, { div, svg, source: new XMLSerializer().serializeToString(svg) }];
}));

// This sample uses plain, unscaled text. The editor additionally measures
// nested transforms, rich text, strokes, images, overlaps and clipping.
function labels(layout, target) {
  const unit = pointsPerUnit(target.mm, layout.svg.viewBox.baseVal.width);
  const items = [...layout.svg.querySelectorAll('text')]
    .filter((text) => !target.skipPanelLetters || !/^[ab]$/i.test(text.textContent))
    .map((text) => ({ text, points: unit * Number(text.getAttribute('font-size')) }));
  return {
    smallest: Math.min(...items.map((t) => t.points)).toFixed(1),
    issues: items.filter(({ points }) => labelIssue(points, target.size, target.max)),
  };
}

function highlight(text) {
  const { x, y, width, height } = text.getBBox();
  const box = document.createElementNS(text.namespaceURI, 'rect');
  for (const [key, value] of Object.entries({ x: x - 5, y: y - 3, width: width + 10, height: height + 6,
    rx: 5, fill: '#fff1c9', stroke: '#b65405', 'stroke-width': 2, 'data-warning': '' }))
    box.setAttribute(key, value);
  text.before(box);
}

let key, original, output, visible;
function show(selection, unadjusted = false) {
  key = selection;
  original = unadjusted;
  const state = key + (original ? '-before' : '');
  for (const info of details) info.hidden = info.dataset.state !== state;
  const info = card.querySelector('[data-state]:not([hidden])');
  const target = JSON.parse(info.dataset.spec);
  const { layout, mm, dpi, measure } = target;
  visible = layouts.get(original ? 'slide' : layout);
  for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.format === layout);
  for (const item of layouts.values()) item.div.hidden = item !== visible;
  for (const box of card.querySelectorAll('[data-warning]')) box.remove();
  const slide = key === 'slide', poster = layout === 'poster';
  const format = poster ? 'svg' : target.format;
  const spec = publicationSize(visible.source, mm, dpi);
  output = { spec, format, name: 'Motif-ERK-' + state + '.' + format };
  download.querySelector('span').textContent = poster ? 'SVG' : 'Download ' + format.toUpperCase();
  download.setAttribute('aria-label', 'Download ' + format.toUpperCase());
  print.hidden = !poster;
  el('format-error').hidden = true;
  el('edit-format').hash = '#cell/' + key + (original ? '/before' : '');
  el('width-label').textContent = measure;
  document.body.classList.toggle('poster', poster);
  document.body.classList.toggle('eposter', key === 'aacr');
  before.textContent = slide ? 'Try IJMS →' : poster ? key === 'aacr' ? 'Print size' : 'AACR e-poster' :
    original ? 'Show adjusted' : 'Show original';

  const check = labels(visible, target);
  const count = check.issues.length;
  for (const { text } of check.issues) highlight(text);
  info.querySelector('[data-labels]').classList.toggle('needs-work', count > 0);
  card.classList.toggle('warning', count > 0);
  const change = count ? count + ' too small · ' : slide || poster ? 'Smallest ' :
    labels(layouts.get('slide'), target).smallest + ' → ';
  info.querySelector('.points').textContent = change + check.smallest + ' pt · ';
  el('check-result').textContent = info.querySelector('h3').textContent + '. ' + measure + '. ' +
    info.querySelector('[data-labels] > span').textContent;
  el('warning-list').textContent = count ? 'Highlighted labels include ' +
    new Intl.ListFormat('en').format(check.issues.map(({ text }) => text.textContent)) + '.' : '';
}

for (const button of buttons) button.onclick = () => show(button.dataset.format);
before.onclick = () => {
  if (key === 'poster') show('aacr');
  else if (key === 'aacr') show('poster');
  else if (key === 'slide') show('ijms');
  else show(key, !original);
};
print.onclick = () => window.print();
expand.onclick = () => {
  // Move the live SVG so its clip paths and warning marks stay local.
  dialog.querySelector('.zoom').append(visible.svg);
  dialog.showModal();
};
el('close-figure').onclick = () => dialog.close();
dialog.onclose = () => visible.div.append(visible.svg);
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

const initial = new URL(location.href).searchParams.get('format');
show(layouts.has(initial) || initial === 'aacr' ? initial : 'ijms');
picker.hidden = download.hidden = before.hidden = expand.hidden = false;
