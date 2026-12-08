"use client";

import { useEffect } from "react";
import { beginFireworkShow } from "./fireworkAudio";
import { createClassicSoundEvents, createTextSoundEvents } from "./fireworkSoundCues";
import type { FireworkTextCue } from "./fireworkTextCues";
import { FIREWORK_ASCENT_MS, FIREWORK_CUE_INTERVAL_MS } from "./fireworkTiming";
import { schedulePremiumAudio } from "./premiumFireworkAudio";

export function useFireworksAudio(cue: FireworkTextCue, duration: number, still: boolean) {
  useEffect(() => {
    const endShow = beginFireworkShow();
    const classic = still ? [] : createClassicSoundEvents(duration, FIREWORK_CUE_INTERVAL_MS, FIREWORK_ASCENT_MS);
    const events = [
      ...classic,
      ...createTextSoundEvents(cue, cue.startedAt, 2027, still),
    ].sort((a, b) => a.time - b.time);
    const stop = schedulePremiumAudio(events, () => Date.now() - cue.startedAt, true);
    return () => {
      stop?.();
      endShow();
    };
  }, [cue, duration, still]);
}
