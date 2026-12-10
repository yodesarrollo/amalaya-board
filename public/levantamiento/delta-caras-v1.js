// A face has nine little-endian coordinate words and one palette word.
// Delta pages store each of these ten columns separately. Everything between
// the indicated pages is an unchanged run of ordinary 20-byte faces.
export function expandFacePages(input, faceCount, pages) {
  const output = new Uint8Array(faceCount * 20);
  const words = new DataView(output.buffer);
  let source = 0;
  let target = 0;
  for (const { first, count, bytes } of pages) {
    const start = first * 20;
    if (!Number.isSafeInteger(first) || !Number.isSafeInteger(count) ||
        !Number.isSafeInteger(bytes) || count <= 0 || count > 4096 ||
        start < target || first + count > faceCount || bytes <= 0) {
      throw new Error('La página de geometría es inválida.');
    }
    const gap = start - target;
    output.set(input.subarray(source, source + gap), target);
    source += gap;
    const limit = source + bytes;
    if (limit > input.length) throw new Error('La página de geometría está incompleta.');
    for (let column = 0; column < 10; column++) {
      let previous = 0;
      for (let row = 0; row < count; row++) {
        let value = 0;
        let shift = 0;
        let byte;
        do {
          if (source >= limit || shift > 14) throw new Error('Diferencia de geometría inválida.');
          byte = input[source++];
          value |= (byte & 127) << shift;
          shift += 7;
        } while (byte & 128);
        if (value > 65535) throw new Error('Coordenada de geometría inválida.');
        previous = (previous + ((value >>> 1) ^ -(value & 1))) & 65535;
        words.setUint16(start + row * 20 + column * 2, previous, true);
      }
    }
    if (source !== limit) throw new Error('Longitud de página de geometría inválida.');
    target = start + count * 20;
  }
  if (input.length - source !== output.length - target) throw new Error('La geometría está incompleta.');
  output.set(input.subarray(source), target);
  return output;
}
