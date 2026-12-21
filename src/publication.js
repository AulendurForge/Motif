import { crc32 } from './archive.js';
import { pointsPerUnit } from './print-targets.js';

export const maxPrintWidth = 1500;
export const resolutions = [144, 150, 300, 600, 1200];

// Use the SVG's viewBox to convert drawing units to a physical width.
// Keep the viewBox intact so all paths and text remain editable.
export function publicationSize(svg, width, dpi = 300) {
  const match = svg.match(/^<svg [^>]*viewBox="0 0 (\d+) (\d+)"/);
  if (
    !match ||
    !Number.isFinite(width) ||
    width < 10 ||
    width > maxPrintWidth ||
    !resolutions.includes(dpi)
  )
    throw Error('Choose a width from 10 to ' + maxPrintWidth + ' mm and a listed resolution.');
  const [, w, h] = match;
  const height = Number(((width * h) / w).toFixed(3));
  const px = Math.round((width * dpi) / 25.4),
    py = Math.round((((width * h) / w) * dpi) / 25.4);
  const fonts = [...svg.matchAll(/<text [^>]*?font-size="([0-9.]+)"[^>]*?data-caption=/g)].map((m) =>
    Number(m[1]),
  );
  const points = fonts.length ? Math.min(...fonts) * pointsPerUnit(width, w) : null;
  const physical = svg.replace(
    'width="' + w + '" height="' + h + '"',
    'width="' + width + 'mm" height="' + height + 'mm"',
  );
  return {
    svg: physical,
    width,
    height,
    dpi,
    px,
    py,
    points,
    rasterOK: px >= 1 && py >= 1 && Math.max(px, py) <= 8192 && px * py <= 24000000,
  };
}

// Canvas encoders choose a default density. Replace any existing PNG pHYs chunk
// with the requested pixels per metre so print software can recover the intended size.
export function pngDensity(bytes, dpi) {
  const src = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  if (src.byteLength < 45 || src.getUint32(0) !== 0x89504e47 || src.getUint32(12) !== 0x49484452)
    throw Error('Invalid PNG output.');
  const chunk = new Uint8Array(21),
    view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  view.setUint32(4, 0x70485973);
  const pixels = Math.round(dpi / 0.0254);
  view.setUint32(8, pixels);
  view.setUint32(12, pixels);
  chunk[16] = 1;
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  const parts = [bytes.subarray(0, 33), chunk];
  for (let i = 33; i < bytes.length;) {
    const end = i + src.getUint32(i) + 12;
    if (end > bytes.length) throw Error('Incomplete PNG output.');
    if (src.getUint32(i + 4) !== 0x70485973) parts.push(bytes.subarray(i, end));
    i = end;
  }
  return new Blob(parts, { type: 'image/png' });
}
