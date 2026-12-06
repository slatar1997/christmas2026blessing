export const GLOBE_OBJECTS = [
  { id: "tree", label: "ต้นคริสต์มาส", symbol: "🌲" },
  { id: "cabin", label: "บ้านหิมะ", symbol: "🏠" },
  { id: "reindeer", label: "กวางเรนเดียร์", symbol: "🦌" },
  { id: "snowman", label: "สโนว์แมน", symbol: "⛄" },
  { id: "heart", label: "หัวใจ", symbol: "♥" },
  { id: "boy", label: "ตุ๊กตาผู้ชาย", symbol: "👦" },
  { id: "girl", label: "ตุ๊กตาผู้หญิง", symbol: "👧" },
  { id: "gnome", label: "โนม", symbol: "✦" },
  { id: "santa", label: "ซานต้า", symbol: "🎅" },
  { id: "gingerbread", label: "จินเจอร์เบรด", symbol: "🍪" },
] as const;

export type GlobeObjectId = (typeof GLOBE_OBJECTS)[number]["id"];
export type GlobeObject = { id: GlobeObjectId; x: number; z: number };
export const DEFAULT_SNOW_COLOR = "#ffffff";

export function readSnowColor(value: unknown) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : DEFAULT_SNOW_COLOR;
}

export function readGlobeAppearance(value: unknown) {
  if (value && typeof value === "object" && "objects" in value && Array.isArray(value.objects)) {
    return {
      initialObjects: readGlobeLayout(value.objects),
      initialSnowColor: readSnowColor("snowColor" in value ? value.snowColor : undefined),
    };
  }
  return { initialObjects: readGlobeLayout(value), initialSnowColor: DEFAULT_SNOW_COLOR };
}

export function positionInGlobe(x: number, z: number) {
  const scale = Math.max(1, Math.hypot(x, z) / 0.72);
  return { x: x / scale, z: z / scale };
}

export function readGlobeLayout(value: unknown, fallback: unknown = "tree"): GlobeObject[] {
  const items: unknown[] = Array.isArray(value) ? value : [{ id: fallback }];
  const objects: GlobeObject[] = [];
  for (const item of items.slice(0, GLOBE_OBJECTS.length)) {
    if (!item || typeof item !== "object" || !("id" in item)) continue;
    const id = item.id === "watarun" ? "snowman" : GLOBE_OBJECTS.find((option) => option.id === item.id)?.id;
    if (!id || objects.some((object) => object.id === id)) continue;
    const x = "x" in item && typeof item.x === "number" && Number.isFinite(item.x) ? item.x : 0;
    const z = "z" in item && typeof item.z === "number" && Number.isFinite(item.z) ? item.z : 0;
    objects.push({ id, ...positionInGlobe(x, z) });
  }
  return objects;
}
