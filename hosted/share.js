import { Resvg } from '@resvg/resvg-js';
import { sampleSVG } from '../site/format-cards.js';

// Social previews are rendered from the same bundled Motif objects. No
// font, screenshot, participant data or third-party image is downloaded.
export function shareImage(mark) {
  const figure = sampleSVG('ijms');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Arial, sans-serif">
    <rect width="1200" height="630" fill="#142647"/>
    <g transform="translate(60 91) scale(.87)">${mark}</g>
    <text x="140" y="145" fill="white" font-weight="bold" font-size="48">Motif</text>
    <text x="68" y="294" fill="#ffffff" font-size="66" font-weight="bold" letter-spacing="-2">Free to draw.</text>
    <text x="68" y="374" fill="#8be6d1" font-size="62" font-style="italic" font-family="Georgia, serif">Free to publish.</text>
    <text x="71" y="480" fill="#d5e3ff" font-size="28">An open-source figure editor</text>
    <text x="71" y="518" fill="#d5e3ff" font-size="28">for biologists</text>
    <rect x="540" y="113" width="602" height="404" rx="24" fill="#fff"/>
    <g transform="translate(551 133.46) scale(.58)">${figure}</g>
  </svg>`;
  return new Resvg(svg).render().asPng();
}

export function previewMeta(origin) {
  return `  <link rel="canonical" href="${origin}/">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${origin}/">
  <meta property="og:title" content="Motif · Free to draw. Free to publish.">
  <meta property="og:description" content="Draw biology figures, check them at journal size and export slides or posters. Open the editor for free.">
  <meta property="og:image" content="${origin}/motif-share.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Motif, an open-source biology figure editor, showing an ERK pathway and a simulated chart.">
  <meta name="twitter:card" content="summary_large_image">`;
}
