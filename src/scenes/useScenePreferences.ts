
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_SCENE_PREFERENCES, INITIAL_AUTO_QUALITY, nextAutoQuality, readScenePreferences, SCENE_PREFERENCE_KEY,
  type ScenePreferences,
} from "./scenePreferences";

export function useScenePreferences() {
  const [preferences, setPreferences] = useState<ScenePreferences>(DEFAULT_SCENE_PREFERENCES);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [automatic, setAutomatic] = useState(INITIAL_AUTO_QUALITY.quality);
  const autoQuality = useRef(INITIAL_AUTO_QUALITY);

  useEffect(() => {
    let active = true;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateVisibility = () => setHidden(document.hidden);
    const updateMotion = () => setReducedMotion(media.matches);
    const onStorage = (event: StorageEvent) => {
      if (event.key === SCENE_PREFERENCE_KEY || event.key === null) setPreferences(readScenePreferences(event.newValue));
    };
    queueMicrotask(() => {
      if (!active) return;
      try { setPreferences(readScenePreferences(localStorage.getItem(SCENE_PREFERENCE_KEY))); } catch { /* Defaults work without storage. */ }
      updateVisibility();
      updateMotion();
    });
    document.addEventListener("visibilitychange", updateVisibility);
    media.addEventListener("change", updateMotion);
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", updateVisibility);
      media.removeEventListener("change", updateMotion);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (preferences.quality !== "auto" || hidden || reducedMotion ||
      (preferences.snow === "off" && !preferences.lights && !preferences.sparkles)) return;
    let raf = 0;
    let timer: number;
    function measure() {
      const frames: number[] = [];
      let first: number | undefined;
      let last: number | undefined;
      function tick(now: number) {
        if (document.hidden) return;
        first ??= now;
        if (last !== undefined) frames.push(now - last);
        last = now;
        if (now - first < 850) {
          raf = requestAnimationFrame(tick);
          return;
        }
        if (frames.length >= 8) {
          const sorted = frames.sort((a, b) => a - b);
          autoQuality.current = nextAutoQuality(autoQuality.current, sorted[Math.floor(sorted.length * .75)], now);
          setAutomatic(autoQuality.current.quality);
        }
        timer = window.setTimeout(measure, 11000);
      }
      raf = requestAnimationFrame(tick);
    }
    timer = window.setTimeout(measure, 2000);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      autoQuality.current = { ...autoQuality.current, slow: 0, fast: 0 };
    };
  }, [hidden, preferences.lights, preferences.quality, preferences.snow, preferences.sparkles, reducedMotion]);

  const save = useCallback((next: ScenePreferences) => {
    setPreferences(next);
    try { localStorage.setItem(SCENE_PREFERENCE_KEY, JSON.stringify(next)); } catch { /* Keep this visit's preferences in memory. */ }
  }, []);

  return {
    preferences, save, hidden, reducedMotion,
    quality: preferences.quality === "auto" ? automatic : preferences.quality,
  };
}

