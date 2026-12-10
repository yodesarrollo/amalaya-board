// Use fixed 4096-face pages so enabling a packet has bounded effects on the
// transfer format. Face order, including painter/depth tie order, is preserved.
export const PAGE_FACES = 4096;
export function packFacePages(input, selectedPages) {
  const parts = [];
  const pages = [];
  let offset = 0;
  for (const page of [...selectedPages].sort((a, b) => a - b)) {
    const first = page * PAGE_FACES;
    const count = Math.min(PAGE_FACES, input.length / 20 - first);
    const start = first * 20;
    const encoded = [];
    for (let column = 0; column < 10; column++) {
      let previous = 0;
      for (let row = 0; row < count; row++) {
        const word = input.readUInt16LE(start + row * 20 + column * 2);
        const difference = ((word - previous + 32768) & 65535) - 32768;
        previous = word;
        let value = (difference << 1) ^ (difference >> 15);
        while (value >= 128) {
          encoded.push((value & 127) | 128);
          value >>>= 7;
        }
        encoded.push(value);
      }
    }
    if (encoded.length >= count * 20) continue;
    parts.push(input.subarray(offset, start), Buffer.from(encoded));
    pages.push({ first, count, bytes: encoded.length });
    offset = start + count * 20;
  }
  parts.push(input.subarray(offset));
  return { bytes: Buffer.concat(parts), pages };
}
