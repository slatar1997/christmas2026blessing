import { TEXT_FIREWORK_MS, type FireworkTextCue } from "./fireworkTextCues";

export const FIREWORK_TYPES = [
  "chrysanthemum", "peony", "willow", "ring", "palm",
  "crackling", "strobe", "waterfall", "multi-stage",
] as const;

type FireworkType = typeof FIREWORK_TYPES[number];
const COLORS = ["#ffc569", "#e9f4ff", "#ff556a", "#6faaff", "#66e89e", "#bb90ff"] as const;
export const FINALE_START_MS = 98_000;

export type NewYearCue = {
  id: number;
  kind: FireworkType;
  launch: number;
  burst: number;
  x: number;
  height: number;
  drift: number;
  size: number;
  color: typeof COLORS[number];
  secondColor: typeof COLORS[number];
  finale: boolean;
};

export function fireworkRandom(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function createNewYearCues(seed: number) {
  const cues: NewYearCue[] = [];
  function add(burst: number, lane?: number, type?: FireworkType) {
    const id = cues.length;
    const random = (offset: number) => fireworkRandom(seed * 991 + id * 23 + offset);
    const finale = burst >= FINALE_START_MS;
    const kind = type ?? FIREWORK_TYPES[(id + seed) % FIREWORK_TYPES.length];
    const gold = kind === "willow" || kind === "waterfall";
    cues.push({
      id, burst, launch: burst - (850 + Math.round(random(1) * 360)), kind,
      x: lane ?? .19 + random(3) * .62,
      height: .38 + random(4) * .24,
      drift: (random(5) - .5) * .13,
      size: (.72 + random(6) * .37) * (finale ? 1.12 : 1),
      color: gold ? COLORS[0] : COLORS[Math.floor(random(7) * COLORS.length)],
      secondColor: gold ? COLORS[1] : COLORS[(id + seed + 2) % COLORS.length],
      finale,
    });
  }
  for (let time = 1300; time < 12_000; time += 2400) add(time);
  for (let time = 12_300; time < 31_000; time += 1680) add(time);
  for (let time = 31_200; time < FINALE_START_MS; time += 1380) {
    add(time);
    if (cues.length % 6 === 0) add(time + 280, .5 - (cues.at(-1)!.x - .5));
  }
  for (let time = FINALE_START_MS; time < 115_800; time += 1620) {
    add(time, .24);
    add(time + 180, .76);
    add(time + 400, .5, time % 2 ? "strobe" : "crackling");
  }
  add(115_850, .5, "multi-stage");
  add(116_400, .26, "waterfall");
  add(116_400, .74, "waterfall");
  return cues.sort((a, b) => a.launch - b.launch || a.id - b.id);
}

export function outsideTextSlots(cues: readonly NewYearCue[], textCues: readonly FireworkTextCue[], start: number) {
  const intervals = textCues.map(cue => {
    const from = cue.startedAt - start;
    return [from, from + (cue.durationMs ?? TEXT_FIREWORK_MS)];
  });
  return cues.filter(cue => intervals.every(([from, to]) => cue.burst < from || cue.launch >= to));
}

export function newYearLighting(cues: readonly NewYearCue[], elapsed: number) {
  let intensity = 0;
  let dominant: NewYearCue | undefined;
  let peak = 0;
  for (const cue of cues) {
    if (cue.launch > elapsed) break;
    const age = elapsed - cue.burst;
    const secondary = cue.kind === "multi-stage" && age >= 410 ? .55 * Math.exp(-(age - 410) / 165) : 0;
    if (age < 0 || age > 1100) continue;
    const flash = Math.exp(-age / 160) * cue.size + secondary;
    if (flash > peak) { peak = flash; dominant = cue; }
    intensity += flash;
  }
  return { intensity: Math.min(1, intensity), x: dominant?.x ?? .5, color: dominant?.color ?? COLORS[0] };
}
