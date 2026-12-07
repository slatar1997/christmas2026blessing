export const FIREWORK_CUE_INTERVAL_MS = 740;
export const FIREWORK_ASCENT_MS = 650;

export function sceneFireworkSeed(id: string) {
  return Array.from(id).reduce((seed, character) => (Math.imul(seed, 31) + character.charCodeAt(0)) >>> 0, 2027) % 1009;
}
