import { globeHulls } from "./globeHulls";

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
      ? Math.max(0, item.scale) : 1;
    objects.push({ id, key, x, z, yaw, scale });
  }
  return objects;
}

export const GLOBE_RADIUS = 1.1;
export const GLOBE_FLOOR_RADIUS = .847;
export const FIGURINE_Y = -.587;
export const FIGURINE_SCALE = .83;

// Leave enough clearance for the rounded hull coordinates and glass tessellation.
const innerRadius = GLOBE_RADIUS - .003;

export function maxGlobeScale({ id, x, z, yaw }: GlobeObject) {
  const angle = yaw * Math.PI / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const clearance = innerRadius ** 2 - (x * x + z * z + FIGURINE_Y ** 2);
  let limit = Infinity;

  for (const [px, py, pz] of globeHulls[id]) {
    const length = px * px + py * py + pz * pz;
    if (!length) continue;
    const dot = x * (px * cos + pz * sin) + FIGURINE_Y * py + z * (pz * cos - px * sin);
    const root = (Math.sqrt(dot * dot + length * Math.max(0, clearance)) - dot) / length;
    limit = Math.min(limit, root);
  }
  return limit / FIGURINE_SCALE;
}

export function clampGlobeTransform(previous: GlobeObject, patch: Partial<GlobeObject>): GlobeObject {
  const next = { ...previous, ...patch };
  if (patch.x !== undefined || patch.z !== undefined) {
    const fits = (candidate: GlobeObject) => Math.hypot(candidate.x, candidate.z) <= GLOBE_FLOOR_RADIUS &&
      candidate.scale <= maxGlobeScale(candidate);
    if (fits(next)) return next;
    let low = 0;
    let high = 1;
    for (let step = 0; step < 14; step++) {
      const fraction = (low + high) / 2;
      const candidate = {
        ...previous,
        x: previous.x + (next.x - previous.x) * fraction,
        z: previous.z + (next.z - previous.z) * fraction,
      };
      if (fits(candidate)) low = fraction;
      else high = fraction;
    }
    return { ...previous, x: previous.x + (next.x - previous.x) * low, z: previous.z + (next.z - previous.z) * low };
  }
  return { ...next, scale: Math.min(next.scale, maxGlobeScale(next)) };
}

export function nextPlacement(id: GlobeObjectId, key: string, objects: GlobeObject[]) {
  if (objects.length >= GLOBE_LIMIT) return null;
  const preferred: Partial<Record<GlobeObjectId, [number, number]>> = {
    tree: [-.34, -.21], cabin: [.36, -.19], reindeer: [-.36, .32], snowman: [.34, .34],
  };
  const [x, z] = preferred[id] ?? [0, 0];
  const object = { id, key, scale: 1, yaw: 0, x, z };
  return clampGlobeTransform(object, {});
}
