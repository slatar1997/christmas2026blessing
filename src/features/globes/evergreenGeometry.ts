import { BufferGeometry, Color, Float32BufferAttribute } from "three";

const SIDES = 32;

// Fold each branch tier down at its tips and interleave the tiers in one mesh.
export function createEvergreenGeometry() {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const shade = new Color();
  const deep = new Color("#102e27");
  const light = new Color("#397451");
  const frost = new Color("#deebee");

  for (let tier = 0; tier < 9; tier++) {
    const height = 0.115 + tier * 0.088;
    const radius = 0.355 - tier * 0.035;
    const first = positions.length / 3;
    for (let ring = 0; ring < 4; ring++) {
      for (let side = 0; side < SIDES; side++) {
        const theta = side * Math.PI * 2 / SIDES + tier * 0.57;
        const tip = side % 2 === 0 ? 1 : 0.77;
        const rough = 1 + 0.063 * Math.sin(side * 11.81 + tier * 4.38);
        const r = radius * [0.045, 1, 0.67, 0.035][ring] * tip * rough;
        const y = height + [0.046, 0, 0.09, 0.23 - tier * 0.008][ring]
          + (ring === 1 ? (1 - tip) * 0.13 : 0);
        positions.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
        shade.copy(deep).lerp(light, [0.08, 0.43, 0.69, 0.38][ring] + tip * 0.15);
        const snowPatch = Math.sin(tier * 6.5 + side * 1.15) + Math.sin(side * 0.51 - tier * 0.2) * 0.6;
        if (ring >= 1 && snowPatch > 0.68) {
          shade.lerp(frost, ring === 2 ? 0.92 : ring === 1 ? 0.75 : 0.28);
        }
        colors.push(shade.r, shade.g, shade.b);
      }
    }
    for (let ring = 0; ring < 3; ring++) {
      for (let side = 0; side < SIDES; side++) {
        const a = first + ring * SIDES + side;
        const b = first + ring * SIDES + (side + 1) % SIDES;
        indices.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
