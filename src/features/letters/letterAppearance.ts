export const PAPER_STYLES = [
  { id: "cream", label: "ครีมอบอุ่น", bg: "bg-[var(--ivory)] text-[#30221b] border-[#dfc9a4]" },
  { id: "parchment", label: "กระดาษวินเทจ", bg: "bg-[#f6e5c6] text-[#352315] border-[#cfb082]" },
  { id: "snow", label: "ขาวหิมะ", bg: "bg-[#f8faf9] text-[#1c2b26] border-[#c8d6cf]" },
] as const;

export const ENVELOPE_STYLES = [
  { id: "cranberry", label: "แดงเบอร์รี", light: "#ce5b70", mid: "#9f314a", dark: "#4d1225" },
  { id: "fir", label: "เขียวสน", light: "#68a581", mid: "var(--evergreen)", dark: "#152d27" },
  { id: "gold", label: "ทองแชมเปญ", light: "#ffe0a0", mid: "#b47a36", dark: "#6a4020" },
  { id: "midnight", label: "น้ำเงินราตรี", light: "#6a8ac5", mid: "#3b528b", dark: "#1b2548" },
  { id: "rose", label: "ชมพูกุหลาบ", light: "#f0aabc", mid: "#a75270", dark: "#61273d" },
  { id: "lavender", label: "ม่วงลาเวนเดอร์", light: "#b9a5da", mid: "#74569b", dark: "#392553" },
] as const;

export const LETTER_STICKERS = [
  { id: "star", label: "ดาว", glyph: "⭐" },
  { id: "tree", label: "ต้นสน", glyph: "🎄" },
  { id: "snowflake", label: "เกล็ดหิมะ", glyph: "❄️" },
  { id: "heart", label: "หัวใจ", glyph: "❤️" },
  { id: "santa", label: "ซานต้า", glyph: "🎅" },
  { id: "gift", label: "ของขวัญ", glyph: "🎁" },
] as const;

export const LETTER_PHOTO_BYTES = 1024 * 1024;
export const LETTER_PHOTO_PATH = /^letters\/\d{4}-\d{2}-\d{2}\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/;
export const LETTER_COLUMNS = "paper_style,envelope_style,sender_name,recipient_name,message,photo_path,second_photo_path,sticker,song_url";
