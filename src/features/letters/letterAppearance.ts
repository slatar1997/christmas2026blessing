export const PAPER_STYLES = [
  { id: "cream", label: "คลาสสิก · Classic", paper: "#fffaf0", edge: "#ecdbbf", frame: "#a6814e", ink: "#352b24" },
  { id: "parchment", label: "วินเทจ · Vintage", paper: "#faebcf", edge: "#e8cba2", frame: "#94653e", ink: "#412b1d" },
  { id: "snow", label: "แดนมหัศจรรย์ฤดูหนาว · Winter Wonderland", paper: "#fbfdfc", edge: "#e2eef2", frame: "#658693", ink: "#263740" },
  { id: "midnight", label: "ราตรี · Midnight", paper: "#243652", edge: "#101b30", frame: "#cfab70", ink: "#fff1d9" },
  { id: "workshop", label: "เวิร์กช็อปซานต้า · Santa's Workshop", paper: "#fff6e9", edge: "#f0dacc", frame: "#a05e57", ink: "#473024" },
  { id: "minimal", label: "มินิมอล · Minimal", paper: "#fffdf8", edge: "#f5efe3", frame: "#9b8e77", ink: "#2d2925" },
] as const;

export type LetterPaperStyle = typeof PAPER_STYLES[number];

export function stickerArtwork(id: string) {
  return "/assets/letters/stationery-v1/sticker-" + id + ".webp";
}

export function stampArtwork(id: string) {
  return "/assets/letters/stationery-v1/stamp-" + id + ".webp";
}

export const ENVELOPE_STYLES = [
  { id: "cranberry", label: "แดงเบอร์รี", light: "#ce5b70", mid: "#9f314a", dark: "#4d1225" },
  { id: "fir", label: "เขียวสน", light: "#68a581", mid: "var(--evergreen)", dark: "#152d27" },
  { id: "gold", label: "ทองแชมเปญ", light: "#ffe0a0", mid: "#b47a36", dark: "#6a4020" },
  { id: "midnight", label: "น้ำเงินราตรี", light: "#6a8ac5", mid: "#3b528b", dark: "#1b2548" },
  { id: "rose", label: "ชมพูกุหลาบ", light: "#f0aabc", mid: "#a75270", dark: "#61273d" },
  { id: "lavender", label: "ม่วงลาเวนเดอร์", light: "#b9a5da", mid: "#74569b", dark: "#392553" },
] as const;

export const LETTER_STICKERS = [
  { id: "star", label: "ดาว" },
  { id: "tree", label: "ต้นสน" },
  { id: "snowflake", label: "เกล็ดหิมะ" },
  { id: "heart", label: "หัวใจ" },
  { id: "santa", label: "ซานต้า" },
  { id: "gift", label: "ของขวัญ" },
  { id: "bell", label: "ระฆัง · Bell" },
  { id: "candle", label: "เทียน · Candle" },
  { id: "deer", label: "กวาง · Reindeer" },
  { id: "snowman", label: "มนุษย์หิมะ · Snowman" },
  { id: "ribbon", label: "ริบบิ้น · Ribbon" },
  { id: "sparkle", label: "ประกาย · Sparkle" },
  { id: "cookie", label: "คุกกี้ · Cookie" },
  { id: "sleigh", label: "เลื่อน · Sleigh" },
  { id: "mitten", label: "ถุงมือ · Mitten" },
  { id: "scarf", label: "ผ้าพันคอ · Scarf" },
  { id: "moon", label: "พระจันทร์ · Moon" },
  { id: "mountain", label: "ภูเขาหิมะ · Snowy mountain" },
  { id: "bear", label: "หมี · Teddy bear" },
  { id: "chocolate", label: "ช็อกโกแลต · Chocolate" },
  { id: "tea", label: "ชาอุ่น · Warm tea" },
  { id: "music", label: "โน้ตเพลง · Music" },
  { id: "mail", label: "จดหมาย · Letter" },
  { id: "dove", label: "นกพิราบ · Dove" },
] as const;

export const LETTER_PHOTO_BYTES = 1024 * 1024;
export const LETTER_PHOTO_PATH = /^letters\/\d{4}-\d{2}-\d{2}\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/;
export const LETTER_COLUMNS = "paper_style,envelope_style,sender_name,recipient_name,message,photo_path,second_photo_path,sticker,song_url,customization";
