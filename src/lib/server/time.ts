export const FESTIVAL_TIMEZONE = "Asia/Bangkok";
export const CHRISTMAS_2026_MS = Date.parse("2026-12-25T00:00:00+07:00");
export const NEW_YEAR_2027_MS = Date.parse("2027-01-01T00:00:00+07:00");
export const FIREWORKS_DURATION_MS = 120_000;
export const FIREWORKS_END_MS = NEW_YEAR_2027_MS + FIREWORKS_DURATION_MS;

export interface ServerClockSnapshot {
  nowMs: number;
  timezone: string;
  christmasMs: number;
  newYearMs: number;
  fireworksEndMs: number;
  fireworksStatus: "before" | "live" | "ended";
  fireworksElapsedSec: number;
}

export function getServerClockSnapshot(nowMs = Date.now()): ServerClockSnapshot {
  const fireworksStatus =
    nowMs < NEW_YEAR_2027_MS
      ? "before"
      : nowMs < FIREWORKS_END_MS
        ? "live"
        : "ended";

  return {
    nowMs,
    timezone: FESTIVAL_TIMEZONE,
    christmasMs: CHRISTMAS_2026_MS,
    newYearMs: NEW_YEAR_2027_MS,
    fireworksEndMs: FIREWORKS_END_MS,
    fireworksStatus,
    fireworksElapsedSec:
      fireworksStatus === "live"
        ? Math.max(0, Math.floor((nowMs - NEW_YEAR_2027_MS) / 1000))
        : 0,
  };
}

export function isGiftOpenable(openDayIso: string | null | undefined, nowMs = Date.now()): boolean {
  if (!openDayIso) return true;
  const targetMs = Date.parse(`${openDayIso}T00:00:00+07:00`);
  if (Number.isNaN(targetMs)) return false;
  return nowMs >= targetMs;
}
