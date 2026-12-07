export const FESTIVAL_CREATION_END_MS = Date.parse("2027-01-02T00:00:00+07:00");
export const FESTIVAL_DATA_END_MS = Date.parse("2027-01-09T00:00:00+07:00");

export type FestivalPhase = "active" | "retention" | "expired";

export function festivalPhase(nowMs: number): FestivalPhase {
  if (nowMs >= FESTIVAL_DATA_END_MS) return "expired";
  return nowMs >= FESTIVAL_CREATION_END_MS ? "retention" : "active";
}

export const retentionThai = "สามารถสร้างกิจกรรมได้ถึงวันที่ 1 มกราคม 2570 และเข้าถึงข้อมูลเดิมได้ถึงวันที่ 8 มกราคม 2570 หลังจากนั้นข้อมูลกิจกรรมและรูปภาพที่อัปโหลดจะหมดอายุและเข้าสู่กระบวนการลบอัตโนมัติ ตั้งแต่วันที่ 9 มกราคม 2570 เวลา 00:00 น. ตามเวลาไทย";
export const retentionEnglish = "You can create activities through January 1, 2027 and access existing content through January 8, 2027. Activity data and uploaded photos expire and enter automatic deletion on January 9, 2027 at 00:00 Thailand time (UTC+7).";

export const expiredDraftPrefixes = [
  "festival.draft.v1.", "christmas:gift-library:", "christmas2027-wish-", "christmas2027-wishes-",
  "christmas2027-recent-ornament-", "christmas2027-hung-animation:", "christmas2027-presence-browser",
];
export const wishLockDatabase = "christmas-wish-lock";
