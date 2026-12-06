"use client";

import { useEffect, useState } from "react";
import { CHRISTMAS_2026_MS, NEW_YEAR_2027_MS } from "@/lib/server/time";

function formatRemaining(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  if (diff === 0) return "ถึงกำหนดแล้ว";
  const days = Math.floor(diff / 86400);
  const rem = diff % 86400;
  const hh = String(Math.floor(rem / 3600)).padStart(2, "0");
  const mm = String(Math.floor((rem % 3600) / 60)).padStart(2, "0");
  const ss = String(rem % 60).padStart(2, "0");
  return `${days} วัน ${hh}:${mm}:${ss}`;
}

export function CountdownStrip({ initialNowMs, presentation = "compact" }: { initialNowMs: number; presentation?: "compact" | "cards" }) {
  const [nowMs, setNowMs] = useState(initialNowMs);
  const [syncFailed, setSyncFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let base = initialNowMs;
    let mark = performance.now();
    let lastWall = Date.now();
    let lastTick = mark;
    let syncing = false;
    async function sync() {
      if (syncing || document.hidden) return;
      syncing = true;
      const sent = performance.now();
      try {
        const response = await fetch("/api/time", { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok || !Number.isFinite(data.nowMs)) throw new Error("Invalid server time");
        if (controller.signal.aborted) return;
        mark = performance.now();
        base = data.nowMs + (mark - sent) / 2;
        setNowMs(base);
        setSyncFailed(false);
      } catch {
        if (!controller.signal.aborted) setSyncFailed(true);
      } finally {
        syncing = false;
      }
    }
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const monotonic = performance.now();
      const wall = Date.now();
      if (wall - lastWall > 5000 || Math.abs((wall - lastWall) - (monotonic - lastTick)) > 1500) void sync();
      lastWall = wall;
      lastTick = monotonic;
      setNowMs(base + monotonic - mark);
    }, 1000);
    void sync();
    function restoreTime() {
      if (document.hidden) return;
      setNowMs(base + performance.now() - mark);
      void sync();
    }
    document.addEventListener("visibilitychange", restoreTime);
    window.addEventListener("online", sync);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", restoreTime);
      window.removeEventListener("online", sync);
    };
  }, [initialNowMs]);

  if (presentation === "cards") {
    const targets = [
      { name: "คริสต์มาส", time: CHRISTMAS_2026_MS, message: "สุขสันต์วันคริสต์มาส" },
      { name: "ปีใหม่", time: NEW_YEAR_2027_MS, message: "สวัสดีปีใหม่ 2027" },
    ];
    const units = ["วัน", "ชั่วโมง", "นาที", "วินาที"];

    return (
      <section aria-label="นับถอยหลังตามเวลาไทย" className="grid w-full max-w-xl grid-cols-2 gap-2 sm:gap-3">
        {targets.map(({ name, time, message }) => {
          const remaining = Math.max(0, Math.ceil((time - nowMs) / 1000));
          const values = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60];
          return (
            <div key={name} className="festival-glass min-w-0 px-1 py-2 sm:px-3 sm:py-3">
              <h2 className="text-sm font-bold text-[var(--action)]">{name}</h2>
              {remaining === 0 ? (
                <p className="grid min-h-11 place-items-center text-xs font-semibold sm:text-sm">{message}</p>
              ) : (
                <dl className="mt-1 grid grid-cols-4">
                  {units.map((unit, index) => (
                    <div key={unit} className="flex min-w-0 flex-col-reverse">
                      <dt className="text-[0.625rem] leading-snug text-[var(--muted)] sm:text-xs">{unit}</dt>
                      <dd className="text-base font-bold leading-tight tabular-nums sm:text-2xl">{String(values[index]).padStart(2, "0")}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          );
        })}
        {syncFailed && <p role="status" className="col-span-2 text-xs">กำลังใช้เวลาที่ซิงก์ไว้จากเซิร์ฟเวอร์</p>}
      </section>
    );
  }



  return (
    <div
      className="flex flex-wrap gap-x-7 gap-y-2"
      aria-label="นับถอยหลังตามเวลาไทย"
    >
      {syncFailed && <p role="status" className="w-full text-xs">ยังยืนยันเวลาจากเซิร์ฟเวอร์ไม่ได้ กำลังใช้เวลาที่ซิงก์ไว้</p>}
      <div className="flex flex-col">
        <span className="text-xs text-[var(--muted)]">คริสต์มาส (25 ธ.ค. 2026)</span>
        <strong className="text-sm font-bold tabular-nums text-[var(--text)]">
          {formatRemaining(CHRISTMAS_2026_MS, nowMs)}
        </strong>
      </div>
      <div className="flex flex-col">
        <span className="text-xs text-[var(--muted)]">ปีใหม่ (1 ม.ค. 2027)</span>
        <strong className="text-sm font-bold tabular-nums text-[var(--text)]">
          {formatRemaining(NEW_YEAR_2027_MS, nowMs)}
        </strong>
      </div>
    </div>
  );
}
