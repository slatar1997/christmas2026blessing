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
  const [offsetMs, setOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState(initialNowMs);

  useEffect(() => {
    let active = true;
    fetch("/api/time", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && typeof data.nowMs === "number") {
          setOffsetMs(data.nowMs - Date.now());
          setNowMs(data.nowMs);
        }
      })
      .catch(() => {});

    const timer = window.setInterval(() => {
      setNowMs(Date.now() + offsetMs);
    }, 1000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [offsetMs]);

  return (
    <div
      className="flex flex-wrap gap-x-7 gap-y-2"
      aria-label="นับถอยหลังตามเวลาไทย"
    >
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
