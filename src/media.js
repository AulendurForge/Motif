// Keep binary data outside edit history. Only the browser hydrates this map.
export const media = new Map();
export const imageLimit = 24 * 1024 * 1024;
export function imageKeys(figure) {
  const placed = new Set(figure.panels.flatMap((p) => p.nodes.map((n) => n.entity)));
  return [
    ...new Set(
      figure.entities.filter((e) => placed.has(e.id) && e.shape === 'image').map((e) => e.media),
    ),
  ];
}
export function checkImage(key, src) {
  if (
    !/^[0-9a-f]{32}$/.test(key) ||
    typeof src !== 'string' ||
    src.length > imageLimit ||
    !/^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/)[A-Za-z0-9+/]*={0,2}$/.test(src)
  )
    throw Error('Invalid or oversized PNG/JPEG. Use files smaller than 18 MB.');
}
export function verifyImages(figure, get) {
  const images = {};
  let length = 0;
  for (const key of imageKeys(figure)) {
    const value = get(key);
    if (!value) throw Error('A placed image is missing. Reopen the complete project.');
    checkImage(key, value);
    length += value.length;
    if (length > imageLimit)
      throw Error('This demo supports about 18 MB of imported images per document.');
    images[key] = value;
  }
  return images;
}
