export function giftImageDimensions(file: Buffer, type: string): [number, number] | null {
  if (type === "image/png" && file.length >= 33 && file.readUInt32BE(8) === 13) {
    return [file.readUInt32BE(16), file.readUInt32BE(20)];
  }
  if (type === "image/webp") {
    const chunk = file.toString("ascii", 12, 16);
    const size = file.readUInt32LE(16);
    if (20 + size > file.length) return null;
    if (chunk === "VP8X" && size === 10 && !(file[20] & 2)) return [file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1];
    if (chunk === "VP8L" && size >= 5 && file[20] === 0x2f) {
      const bits = file.readUInt32LE(21);
      return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    }
    if (chunk === "VP8 " && size >= 10 && file[23] === 0x9d && file[24] === 1 && file[25] === 0x2a) {
      return [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff];
    }
    return null;
  }
  if (type !== "image/jpeg") return null;
  const frameMarkers = new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  let offset = 2;
  while (offset + 4 < file.length && file[offset] === 0xff) {
    while (file[offset] === 0xff) offset++;
    if (offset + 3 > file.length) return null;
    const marker = file[offset++];
    if (marker === 0xda || marker === 0xd9) return null;
    const size = file.readUInt16BE(offset);
    if (size < 2 || offset + size > file.length) return null;
    if (frameMarkers.has(marker) && size >= 8) return [file.readUInt16BE(offset + 5), file.readUInt16BE(offset + 3)];
    offset += size;
  }
  return null;
}
