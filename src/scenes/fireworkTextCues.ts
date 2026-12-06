export const TEXT_FIREWORK_MS = 3600;
export const PREVIEW_GREETING_OFFSET_MS = 1100;
export const GREETING_DURATION_MS = 5000;
export const MESSAGE_DURATION_MS = 10_000;
export const PREVIEW_MESSAGE_OFFSET_MS = PREVIEW_GREETING_OFFSET_MS + GREETING_DURATION_MS;
export const LIVE_GREETING_OFFSET_MS = 30_000;
export const MAX_FIREWORK_TEXT = 64;

export type FireworkTextCue = { text: string; startedAt: number; durationMs?: number; color: string };

export function readFireworkText(value: unknown) {
  return typeof value === "string" ? value.replace(/\r\n?/gu, "\n").slice(0, MAX_FIREWORK_TEXT).split("\n")
      .map((line) => line.replace(/\s+/gu, " ").trim()).filter(Boolean).slice(0, 3).join("\n") : "";
}
