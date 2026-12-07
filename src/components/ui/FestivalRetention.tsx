"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { FESTIVAL_CREATION_END_MS, FESTIVAL_DATA_END_MS, festivalPhase, retentionEnglish, retentionThai, expiredDraftPrefixes, wishLockDatabase, type FestivalPhase } from "@/lib/festivalLifecycle";
import { readFestivalClock, syncFestivalClock } from "@/lib/client/festivalClock";

const FestivalPhaseContext = createContext<FestivalPhase>("active");

export function useFestivalPhase() {
  return useContext(FestivalPhaseContext);
}

export function ExpiredFestival() {
  return <main className="mx-auto grid min-h-[85svh] max-w-2xl content-center gap-5 px-6 text-center">
    <h1 className="font-display text-4xl text-[var(--action)] sm:text-6xl">Christmas &amp; Happy New Year 2027</h1>
    <p className="text-xl">ขอบคุณที่ร่วมฉลองกับเรา</p>
    <p lang="en">Thank you for celebrating with us.</p>
    <p className="text-sm text-[var(--muted)]">กิจกรรมและภาพที่อัปโหลดหมดอายุเมื่อวันที่ 9 มกราคม 2570 เวลา 00:00 น. ตามเวลาไทย</p>
    <p lang="en" className="text-sm text-[var(--muted)]">Activity content and uploaded photos expired January 9, 2027 at 00:00 Thailand time (UTC+7).</p>
    <div className="flex flex-wrap justify-center gap-2">
      <Link href="/countdown/bangkok" className="festival-button festival-button-primary px-4">ชมพลุย้อนหลัง · Replay fireworks</Link>
      <Link href="/locations" className="festival-button festival-button-secondary px-4">ชมสถานที่ · Explore locations</Link>
    </div>
  </main>;
}

function clearExpiredLocalData() {
  for (const getStore of [() => localStorage, () => sessionStorage]) {
    try {
      const storage = getStore();
      for (const key of Object.keys(storage)) {
        if (expiredDraftPrefixes.some(prefix => key.startsWith(prefix))) storage.removeItem(key);
      }
    } catch { /* Storage may be unavailable. */ }
  }
  if (typeof indexedDB !== "undefined") indexedDB.deleteDatabase(wishLockDatabase);
}

export function FestivalRetention({ initialNow, children }: { initialNow: number; children: ReactNode }) {
  const pathname = usePathname();
  const [now, setNow] = useState(initialNow);
  const phase = festivalPhase(now);

  useEffect(() => {
    const mark = performance.now();
    const update = () => setNow(Math.max(initialNow, readFestivalClock() || initialNow + performance.now() - mark));
    const refresh = () => { void syncFestivalClock().then(update, update); };
    if (festivalPhase(initialNow) !== "active") refresh();
    const timer = window.setInterval(() => {
      const time = readFestivalClock() || initialNow + performance.now() - mark;
      if (time >= FESTIVAL_CREATION_END_MS) update();
    }, 1000);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("online", refresh);
    function resume() {
      if (!document.hidden) refresh();
    }
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [initialNow]);

  useEffect(() => {
    if (phase === "expired") clearExpiredLocalData();
  }, [phase, pathname]);

  const workshop = /^\/(letters|globes|gifts)\/new\/?$/.test(pathname);
  const activity = /^\/(letters|globes|gifts|scene|community)(\/|$)/.test(pathname);
  const expiredPage = phase === "expired" && (activity || pathname === "/");
  const remaining = Math.max(0, Math.ceil((FESTIVAL_DATA_END_MS - now) / 1000));
  const timeLeft = [Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60]
    .map(unit => String(unit).padStart(2, "0")).join(":");

  return <FestivalPhaseContext.Provider value={phase}>
    {expiredPage ? <ExpiredFestival /> : <>
      {activity && <aside className="mx-auto max-w-5xl px-4 py-2 text-xs leading-relaxed text-[var(--muted)]" aria-label="อายุข้อมูล · Data retention">
        {phase === "retention" && <p className="font-semibold text-[var(--action)]">
          อ่านได้อย่างเดียว · Read-only · {Math.floor(remaining / 86400)} วัน / days {timeLeft} · 9 ม.ค. 2570 / Jan 9, 2027, 00:00 UTC+7
        </p>}
        <p>{retentionThai}</p>
        <p lang="en">{retentionEnglish}</p>
      </aside>}
      {phase === "retention" && workshop ? <main className="mx-auto grid max-w-xl gap-4 p-8">
        <h1 className="text-2xl">ปิดการสร้างกิจกรรมแล้ว · Creation has closed</h1>
        <Link className="festival-button festival-button-secondary w-fit px-4" href={pathname.replace(/new\/?$/, "mine")}>จัดการกิจกรรมเดิม · Manage existing content</Link>
      </main> : children}
    </>}
  </FestivalPhaseContext.Provider>;
}
