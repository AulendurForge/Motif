// Source pixels remain independent of the page size and output resolution.
export function cropArea(pixels, crop) {
  return crop || { x: 0, y: 0, w: pixels.w, h: pixels.h };
}

export function proportional(size, axis, value) {
  const factor = Math.min(5000 / size.w, 5000 / size.h, value / size[axis]);
  return { w: Math.max(1, Math.round(size.w * factor)), h: Math.max(1, Math.round(size.h * factor)) };
}

export function scaledLength(n, pixels) {
  const visible = cropArea(pixels, n.crop);
  return n.bar.length / n.bar.pixelSize * n.w / visible.w;
}

export function validateRaster(n, e) {
  if (n.crop || n.bar) {
    if (e.shape !== 'image' || !e.pixels || !n.w || !n.h)
      throw Error('Cropping and calibration require an image with known source dimensions.');
    const visible = cropArea(e.pixels, n.crop);
    if (visible.x + visible.w > e.pixels.w || visible.y + visible.h > e.pixels.h)
      throw Error('Keep the crop within the source image.');
    if (n.bar) {
      if (n.keepRatio === false) throw Error('Remove the scale bar before unlocking the image proportions.');
      if (scaledLength(n, e.pixels) > n.w * 0.9) throw Error('Choose a shorter scale bar to fit the visible image.');
      if (scaledLength(n, e.pixels) < 0.01) throw Error('The scale bar is too short to display.');
    }
  }
  if (e.shape === 'image' && (e.pixels || e.plotSize) && n.keepRatio !== false && n.w && n.h) {
    const { w, h } = cropArea(e.pixels || e.plotSize, n.crop);
    // Both dimensions are rounded to integer drawing units.
    const tolerance = Math.max(h, w) * (Math.min(n.w, n.h) === 1 ? 1 : 0.5) + Math.min(h, w) * 0.5;
    if (Math.abs(n.w * h - n.h * w) > tolerance)
      throw Error('Keep the image proportions or deliberately unlock them.');
  }
}

// Cropping changes the viewport, without resampling or discarding source pixels.
export function rasterSVG(src, uid, n, pixels, w, h) {
  let x = -w / 2, y = -h / 2, width = w, height = h;
  if (n.crop) {
    x -= n.crop.x * w / n.crop.w;
    y -= n.crop.y * h / n.crop.h;
    width *= pixels.w / n.crop.w;
    height *= pixels.h / n.crop.h;
  }
  const body = `<image x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none" href="${src}"/>`;
  if (!n.crop) return body;
  return `<clipPath id="${uid}crop"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${uid}crop)">${body}</g>`;
}

export function scaleBarSVG(n, pixels) {
  if (!n.bar || !pixels) return '';
  const { length, unit, color, corner } = n.bar;
  const label = String(length) + ' ' + unit;
  const size = Math.min(n.fontSize, n.h * 0.16, n.w * 0.8 / label.length);
  const w = scaledLength(n, pixels), h = Math.min(size * 0.24, w / 3);
  const block = Math.max(w, label.length * size * 0.72);
  const x = (corner.endsWith('right') ? 1 : -1) * (n.w * 0.45 - block / 2);
  const y = corner.startsWith('bottom') ? n.h * 0.43 - h : -n.h * 0.43 + size * 1.4;
  const background = color === 'white' ? '#000000' : '#ffffff';
  return `<g data-scale-bar="" fill="${color}" transform="translate(${x} ${y})">
    <rect x="${-block / 2 - n.w * 0.02}" y="${-size * 1.36}" width="${block + n.w * 0.04}" height="${size * 1.8}" fill="${background}" opacity=".85"/>
    <rect x="${-w / 2}" y="0" width="${w}" height="${h}"/>
    <text x="0" y="${-size * 0.28}" font-family="Arial" text-anchor="middle" font-size="${size}" font-weight="600">${label}</text>
  </g>`;
}
