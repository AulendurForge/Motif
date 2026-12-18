// Draw the README header with the app mark and an editable pair of helices.
import { readFileSync, writeFileSync } from 'node:fs';
const mark = readFileSync('docs/brand/mark.svg', 'utf8').split('\n').slice(2, -2).join('\n');
const r = (n) => Number(n.toFixed(1));
const range = (n) => Array.from({ length: n }, (_, i) => i);
function point(i, strand) {
  const phase = (i * Math.PI) / 14.0;
  return [
    r(782 + 10.95 * i),
    r(187 - i * 1.34 + strand * (78 + 14 * Math.sin(i / 12)) * Math.sin(phase)),
  ];
}
const shade = (strand, n) =>
  (strand < 0 ? 'teal' : 'lilac') + ((n + Number(strand === 1)) % 2 ? 'Light' : 'Dark');
const struts = range(59).map((step) => {
  const i = step - 7;
  const [x, y] = point(i, 1),
    [, b] = point(i, -1);
  const a = i % 4 < 2 ? '#ab9af1' : '#75dfd3';
  return Math.abs(i) % 2 === 1
    ? `<path d="M${x} ${y} V${b}" stroke="${a}" stroke-width="6.5" opacity=".43"/>`
    : '';
});
const runs = [];
for (const level of [0, 1])
  for (let i = 0; i < 5; i++) {
    const start = i * 14 - 7;
    const strand = (i + level) % 2 === 0 ? 1 : -1;
    const d = range(15)
      .map((n) => point(start + n, strand).join(' '))
      .join(' ');
    runs.push(`<path d="M${d}" stroke="url(#${shade(strand, i)})" stroke-width="15"/>`);
  }
const dots = [0, 7, 14, 21, 28, 35, 42, 49].map((i, n) => {
  const [x, y] = point(i, n % 2 ? 1 : -1);
  return `<circle cx="${x}" cy="${y}" r="${n % 3 === 0 ? 11 : 8}" fill="${n % 3 === 0 ? '#FFCE76' : '#fcfeff'}" stroke="#15294d" stroke-width="4"/>`;
});
const gradients = Object.entries({
  tealLight: ['#33c7c3', '#79f5d2'],
  tealDark: ['#25949e', '#3ecab7'],
  lilacLight: ['#a78cff', '#d5bcff'],
  lilacDark: ['#7474bd', '#9082df'],
}).map(
  ([id, [a, b]]) =>
    `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`,
);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="312" viewBox="0 0 1280 312" role="img" aria-label="Motif by Aulendur. An open-source figure editor for biology">
<defs>
 <linearGradient id="sky"><stop stop-color="#102142"/><stop offset="1" stop-color="#1a305a"/></linearGradient>
 <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.45" fill="#a4c9ff" opacity=".22"/></pattern>
 <clipPath id="outer"><rect width="1280" height="312" rx="28"/></clipPath>
 ${gradients.join('\n ')}
</defs>
<g clip-path="url(#outer)">
 <path fill="url(#sky)" d="M0 0h1280v312H0z"/>
 <path fill="url(#grid)" d="M670 0h610v312H670z"/>
 <g transform="translate(47 59) scale(1.66)">${mark}</g>
 <g font-family="Arial,Helvetica,sans-serif">
   <text x="195" y="157" font-size="110" font-weight="700" letter-spacing="-5" fill="white">Motif</text>
   <text x="478" y="156" font-size="29" fill="#aaccf2">by Aulendur</text>
   <text x="69" y="233" font-size="31" fill="#dae9ff">An open-source figure editor for biology</text>
 </g>
 <g stroke-linejoin="round" stroke-linecap="round" fill="none">
  ${struts.filter(Boolean).join('\n  ')}
  ${runs.join('\n  ')}
  ${dots.join('\n  ')}
 </g>
</g>
</svg>`;
writeFileSync('docs/brand/banner.svg', svg + '\n');
