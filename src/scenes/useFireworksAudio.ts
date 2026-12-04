"use client";

import { useEffect } from "react";
import { FIREWORK_ASCENT_MS, FIREWORK_AUDIO_EVENT, FIREWORK_CUE_INTERVAL_MS } from "./fireworkTiming";

export function useFireworksAudio(startedAt: number | null) {
  useEffect(() => {
    if (startedAt === null) return;
    let lastCue = -1;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const elapsed = Date.now() - startedAt - FIREWORK_ASCENT_MS;
      if (elapsed < 0) return;
      const cue = Math.floor(elapsed / FIREWORK_CUE_INTERVAL_MS);
      if (cue === lastCue || elapsed % FIREWORK_CUE_INTERVAL_MS > 100) return;
      lastCue = cue;
      window.dispatchEvent(new Event(FIREWORK_AUDIO_EVENT));
    }, 45);

    return () => window.clearInterval(timer);
  }, [startedAt]);
}
