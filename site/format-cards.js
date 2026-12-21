import { esc, render } from '../src/render.js';
import { artworkSVG } from '../src/sharing.js';
import { cellExample } from '../src/format-example.js';
import { printTargets } from '../src/print-targets.js';
import { publicationSize } from '../src/publication.js';
import { tiffSize } from '../src/tiff.js';

const link = (url, name) => `<a href="${url}" rel="noreferrer" target="_blank">${esc(name)}&nbsp;↗</a>`;
const number = (value) => value.toLocaleString('en-US');

// Each line describes the sample output actually offered below the diagram.
// Publication advice that still requires a human review stays separate.
function facts(key, target, spec, before) {
  const { px, py, dpi, width, height } = spec;
  const size = `${width} × ${height.toFixed(1)} mm`;
  switch (key) {
    case 'ijms':
      return {
        measure: size, heading: link(target.url, target.name),
        text: 'Motif suggests at least 8 pt',
        rows: [
          ['Resolution', `${dpi} dpi · IJMS asks for 300 dpi or 1,000 px`],
          ['Color', 'TIFF in the recommended 8-bit RGB'],
        ],
      };
    case 'cancer':
      return {
        measure: size, heading: link(target.url, 'Cancer Letters · raster line art'),
        text: link(target.sizing, 'Elsevier suggests 7 pt'),
        rows: [
          ['Line art', `PNG at ${number(dpi)} dpi · minimum ${number(target.minDpi)} dpi`],
          ['Column', `${number(px)} px wide · minimum 3,543 px`],
        ],
      };
    case 'nature':
      return {
        measure: size, heading: link(target.url, 'Nature · single column'),
        text: '5–7 pt excluding panel letters',
        rows: [
          ['Page', `${width} mm wide · ${height.toFixed(1)} mm tall (170 mm max)`],
          ['Lettering', before ? 'Uppercase panel letters · use lowercase' : 'Lowercase 8 pt panel letters · editable SVG'],
        ],
      };
    case 'plos':
      return {
        measure: size, heading: link(target.url, 'PLOS Biology') + ' &amp; ' + link(target.one, 'PLOS ONE'),
        text: 'Arial · 8–12 pt',
        rows: [
          ['Resolution', `TIFF at ${dpi} dpi · allowed range 300–600 dpi`],
          ['File', `${(tiffSize(px, py) / 1e6).toFixed(1)} MB · below 10 MB limit`],
        ],
      };
    case 'slide':
      return {
        measure: `${px} × ${py} px`, heading: link(target.url, 'Talk slide · Cell Bio guidelines'),
        text: 'Motif suggests at least 18 pt',
        rows: [['Screen', '16∶9 widescreen · full HD PNG'], ['Plot', 'Circles and squares distinguish both series']],
      };
    case 'poster':
      return {
        measure: '48 × 36 in', heading: link(target.url, 'UNMC print poster sizes'),
        text: 'Motif suggests at least 32 pt',
        rows: [
          ['Page', '4∶3 landscape · one UNMC template size'],
          ['Print', 'Select 48 × 36 in paper and print at 100%', 'manual'],
        ],
      };
    case 'aacr':
      return {
        measure: '36 × 27 in', heading: link(target.url, 'AACR e-poster guide'),
        text: 'Motif suggests at least 32 pt',
        rows: [
          ['Width', '36 in · AACR suggests 24–36 in for PDF'],
          ['Save PDF', 'Check margins and a 50 MB limit after saving', 'manual'],
        ],
      };
  }
}

export function sampleSVG(key) {
  // Keep clip paths local to this diagram when several layouts share the DOM.
  return artworkSVG(render(cellExample(key))).replace(/clip(\d+)/g, 'sample-' + key + '-clip$1');
}

export function formatCards() {
  const tabs = [], figures = [], details = [];
  let initialMeasure;
  const slide = sampleSVG('slide');
  for (const [key, target] of printTargets) {
    const layout = target.layout ?? key;
    const svg = key === 'slide' ? slide : sampleSVG(layout);
    const active = key === 'ijms';
    if (key === layout) {
      tabs.push(`<button type="button" data-format="${key}" aria-pressed="${active}">${target.tab}</button>`);
      figures.push(`<div data-layout="${key}"${active ? '' : ' hidden'}>${svg}</div>`);
    }
    for (const before of target.ratio ? [false] : [false, true]) {
      const spec = publicationSize(before ? slide : svg, target.mm, target.dpi);
      const { measure, heading, text, rows } = facts(key, target, spec, before);
      if (active && !before) initialMeasure = measure;
      const state = key + (before ? '-before' : '');
      const { mm, size, max, format, dpi, skipPanelLetters } = target;
      const data = { layout, mm, size, max, format, dpi, skipPanelLetters, measure };
      details.push(`<section data-state="${state}" data-spec="${esc(JSON.stringify(data))}"${active && !before ? '' : ' hidden'}>
        <h3>${heading}</h3>
        <ul>
          <li data-labels><b>Labels</b><span><span class="points"></span>${text}</span></li>
          ${rows.map(([title, detail, style]) => {
            const status = style || (before && key === 'nature' && title === 'Lettering' ? 'needs-work' : '');
            return `<li class="${status}"><b>${title}</b><span>${detail}</span></li>`;
          }).join('')}
        </ul>
      </section>`);
    }
  }
  return { tabs: tabs.join(''), formats: figures.join(''), details: details.join(''), initialMeasure };
}
