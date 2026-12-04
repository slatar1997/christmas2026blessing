export const GLOBE_OBJECTS = [
  { id: "tree", label: "ต้นคริสต์มาส", symbol: "🌲" },
  { id: "cabin", label: "บ้านหิมะ", symbol: "🏠" },
  { id: "reindeer", label: "กวางเรนเดียร์", symbol: "🦌" },
  { id: "watarun", label: "พระปรางค์วัดอรุณฯ", symbol: "✦" },
] as const;

export type GlobeObjectId = (typeof GLOBE_OBJECTS)[number]["id"];
export type GlobeObject = { id: GlobeObjectId; x: number; z: number };

export function positionInGlobe(x: number, z: number) {
  const scale = Math.max(1, Math.hypot(x, z) / 0.72);
  return { x: x / scale, z: z / scale };
}

export function readGlobeLayout(value: unknown, fallback: unknown = "tree"): GlobeObject[] {
  const items: unknown[] = Array.isArray(value) ? value : [{ id: fallback }];
  const objects: GlobeObject[] = [];
  for (const item of items.slice(0, GLOBE_OBJECTS.length)) {
    if (!item || typeof item !== "object" || !("id" in item)) continue;
    const id = GLOBE_OBJECTS.find((option) => option.id === item.id)?.id;
    if (!id || objects.some((object) => object.id === id)) continue;
    const x = "x" in item && typeof item.x === "number" && Number.isFinite(item.x) ? item.x : 0;
    const z = "z" in item && typeof item.z === "number" && Number.isFinite(item.z) ? item.z : 0;
    objects.push({ id, ...positionInGlobe(x, z) });
  }
  return objects;
}
