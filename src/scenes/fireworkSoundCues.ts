import { FINALE_TEXT, TEXT_FIREWORK_MS, textFireworkBurstProgress, type FireworkTextCue } from "./fireworkTextCues";
import { fireworkRandom, type NewYearCue } from "./newYearCues";

export type FireworkSample = "launch" | "whistle" | "explosion" | "deep-boom";
export type SoundEvent = {
  sample: FireworkSample;
  time: number;
  gain: number;
  pan: number;
  rate: number;
  cutoff: number;
  duration?: number;
  accent?: boolean;
};

const profiles = {
  chrysanthemum: { launch: .23, report: .82, cutoff: 7300 },
  peony: { launch: .20, report: .74, cutoff: 8900 },
  willow: { launch: .17, report: .68, cutoff: 4500, whistle: .12 },
  ring: { launch: .18, report: .73, cutoff: 8000, whistle: .20 },
  palm: { launch: .20, report: .80, cutoff: 5900, whistle: .16 },
  crackling: { launch: .22, report: .79, cutoff: 9400 },
  strobe: { launch: .18, report: .71, cutoff: 8500 },
  waterfall: { launch: .20, report: .88, cutoff: 5100 },
  "multi-stage": { launch: .24, report: .83, cutoff: 6900 },
} satisfies Record<NewYearCue["kind"], { launch: number; report: number; cutoff: number; whistle?: number }>;
const FINALE_REPORT_TAIL = 1.7;

function forShell(seed: number, x: number, events: SoundEvent[]) {
  let layer = 0;
  const distance = fireworkRandom(seed + 19);
  return (sample: FireworkSample, time: number, gain: number, cutoff: number, duration?: number, accent = false) => {
    const variation = fireworkRandom(seed + 23 + layer++ * 41);
    events.push({
      sample, time, duration, accent,
      gain: gain * (.84 + variation * .15) * (1 - distance * .16),
      rate: .95 + variation * .11,
      pan: (x - .5) * 1.44,
      cutoff: cutoff * (1 - distance * .25),
    });
  };
}

export function createSoundEvents(cues: readonly NewYearCue[], seed: number) {
  const events: SoundEvent[] = [];
  for (const cue of cues) {
    const profile = profiles[cue.kind];
    const add = forShell(seed * 991 + cue.id * 43, cue.x, events);
    add("launch", cue.launch, profile.launch, 8200, (cue.burst - cue.launch) / 1000, true);
    if ("whistle" in profile) add("whistle", cue.launch + 160, profile.whistle, 7200, (cue.burst - cue.launch - 160) / 1000, true);
    add("explosion", cue.burst, profile.report * cue.size, profile.cutoff, cue.finale ? FINALE_REPORT_TAIL : undefined);
    if (cue.finale || cue.kind === "waterfall" || cue.size >= 1.025) {
      add("deep-boom", cue.burst, (cue.finale ? .66 : .51) * cue.size, 380);
    }
    // These offsets match the secondary stages of the rendered shells.
    if (cue.kind === "multi-stage") add("explosion", cue.burst + 410, .46, 6200, .95);
    if (cue.kind === "crackling") add("explosion", cue.burst + 630, .20, 9400, .46, true);
  }
  return events.sort((a, b) => a.time - b.time);
}

export function createTextSoundEvents(cue: FireworkTextCue, start: number, seed: number, still = false) {
  const events: SoundEvent[] = [];
  const launch = cue.startedAt - start;
  const finale = cue.text === FINALE_TEXT;
  const duration = cue.durationMs ?? TEXT_FIREWORK_MS;
  // The center of the text formation bursts first; its outer lanes follow.
  const ascent = still || cue.formedOnStart ? 0 : duration * textFireworkBurstProgress(0, .5);
  const add = forShell(cue.seed ?? seed, .5, events);
  if (ascent > 0) {
    add("launch", launch, .26, 8000, ascent / 1000, true);
    add("whistle", launch + ascent * .34, finale ? .16 : .12, 6700, ascent * .66 / 1000, true);
  }
  add("explosion", launch + ascent, finale ? .92 : .77, 7900, finale ? FINALE_REPORT_TAIL : undefined);
  if (finale) add("deep-boom", launch + ascent, .70, 380);
  return events;
}

export function createClassicSoundEvents(durationMs: number, interval: number, ascent: number) {
  const events: SoundEvent[] = [];
  for (let start = 0, index = 0; start < durationMs; start += interval, index++) {
    const x = .5 + (fireworkRandom(index + 5) - .5) * .71;
    const add = forShell(415 + index * 43, x, events);
    add("launch", start, .19, 7800, ascent / 1000, true);
    if (start + ascent < durationMs) add("explosion", start + ascent, .65, 7400, 1.4);
  }
  return events;
}
