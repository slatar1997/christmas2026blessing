"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const units = [
  [86400, Infinity, "วัน · Days"],
  [3600, 24, "ชม. · Hours"],
  [60, 60, "นาที · Minutes"],
  [1, 60, "วินาที · Seconds"],
] as const;

export function GiftCountdown({ token, openDay, nowMs }: { token: string; openDay: string; nowMs: number }) {
  const router = useRouter();
  const target = Date.parse(openDay + "T00:00:00+07:00");
  const [remaining, setRemaining] = useState(Math.max(0, target - nowMs));
  const [problem, setProblem] = useState(false);

  useEffect(() => {
    let serverTime = nowMs;
    let receivedAt = performance.now();
    let lastAttempt = -Infinity;
    let busy = false;
    const controller = new AbortController();

    async function sync() {
      if (busy || controller.signal.aborted || document.hidden) return;
      busy = true;
      lastAttempt = performance.now();
      try {
        const response = await fetch("/api/gifts/" + token + "?status=1", { cache: "no-store", signal: controller.signal });
        if (response.status === 404) { router.refresh(); return; }
        if (!response.ok) throw new Error("Gift status");
        const state = await response.json();
        if (controller.signal.aborted) return;
        if (!state.locked) router.refresh();
        serverTime = state.nowMs;
        receivedAt = performance.now();
        setRemaining(Math.max(0, target - serverTime));
        setProblem(false);
      } catch {
        if (!controller.signal.aborted) setProblem(true);
      } finally { busy = false; }
    }

    function tick() {
      const frame = performance.now();
      const left = Math.max(0, target - serverTime - (frame - receivedAt));
      setRemaining(left);
      if (frame - lastAttempt >= (left ? 30000 : 4000)) void sync();
    }
    const timer = window.setInterval(tick, 1000);
    const refresh = () => { if (!document.hidden) void sync(); };
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("online",refresh);
    void sync();
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange",refresh);
      window.removeEventListener("online",refresh);
    };
  }, [token,nowMs,target,router]);

  const seconds = Math.ceil(remaining / 1000);
  return <div className="mx-auto max-w-md space-y-3">
    <dl aria-label="เวลาที่เหลือ · Time remaining" className="grid grid-cols-4 gap-2">
      {units.map(([unit,cycle,label]) => {
        const value = Math.floor(seconds / unit) % cycle;
        return <div key={unit} className="rounded-lg border border-[var(--border)] bg-[var(--panel)] py-2">
          <dt className="text-[.65rem] text-[var(--muted)]">{label}</dt>
          <dd className="text-xl font-countdown tabular-nums text-[var(--action)]">{String(value).padStart(2,"0")}</dd>
        </div>;
      })}
    </dl>
    {problem ? <p role="status" className="text-sm text-[var(--error)]">กำลังเชื่อมต่อเวลาใหม่ · Reconnecting to server time</p> :
      remaining === 0 && <p role="status" className="text-sm text-[var(--muted)]">กำลังยืนยันเวลาเปิด · Confirming unlock</p>}
  </div>;
}
