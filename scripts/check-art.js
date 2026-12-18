import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';
import data from '../src/bioicons.json' with { type: 'json' };
const body = data.assets
  .map((a, i) => {
    const [x, y, w, h] = a.box,
      s = 88 / Math.max(w, h);
    return `<g transform="translate(${(i % 12) * 102} ${Math.floor(i / 12) * 110})"><rect width="101" height="109" fill="#f8f8f8"/><text x="5" y="103" font-family="Arial" font-size="11">${i} ${a.name.slice(0, 12)}</text><g transform="translate(${51 - (w * s) / 2} ${46 - (h * s) / 2}) scale(${s}) translate(${-x} ${-y})">${a.body.replaceAll('ICONID', 'test' + i + 'i')}</g></g>`;
  })
  .join('');
const svg = `<svg width="1224" height="${Math.ceil(data.assets.length / 12) * 110}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
writeFileSync('catalog-preview.png', new Resvg(svg).render().asPng());
