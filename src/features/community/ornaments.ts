
export const ORNAMENT_COLORS = {
  red: { th: "แดงคริสต์มาส", en: "Christmas Red", hex: "#a52738" },
  evergreen: { th: "เขียวเอเวอร์กรีน", en: "Evergreen", hex: "#1e624d" },
  gold: { th: "ทองแชมเปญ", en: "Champagne Gold", hex: "#e1be81" },
  silver: { th: "เงิน", en: "Silver", hex: "#acbbcd" },
  blue: { th: "ฟ้าวินเทอร์", en: "Winter Blue", hex: "#568ec6" },
  pink: { th: "ชมพู", en: "Pink", hex: "#dc88a8" },
  purple: { th: "ม่วง", en: "Purple", hex: "#9467af" },
  white: { th: "ขาวหิมะ", en: "Snow White", hex: "#f6f1e8" },
} as const;

export type OrnamentColor = keyof typeof ORNAMENT_COLORS;

export const ORNAMENT_CATALOG = [
  { id: "ball", th: "ลูกบอลคริสต์มาส", en: "Christmas Ball", colors: ["red", "evergreen", "gold", "silver", "blue", "pink", "purple", "white"] },
  { id: "star", th: "ดาว", en: "Star", colors: ["gold"] },
  { id: "bell", th: "กระดิ่ง", en: "Bell", colors: ["gold"] },
  { id: "ribbon", th: "ริบบิ้น", en: "Ribbon", colors: ["gold"] },
  { id: "candy-cane", th: "ลูกกวาดไม้เท้า", en: "Candy Cane", colors: ["red"] },
  { id: "snowflake", th: "เกล็ดหิมะ", en: "Snowflake", colors: ["silver"] },
  { id: "gift", th: "กล่องของขวัญ", en: "Gift Box", colors: ["evergreen"] },
  { id: "heart", th: "หัวใจ", en: "Heart", colors: ["red"] },
  { id: "bear", th: "ตุ๊กตาหมี", en: "Teddy Bear", colors: [] },
  { id: "snowman", th: "ตุ๊กตาหิมะ", en: "Snowman", colors: ["white"] },
  { id: "stocking", th: "ถุงเท้าคริสต์มาส", en: "Christmas Stocking", colors: ["red"] },
  { id: "reindeer", th: "กวางเรนเดียร์", en: "Reindeer", colors: [] },
] as const satisfies ReadonlyArray<{ id: string; th: string; en: string; colors: readonly OrnamentColor[] }>;

export type OrnamentShape = typeof ORNAMENT_CATALOG[number];
const shapes = new Map<string, OrnamentShape>(ORNAMENT_CATALOG.map(shape => [shape.id, shape]));

type OrnamentArtwork = { sprite: string } | { path: string };

interface OrnamentVariant {
  shape: OrnamentShape;
  color: OrnamentColor | null;
  artwork: OrnamentArtwork;
  attachment: readonly [number, number];
}

const spriteArt: Record<string, string> = {
  cranberry: "0% 0%", starlight: "100% 0%", evergreen: "0% 100%", bell: "100% 100%",
};
export const ORNAMENT_SPRITE = "/assets/ui/ornaments.webp";
const attachmentPoints: Record<string, readonly [number, number]> = {
  ribbon: [50, 9], "candy-cane": [53, 4], bear: [51, 4], stocking: [32, 4], reindeer: [46.5, 13],
};

const legacy: Record<string, [string, OrnamentColor]> = {
  cranberry: ["ball", "red"], starlight: ["star", "gold"], evergreen: ["ball", "evergreen"], bell: ["bell", "gold"],
};

export function ornamentValue(shape: OrnamentShape, color: OrnamentColor | null) {
  if (shape.id === "ball" && color === "red") return "cranberry";
  if (shape.id === "star" && color === "gold") return "starlight";
  if (shape.id === "bell" && color === "gold") return "bell";
  return color ? shape.id + ":" + color : shape.id;
}

export function getOrnamentVariant(value: unknown): OrnamentVariant | null {
  if (typeof value !== "string") return null;
  if (Object.hasOwn(legacy, value)) {
    const [id, color] = legacy[value];
    const shape = shapes.get(id);
    if (shape) return { shape, color, artwork: { sprite: spriteArt[value] }, attachment: [50, 2] };
  }

  const [id, color, extra] = value.split(":");
  const shape = shapes.get(id);
  if (!shape || extra !== undefined) return null;
  const colors: readonly OrnamentColor[] = shape.colors;
  if (colors.length ? !colors.some(option => option === color) : color !== undefined) return null;
  const selectedColor = (color ?? null) as OrnamentColor | null;
  if (ornamentValue(shape, selectedColor) !== value) return null;
  const file = shape.id === "ball" ? "ball-" + color : shape.id;
  return {
    shape, color: selectedColor,
    artwork: { path: "/assets/ui/ornaments/" + file + ".webp" },
    attachment: attachmentPoints[file] ?? [50, 4],
  };
}

