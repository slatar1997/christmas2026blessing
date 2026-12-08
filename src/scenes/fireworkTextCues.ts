export const TEXT_FIREWORK_MS = 3600;
export const MESSAGE_DURATION_MS = 10_000;
export const CELEBRATION_TEXT_SLOT_MS = 15_000;
export const FINALE_TEXT = "HAPPY NEW YEAR 2027";
export const MAX_FIREWORK_TEXT = 64;
const FORMED_PROGRESS = .52;

export type FireworkTextCue = {
  text: string;
  startedAt: number;
  durationMs?: number;
  color: string;
  seed?: number;
  formedOnStart?: boolean;
};

export function celebrationGreeting(startedAt: number): FireworkTextCue {
  return { text: FINALE_TEXT, color: "#ffd990", startedAt, durationMs: CELEBRATION_TEXT_SLOT_MS, formedOnStart: true };
}

export function celebrationMessage(greetingAt: number, text: string, seed?: number): FireworkTextCue {
  return {
    text, seed, color: "#ffce92", startedAt: greetingAt + CELEBRATION_TEXT_SLOT_MS,
    durationMs: CELEBRATION_TEXT_SLOT_MS, formedOnStart: true,
  };
}

export function textFireworkAge(cue: FireworkTextCue, now: number) {
  const progress = (now - cue.startedAt) / (cue.durationMs ?? TEXT_FIREWORK_MS);
  // Skip directly past the slowest lane's formation at a scheduled slot boundary.
  return cue.formedOnStart ? FORMED_PROGRESS + progress * (1 - FORMED_PROGRESS) : progress;
}

export function textFireworkBurstProgress(lane: number, jitter: number) {
  return .19 + Math.abs(lane) * .13 + jitter * .035;
}

export function readFireworkText(value: unknown) {
  return typeof value === "string" ? value.replace(/\r\n?/gu, "\n").normalize("NFC").replace(/[^\p{Script=Thai}\p{Script=Latin}0-9\s.,!?&+\-:]/gu, "").slice(0, MAX_FIREWORK_TEXT).split("\n")
      .map((line) => line.replace(/\s+/gu, " ").trim()).filter(Boolean).slice(0, 3).join("\n") : "";
}
