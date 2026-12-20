// ZIP stored entries. The handoff has at most four files and uses fixed ASCII
// names. No OS paths, permissions, timestamps or account details are copied.
// PKWARE APPNOTE sections 4.3.7, 4.3.12 and 4.3.16.
const table = Uint32Array.from({ length: 256 }, (_, i) => {
  let c = i;
  for (let j = 0; j < 8; j++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  return c;
});
export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const b of bytes) crc = table[(crc ^ b) & 255] ^ (crc >>> 8);
  return ~crc >>> 0;
}
export function zip(files) {
  const text = new TextEncoder(), parts = [], directory = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    if (!/^[A-Za-z][A-Za-z0-9._-]{0,99}$/.test(name)) throw Error('Invalid package filename.');
    const filename = text.encode(name), data = text.encode(content);
    const header = new Uint8Array(30 + filename.length), entry = new Uint8Array(46 + filename.length);
    const a = new DataView(header.buffer), b = new DataView(entry.buffer);
    a.setUint32(0, 0x04034b50, true);
    a.setUint16(4, 20, true);
    a.setUint16(12, 33, true); // 1980-01-01
    a.setUint32(14, crc32(data), true);
    a.setUint32(18, data.length, true);
    a.setUint32(22, data.length, true);
    a.setUint16(26, filename.length, true);
    header.set(filename, 30);
    b.setUint32(0, 0x02014b50, true);
    b.setUint16(4, 20, true);
    entry.set(header.subarray(4, 30), 6);
    b.setUint32(42, offset, true);
    entry.set(filename, 46);
    parts.push(header, data);
    directory.push(entry);
    offset += header.length + data.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, directory.length, true);
  end.setUint16(10, directory.length, true);
  end.setUint32(12, directory.reduce((n, e) => n + e.length, 0), true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, end], { type: 'application/zip' });
}
