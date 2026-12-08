"use client";

import { useEffect, useState } from "react";
import { readFestivalClock, syncFestivalClock } from "@/lib/client/festivalClock";
import { FIREWORKS_DURATION_MS, NEW_YEAR_2027_MS } from "@/lib/server/time";

export const readNewYearClock = readFestivalClock;

export function useNewYearClock(initialNow: number, precise = false, preciseUntil = 0) {
  const [state, setState] = useState({ now: initialNow, confirmed: false });

  useEffect(() => {
    const mark = performance.now();
    let stopped = false;
    let refresh = 0;
    let failures = 0;
    let syncing = false;

    function tick() {
      if (document.hidden) return;
      const clock = readFestivalClock();
      const now = clock || initialNow + performance.now() - mark;
      const confirmed = clock !== 0;
      const urgent = now >= NEW_YEAR_2027_MS - 10_500 && now <= NEW_YEAR_2027_MS + FIREWORKS_DURATION_MS + 250;
      setState(previous => previous.confirmed === confirmed && !precise && now > preciseUntil && !urgent &&
        Math.floor(previous.now / 1000) === Math.floor(now / 1000) ? previous : { now, confirmed });
    }

    async function sync(maxAge = 2500) {
      if (document.hidden || stopped || syncing) return;
      syncing = true;
      window.clearTimeout(refresh);
      try {
        await syncFestivalClock(maxAge);
        failures = 0;
      } catch {
        failures++;
      }
      syncing = false;
      if (stopped) return;
      tick();
      // Spread refreshes across clients. Back off during temporary service outages.
      const delay = failures ? Math.min(60_000, 2500 * 2 ** Math.min(failures, 5)) : 75_000;
      refresh = window.setTimeout(() => void sync(), delay + Math.random() * (failures ? 2500 : 35_000));
    }

    const resume = () => { tick(); void sync(); };
    tick();
    void sync(30_000);
    const display = window.setInterval(tick, 80);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      stopped = true;
      window.clearInterval(display);
      window.clearTimeout(refresh);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [initialNow, precise, preciseUntil]);

  return state;
}
