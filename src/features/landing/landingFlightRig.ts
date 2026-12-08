type Joint = [x: number, y: number, rx: number, ry: number, swing: number, lift: number, phase: number];

// Joint locations follow the original silhouettes in 1000px wide and 600px
// portrait reference views. Overlapping soft influences keep joints attached.
const wide: Joint[] = [
  [376, 108, 15, 18, 2, .8, 0], [350, 127, 22, 21, 1.4, 1.8, .3],
  [390, 170, 40, 24, 1, 1.1, 1], [438, 146, 56, 11, .9, 1.4, .4],
];
for (const [x, y, phase] of [[479, 160, 0], [549, 155, .8], [621, 149, 1.5], [687, 141, 2.2]]) {
  wide.push(
    [x - 32, y + 22, 19, 15, 7, 5, phase],
    [x + 7, y + 18, 15, 14, 5, 4, phase + 1.8],
    [x + 15, y + 14, 12, 13, 4, 3, phase + 2.9],
    [x + 15, y - 21, 14, 14, 1.8, 2, phase + .4],
    [x + 10, y - 36, 19, 16, 1.4, 1.8, phase + .4],
    [x - 29, y + 1, 10, 8, 1.5, 1.7, phase + .6],
  );
}

const portrait: Joint[] = [
  [115, 69, 21, 29, 3.5, 1.5, .7], [165, 105, 42, 41, 1.8, 2.2, .9],
  [136, 225, 110, 70, 1.1, 2, 1.4], [285, 169, 58, 20, 1.7, 2.2, .7],
  [220, 281, 19, 22, 9, 6, 0], [253, 266, 20, 21, 7, 4, 1.2],
  [310, 289, 20, 23, 10, 6, 2.8], [336, 276, 18, 24, 8, 5, .7],
  [369, 290, 21, 23, 9, 5, 1.7], [398, 279, 21, 22, 8, 4, 2.7],
  [473, 278, 19, 18, 8, 5, 2.3], [508, 285, 20, 22, 10, 5, 3.6],
  [343, 160, 24, 25, 2.1, 1.5, .5], [441, 149, 25, 27, 2, 1.7, 1.2],
  [529, 171, 29, 26, 2.3, 1.6, 1.8], [340, 119, 40, 24, 1.6, 1.4, .5],
  [439, 111, 38, 23, 1.5, 1.4, 1.2], [529, 130, 38, 23, 1.5, 1.4, 1.8],
  [263, 211, 14, 14, 1.8, 1.8, .4], [379, 202, 16, 13, 2, 1.9, 1],
  [468, 213, 15, 14, 1.9, 1.9, 1.6],
];

export const landingFlightVariants = {
  "christmas-village.webp": { name: "wide", image: [1536, 1024], crop: [416, 118, 718, 201], basis: 1000, joints: wide },
  "christmas-village-portrait.webp": { name: "portrait", image: [860, 1290], crop: [17, 49, 807, 415], basis: 600, joints: portrait },
  "christmas-village-portrait-2k.webp": { name: "portrait-2k", image: [1708, 2562], crop: [34, 97, 1603, 825], basis: 600, joints: portrait },
} as const;

export type LandingFlightVariant = typeof landingFlightVariants[keyof typeof landingFlightVariants];

export function flightGeometry(variant: LandingFlightVariant) {
  const columns = 116, rows = variant.name === "wide" ? 34 : 60;
  const indices = new Uint16Array(columns * rows * 6);
  const vertices = new Float32Array((columns + 1) * (rows + 1) * 6);
  const [left, top, width, height] = variant.crop;
  const scale = variant.basis / variant.image[0];

  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      const u = col / columns, v = row / rows;
      const x = (left + u * width) * scale, y = (top + v * height) * scale;
      let sx = 0, cx = 0, sy = 0, cy = 0, total = 0;
      for (const [jx, jy, rx, ry, swing, lift, phase] of variant.joints) {
        const proximity = Math.max(0, 1 - ((x - jx) / rx) ** 2 - ((y - jy) / ry) ** 2);
        const weight = proximity ** 2 * (3 - 2 * proximity);
        sx += Math.cos(phase) * swing * weight;
        cx += Math.sin(phase) * swing * weight;
        sy -= Math.sin(phase) * lift * weight;
        cy += Math.cos(phase) * lift * weight;
        total += weight;
      }
      const norm = Math.max(1, total) * scale;
      const index = row * (columns + 1) + col;
      vertices.set([u, v, sx / (width * norm), cx / (width * norm), sy / (height * norm), cy / (height * norm)], index * 6);
      if (row < rows && col < columns) {
        indices.set([index, index + columns + 1, index + 1, index + 1, index + columns + 1, index + columns + 2],
          (row * columns + col) * 6);
      }
    }
  }

  return { vertices, indices };
}
