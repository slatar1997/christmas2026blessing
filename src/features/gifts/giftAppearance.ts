export type BoxShape = "square" | "wide";

export const PAPER_PALETTE = {
  cranberry: { label: "แดงเบอร์รี", dot: "#a42b42" },
  fir: { label: "เขียวสน", dot: "#2d6146" },
  cream: { label: "ครีม", dot: "#ebd3a7" },
  navy: { label: "กรมท่า", dot: "#263c65" },
  sky: { label: "ฟ้าเย็น", dot: "#81b1d4" },
  rose: { label: "ชมพูกุหลาบ", dot: "#d47e99" },
  plum: { label: "ม่วงพลัม", dot: "#724861" },
  cinnamon: { label: "น้ำตาลอบเชย", dot: "#a56444" },
  charcoal: { label: "ดำถ่าน", dot: "#353841" },
};
export const RIBBON_PALETTE = {
  gold: { label: "ทอง", dot: "#e7b867" },
  ivory: { label: "งาช้าง", dot: "#fff3de" },
  red: { label: "แดง", dot: "#c63148" },
  silver: { label: "เงิน", dot: "#c7d2e2" },
  emerald: { label: "เขียวมรกต", dot: "#329377" },
  sapphire: { label: "น้ำเงินไพลิน", dot: "#486bb5" },
  roseGold: { label: "โรสโกลด์", dot: "#da9b88" },
  lilac: { label: "ม่วงไลแลค", dot: "#b694ce" },
  midnight: { label: "ดำซาติน", dot: "#444351" },
};

export type PaperColor = keyof typeof PAPER_PALETTE;
export type RibbonColor = keyof typeof RIBBON_PALETTE;
export type GiftAppearance = { shape: BoxShape; paper: PaperColor; ribbon: RibbonColor };

export const GIFT_OPEN_MS = 1160;

function isPaletteKey<T extends object>(palette: T, key: unknown): key is keyof T {
  return typeof key === "string" && Object.hasOwn(palette, key);
}

export function readGiftAppearance(shape: unknown, paper: unknown, ribbon: unknown): GiftAppearance {
  return {
    shape: shape === "wide" ? "wide" : "square",
    paper: isPaletteKey(PAPER_PALETTE, paper) ? paper : "cranberry",
    ribbon: isPaletteKey(RIBBON_PALETTE, ribbon) ? ribbon : "gold",
  };
}
