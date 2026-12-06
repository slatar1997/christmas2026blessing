
export const SNOW_LEVELS = ["off", "low", "medium", "high"] as const;
export const EFFECT_QUALITIES = ["low", "medium", "high"] as const;
export const QUALITY_LEVELS = ["auto", ...EFFECT_QUALITIES] as const;

export type SnowIntensity = typeof SNOW_LEVELS[number];
export type EffectQuality = typeof EFFECT_QUALITIES[number];
export type SceneQuality = typeof QUALITY_LEVELS[number];

export interface ScenePreferences {
  snow: SnowIntensity;
  quality: SceneQuality;
  lights: boolean;
  sparkles: boolean;
}

export const DEFAULT_SCENE_PREFERENCES: ScenePreferences = {
  snow: "medium", quality: "auto", lights: true, sparkles: true,
};

export const SCENE_PREFERENCE_KEY = "christmas2027-scene-preferences-v1";

export const SNOW_BUDGET: Record<EffectQuality, Record<SnowIntensity, number>> = {
  low: { off: 0, low: 6, medium: 12, high: 20 },
  medium: { off: 0, low: 10, medium: 24, high: 38 },
  high: { off: 0, low: 12, medium: 36, high: 60 },
};

export function readScenePreferences(raw: string | null): ScenePreferences {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (!value || typeof value !== "object" || Array.isArray(value)) return DEFAULT_SCENE_PREFERENCES;
    const input = value as Partial<ScenePreferences>;
    return {
      snow: input.snow && SNOW_LEVELS.includes(input.snow) ? input.snow : DEFAULT_SCENE_PREFERENCES.snow,
      quality: input.quality && QUALITY_LEVELS.includes(input.quality) ? input.quality : DEFAULT_SCENE_PREFERENCES.quality,
      lights: typeof input.lights === "boolean" ? input.lights : DEFAULT_SCENE_PREFERENCES.lights,
      sparkles: typeof input.sparkles === "boolean" ? input.sparkles : DEFAULT_SCENE_PREFERENCES.sparkles,
    };
  } catch {
    return DEFAULT_SCENE_PREFERENCES;
  }
}

export interface AutoQualityState {
  quality: EffectQuality;
  slow: number;
  fast: number;
  changedAt: number;
}

export const INITIAL_AUTO_QUALITY: AutoQualityState = { quality: "high", slow: 0, fast: 0, changedAt: -Infinity };

export function nextAutoQuality(state: AutoQualityState, p75Ms: number, now: number): AutoQualityState {
  const slow = p75Ms > 25 ? state.slow + 1 : 0;
  const fast = p75Ms < 19 ? state.fast + 1 : 0;
  const index = EFFECT_QUALITIES.indexOf(state.quality);
  if (now - state.changedAt >= 24000) {
    if (slow >= 2 && index > 0) return { quality: EFFECT_QUALITIES[index - 1], slow: 0, fast: 0, changedAt: now };
    if (fast >= 3 && index < 2) return { quality: EFFECT_QUALITIES[index + 1], slow: 0, fast: 0, changedAt: now };
  }
  return { ...state, slow: Math.min(2, slow), fast: Math.min(3, fast) };
}

