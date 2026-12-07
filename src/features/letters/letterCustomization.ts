import { LETTER_STICKERS } from "./letterAppearance";

export const LETTER_FONTS = {
  sans: { label: "Noto Sans Thai", family: '"Noto Sans Thai", system-ui, sans-serif' },
  serif: { label: "Noto Serif Thai", family: '"Noto Serif Thai", Georgia, serif' },
  sarabun: { label: "Sarabun", family: 'Sarabun, "Noto Sans Thai", sans-serif' },
  kanit: { label: "Kanit", family: 'Kanit, "Noto Sans Thai", sans-serif' },
  cormorant: { label: "Cormorant / Noto Serif Thai", family: '"Cormorant Garamond", "Noto Serif Thai", Georgia, serif' },
} as const;
export const LETTER_INKS = {
  charcoal: { label: "ถ่าน · Charcoal", light: "#20232a", dark: "#fff5e4" },
  cranberry: { label: "เบอร์รี · Cranberry", light: "#782d41", dark: "#ffc5d2" },
  fir: { label: "เขียวสน · Fir", light: "#285044", dark: "#b8edce" },
  navy: { label: "น้ำเงิน · Navy", light: "#253c69", dark: "#c3d8ff" },
  plum: { label: "พลัม · Plum", light: "#5c365f", dark: "#efcaff" },
  cocoa: { label: "โกโก้ · Cocoa", light: "#603c29", dark: "#f9d8bf" },
  gold: { label: "ทอง · Gold", light: "#624719", dark: "#ffe1a4" },
  teal: { label: "เขียวทะเล · Teal", light: "#20526a", dark: "#aae9fa" },
} as const;
export const LETTER_SEALS = { star: "✦", tree: "♠", snow: "❄", heart: "♥" } as const;
export const SEAL_COLORS = { cranberry: "#972c48", gold: "#8a5522", fir: "#285e49", midnight: "#283a68" } as const;
export const SEAL_NAMES = { star: "ดาว · Star", tree: "ต้นสน · Fir", snow: "หิมะ · Snowflake", heart: "หัวใจ · Heart" } as const;
export const SEAL_COLOR_NAMES = { cranberry: "แดงเบอร์รี · Cranberry", gold: "ทอง · Gold", fir: "เขียวสน · Fir", midnight: "น้ำเงินราตรี · Midnight" } as const;
export const STAMP_NAMES = { none: "ไม่มี · None", northPole: "ขั้วโลกเหนือ · North Pole", evergreen: "ต้นสน · Evergreen", snowfall: "หิมะ · Snowfall", postal: "จดหมาย · Postal" } as const;
export const LETTER_STAMPS = { none: "", northPole: "north-pole", evergreen: "evergreen", snowfall: "snowfall", postal: "postal" } as const;

export type LetterDecoration = { sticker: string; x: number; y: number; size: number; rotation: number };
export type LetterCustomization = {
  font: keyof typeof LETTER_FONTS;
  ink: keyof typeof LETTER_INKS;
  seal: keyof typeof LETTER_SEALS;
  sealColor: keyof typeof SEAL_COLORS;
  stamp: keyof typeof LETTER_STAMPS;
  decorations: LetterDecoration[];
};
export const MAX_DECORATIONS = 12;
export const DEFAULT_LETTER_CUSTOMIZATION: LetterCustomization = {
  font: "sans", ink: "charcoal", seal: "star", sealColor: "cranberry", stamp: "none", decorations: [],
};

function choice<T extends object>(options: T, value: unknown, fallback: keyof T): keyof T {
  return typeof value === "string" && Object.hasOwn(options, value) ? value as keyof T : fallback;
}
function range(value: unknown, low: number, high: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.round(Math.max(low, Math.min(high, value)) * 100) / 100 : fallback;
}

export function readLetterCustomization(value: unknown): LetterCustomization | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Partial<LetterCustomization>;
  const decorations = Array.isArray(input.decorations) ? input.decorations.slice(0, MAX_DECORATIONS).flatMap(item =>
    item && LETTER_STICKERS.some(sticker => sticker.id === item.sticker) ? [{
      sticker: item.sticker, x: range(item.x,.12,.88,.5), y: range(item.y,.25,.75,.5),
      size: range(item.size,16,32,22), rotation: range(item.rotation,-180,180,0),
    }] : []) : [];
  const defaults = DEFAULT_LETTER_CUSTOMIZATION;
  return {
    font: choice(LETTER_FONTS, input.font, defaults.font),
    ink: choice(LETTER_INKS, input.ink, defaults.ink),
    seal: choice(LETTER_SEALS, input.seal, defaults.seal),
    sealColor: choice(SEAL_COLORS, input.sealColor, defaults.sealColor),
    stamp: choice(LETTER_STAMPS, input.stamp, defaults.stamp),
    decorations,
  };
}
