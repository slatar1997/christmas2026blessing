export const GLOBE_OBJECTS = [
  { id: "tree", label: "ต้นคริสต์มาส", english: "Christmas tree" },
  { id: "cabin", label: "บ้านหิมะ", english: "Snow cabin" },
  { id: "reindeer", label: "กวางเรนเดียร์", english: "Reindeer" },
  { id: "snowman", label: "สโนว์แมน", english: "Snowman" },
  { id: "heart", label: "หัวใจ", english: "Heart" },
  { id: "boy", label: "ตุ๊กตาคริสต์มาสเด็กชาย", english: "Christmas Doll Boy" },
  { id: "girl", label: "ตุ๊กตาคริสต์มาสเด็กหญิง", english: "Christmas Doll Girl" },
  { id: "gnome", label: "โนม", english: "Gnome" },
  { id: "santa", label: "ซานต้า", english: "Santa" },
  { id: "gingerbread", label: "จินเจอร์เบรด", english: "Gingerbread" },
] as const;

export type GlobeObjectId = (typeof GLOBE_OBJECTS)[number]["id"];
export type GlobeObject = { id: GlobeObjectId; key: string; x: number; z: number; yaw: number; scale: number };
export const GLOBE_LIMIT = 10;
export const GLOBE_BASES = [
  { id: "bronze", label: "สำริด · Bronze", color: "#795136" },
  { id: "wood", label: "ไม้สัก · Teak", color: "#854f35" },
  { id: "gold", label: "ทองแชมเปญ · Champagne", color: "#c69c59" },
] as const;
export type GlobeBase = typeof GLOBE_BASES[number]["id"];
export type GlobeVisibility = "link" | "gift_only" | "private";
export function readGlobeBase(value: unknown): GlobeBase {
  return GLOBE_BASES.find(base => base.id === value)?.id ?? "bronze";
}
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
  for (const item of items.slice(0, GLOBE_LIMIT)) {
    if (!item || typeof item !== "object" || !("id" in item)) continue;
    const id = item.id === "watarun" ? "snowman" : GLOBE_OBJECTS.find((option) => option.id === item.id)?.id;
    if (!id) continue;
    const key = "key" in item && typeof item.key === "string" && /^[a-z0-9-]{1,48}$/.test(item.key) ? item.key : id;
    if (objects.some(object => object.key === key)) continue;
    const x = "x" in item && typeof item.x === "number" && Number.isFinite(item.x) ? item.x : 0;
    const z = "z" in item && typeof item.z === "number" && Number.isFinite(item.z) ? item.z : 0;
    const yaw = "yaw" in item && typeof item.yaw === "number" && Number.isFinite(item.yaw) ? item.yaw % 360 : 0;
    const scale = "scale" in item && typeof item.scale === "number" && Number.isFinite(item.scale)
      ? Math.max(.55, Math.min(1.2, item.scale)) : 1;
    objects.push({ id, key, ...positionInGlobe(x, z), yaw, scale });
  }
  return objects;
}

function footprint(object: GlobeObject) {
  return (object.id === "cabin" ? .25 : object.id === "tree" ? .21 : .13) * object.scale;
}

export function canPlace(object: GlobeObject, objects: GlobeObject[]) {
  const radius = footprint(object);
  return Math.hypot(object.x, object.z) <= Math.min(.72, .84 - radius) &&
    objects.every(other => other.key === object.key ||
      Math.hypot(other.x - object.x, other.z - object.z) >= radius + footprint(other));
}

export function nextPlacement(id: GlobeObjectId, key: string, objects: GlobeObject[]) {
  const start: GlobeObject = { id, key, scale: 1, yaw: 0, x: 0, z: 0 };
  if (objects.length >= GLOBE_LIMIT) return null;
  const preferred: Partial<Record<GlobeObjectId, [number, number]>> = {
    tree: [-.34, -.21], cabin: [.36, -.19], reindeer: [-.36, .32], snowman: [.34, .34],
  };
  const [x, z] = preferred[id] ?? [0, 0];
  const arrangement = { ...start, x, z };
  if (canPlace(arrangement, objects)) return arrangement;
  if (canPlace(start, objects)) return start;
  for (const radius of [.36, .52, .59]) {
    for (let slot = 0; slot < 12; slot++) {
      const angle = slot * Math.PI / 6;
      const candidate = { ...start, x: Math.cos(angle) * radius, z: Math.sin(angle) * radius };
      if (canPlace(candidate, objects)) return candidate;
    }
  }
  return null;
}
