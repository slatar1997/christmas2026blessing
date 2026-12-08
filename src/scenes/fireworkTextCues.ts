export const TEXT_FIREWORK_MS = 3600;
export const PREVIEW_GREETING_OFFSET_MS = 1100;
export const GREETING_DURATION_MS = 5000;
export const MESSAGE_DURATION_MS = 10_000;
export const PREVIEW_MESSAGE_OFFSET_MS = PREVIEW_GREETING_OFFSET_MS + GREETING_DURATION_MS;
export const LIVE_GREETING_OFFSET_MS = 30_000;
export const FINALE_TEXT = "HAPPY NEW YEAR 2027";
export const FINALE_TEXT_START_MS = 107_000;
export const FINALE_TEXT_DURATION_MS = 12_500;
export const MAX_FIREWORK_TEXT = 64;

export type FireworkTextCue = { text: string; startedAt: number; durationMs?: number; color: string; seed?: number };

export function textFireworkBurstProgress(lane: number, jitter: number) {
  return .19 + Math.abs(lane) * .13 + jitter * .035;
}

export function readFireworkText(value: unknown) {
  return typeof value === "string" ? value.replace(/\r\n?/gu, "\n").normalize("NFC").replace(/[^\p{Script=Thai}\p{Script=Latin}0-9\s.,!?&+\-:]/gu, "").slice(0, MAX_FIREWORK_TEXT).split("\n")
      .map((line) => line.replace(/\s+/gu, " ").trim()).filter(Boolean).slice(0, 3).join("\n") : "";
}
