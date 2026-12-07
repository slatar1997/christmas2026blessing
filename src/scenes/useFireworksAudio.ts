"use client";

import { useEffect } from "react";
import { beginFireworkShow, playFireworkBurst, preloadFireworkBurst, wakeFireworkAudio } from "./fireworkAudio";
import { FIREWORK_ASCENT_MS, FIREWORK_CUE_INTERVAL_MS } from "./fireworkTiming";

export function useFireworksAudio(startedAt: number | null, durationMs: number, readClock = Date.now, shouldPlay?: (index: number) => boolean) {
  useEffect(() => {
    if (startedAt === null) return;
    const end = startedAt + durationMs;
    if (readClock() >= end) return;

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
      let index = Math.max(0, Math.ceil((readClock() - first) / FIREWORK_CUE_INTERVAL_MS));
      while (first + index * FIREWORK_CUE_INTERVAL_MS < end && shouldPlay && !shouldPlay(index)) index++;
      const cue = first + index * FIREWORK_CUE_INTERVAL_MS;
      const next = Math.min(cue, end);
      timer = window.setTimeout(() => {
        const now = readClock();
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
        timer = window.setTimeout(schedule, Math.max(1, cue + 1 - readClock()));
      }, Math.max(0, next - readClock()));
    }

    schedule();
    return finish;
  }, [startedAt, durationMs, readClock, shouldPlay]);
}