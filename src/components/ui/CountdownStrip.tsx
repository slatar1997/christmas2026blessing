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

export function CountdownStrip({ initialNowMs }: { initialNowMs: number }) {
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
      const monotonic = performance.now();
      const wall = Date.now();
      if (wall - lastWall > 5000 || Math.abs((wall - lastWall) - (monotonic - lastTick)) > 1500) void sync();
      lastWall = wall;
      lastTick = monotonic;
      setNowMs(base + monotonic - mark);
    }, 1000);
    void sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("online", sync);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("online", sync);
    };
  }, [initialNowMs]);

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
