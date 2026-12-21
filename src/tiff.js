// Baseline TIFF 6.0, sections 2 and 6. Uncompressed 8-bit RGB with chunky
// samples, top-left orientation, and rational X/Y resolution in inches.
// https://www.itu.int/itudoc/itu-t/com16/tiff-fx/docs/tiff6.pdf
function layout(width, height) {
  const row = width * 3, rows = Math.max(1, Math.floor(8192 / row));
  const strips = Math.ceil(height / rows);
  const entries = 13, bits = 8 + 2 + 12 * entries + 4;
  const resolution = bits + 6, offsets = resolution + 8, counts = offsets + 4 * strips;
  const start = counts + 4 * strips;
  return { row, rows, strips, entries, bits, resolution, offsets, counts, start, length: start + row * height };
}

export function tiffSize(width, height) {
  return layout(width, height).length;
}

export function tiffRGB({ width, height, data }, dpi) {
  if (![width, height, dpi].every((n) => Number.isInteger(n) && n > 0) ||
      Math.max(width, height) > 8192 || width * height > 24000000 ||
      data.length !== width * height * 4 || dpi > 65535)
    throw Error('Invalid TIFF dimensions or resolution.');
  const { row, rows, strips, entries, bits, resolution, offsets, counts, start, length } = layout(width, height);
  const bytes = new Uint8Array(length), view = new DataView(bytes.buffer);
  const short = (offset, value) => view.setUint16(offset, value, true);
  const long = (offset, value) => view.setUint32(offset, value, true);
  short(0, 0x4949);
  short(2, 42);
  long(4, 8);
  short(8, entries);
  let cursor = 10;
  const field = (tag, type, count, value) => {
    short(cursor, tag);
    short(cursor + 2, type);
    long(cursor + 4, count);
    long(cursor + 8, value);
    cursor += 12;
  };
  field(256, 4, 1, width);
  field(257, 4, 1, height);
  field(258, 3, 3, bits);
  field(259, 3, 1, 1);
  field(262, 3, 1, 2);
  field(273, 4, strips, strips > 1 ? offsets : start);
  field(277, 3, 1, 3);
  field(278, 4, 1, rows);
  field(279, 4, strips, strips > 1 ? counts : row * height);
  field(282, 5, 1, resolution);
  field(283, 5, 1, resolution);
  field(284, 3, 1, 1);
  field(296, 3, 1, 2);
  for (let i = 0; i < 3; i++) short(bits + 2 * i, 8);
  long(resolution, dpi);
  long(resolution + 4, 1);
  for (let i = 0; i < strips; i++) {
    long(offsets + 4 * i, start + row * rows * i);
    long(counts + 4 * i, Math.min(rows, height - rows * i) * row);
  }
  // TIFF is flattened onto white paper, including any transparent gutters.
  for (let i = 0, j = start; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    for (let c = 0; c < 3; c++) bytes[j++] = Math.round(255 + (data[i + c] - 255) * a);
  }
  return new Blob([bytes], { type: 'image/tiff' });
}
