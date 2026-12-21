import { pngDensity } from './publication.js';
import { tiffRGB } from './tiff.js';

export async function rasterBlob(source, spec, format) {
  const svg = spec ? source.replace(/width="[^"]+mm" height="[^"]+mm"/, `width="${spec.px}" height="${spec.py}"`) : source;
  const img = new Image(),
    url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas'),
      r = Math.min(
        3,
        8192 / Math.max(img.width, img.height),
        Math.sqrt(24000000 / (img.width * img.height)),
      );
    c.width = spec?.px ?? Math.max(1, Math.round(img.width * r));
    c.height = spec?.py ?? Math.max(1, Math.round(img.height * r));
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, c.width, c.height);
    if (format === 'tiff') return tiffRGB(ctx.getImageData(0, 0, c.width, c.height), spec.dpi);
    const png = await new Promise((resolve) => c.toBlob(resolve, 'image/png'));
    if (!png) throw Error('Unable to render PNG.');
    return spec ? pngDensity(new Uint8Array(await png.arrayBuffer()), spec.dpi) : png;
  } finally {
    URL.revokeObjectURL(url);
  }
}
