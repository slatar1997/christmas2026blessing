"use client";

import { useEffect } from "react";
import { beginFireworkShow, playFireworkBurst, preloadFireworkBurst, wakeFireworkAudio } from "./fireworkAudio";
import { FIREWORK_ASCENT_MS, FIREWORK_CUE_INTERVAL_MS } from "./fireworkTiming";

export function useFireworksAudio(startedAt: number | null, durationMs: number) {
  useEffect(() => {
    if (startedAt === null) return;
    const end = startedAt + durationMs;
    if (Date.now() >= end) return;

    const endShow = beginFireworkShow();
    wakeFireworkAudio();
    preloadFireworkBurst();
    const bursts = new Set<AudioBufferSourceNode>();
    let closed = false;
    let timer = 0;

    function finish() {
      if (closed) return;
      closed = true;
      window.clearTimeout(timer);
      for (const burst of bursts) burst.stop();
      bursts.clear();
      endShow();
    }

    const first = startedAt + FIREWORK_ASCENT_MS;

    function schedule() {
      if (closed) return;
      const cue = first + Math.max(0, Math.ceil((Date.now() - first) / FIREWORK_CUE_INTERVAL_MS)) * FIREWORK_CUE_INTERVAL_MS;
      const next = Math.min(cue, end);
      timer = window.setTimeout(() => {
        const now = Date.now();
        if (now >= end) {
          finish();
          return;
        }
        if (now - cue < 110 && cue < end) {
          const burst = playFireworkBurst();
          if (burst) {
            bursts.add(burst);
            burst.onended = () => bursts.delete(burst);
          }
        }
        timer = window.setTimeout(schedule, Math.max(1, cue + 1 - Date.now()));
      }, Math.max(0, next - Date.now()));
    }

    schedule();
    return finish;
  }, [startedAt, durationMs]);
}