"use client";

import { ShareButton } from "@/components/ui/ShareButton";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Sparkles, Square, Users } from "lucide-react";
import { connectSceneRealtime, type SceneRealtimeConnection } from "@/lib/client/realtime";

import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { useFireworksAudio } from "./useFireworksAudio";
import { FIREWORKS_DURATION_MS, NEW_YEAR_2027_MS } from "@/lib/server/time";

const FireworksStage = dynamic(() => import("./FireworksStage"), { ssr: false });

export function FireworksShow({
  locationId,
  locationName,
  initialNowMs,
}: {
  locationId: string;
  locationName: string;
  initialNowMs: number;
}) {
  const realtimeRef = useRef<SceneRealtimeConnection | null>(null);
  const [now, setNow] = useState(initialNowMs);
  const [clockOffset, setClockOffset] = useState(0);
  const [previewStart, setPreviewStart] = useState<number | null>(null);
  const systemReduced = useReducedMotion();
  const [lessMotion, setLessMotion] = useState(false);
  const reduced = systemReduced || lessMotion;
  const live = now >= NEW_YEAR_2027_MS && now < NEW_YEAR_2027_MS + FIREWORKS_DURATION_MS;
  const previewing = previewStart !== null && now < previewStart + FIREWORKS_DURATION_MS;
  const showStart = live ? NEW_YEAR_2027_MS : previewing ? previewStart : null;
  useFireworksAudio(showStart === null ? null : showStart - clockOffset);
  const elapsed = showStart === null ? 0 : Math.max(0, Math.floor((now - showStart) / 1000));

  useEffect(() => {
    const start = performance.now();
    let offset = initialNowMs - Date.now();
    const tick = () => setNow(Math.floor((Date.now() + offset) / 1000) * 1000);
    let syncing = false;
    const sync = async () => {
      if (syncing) return;
      syncing = true;
      const sent = performance.now();
      try {
        const response = await fetch("/api/time", { cache: "no-store", signal: abort.signal });
        const data = await response.json();
        if (!response.ok || typeof data.nowMs !== "number" || abort.signal.aborted) return;
        offset = data.nowMs + (performance.now() - sent) / 2 - Date.now();
        setClockOffset(offset);
        tick();
      } catch {
        if (!abort.signal.aborted) setNow(initialNowMs + performance.now() - start);
      } finally {
        syncing = false;
      }
    };
    const abort = new AbortController();
    const resume = () => { if (!document.hidden) void sync(); };
    let last = Date.now();
    const timer = window.setInterval(() => {
      const wall = Date.now();
      if (wall - last > 5000) resume();
      last = wall;
      tick();
    }, 250);
    void sync();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      abort.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [initialNowMs]);

  const [onlineCount, setOnlineCount] = useState(1);
  const [roomCode, setRoomCode] = useState(() => {
    if (typeof window === "undefined") return "main";
    return new URLSearchParams(window.location.search).get("room")?.trim() || "main";
  });

  useEffect(() => {
    const rt = connectSceneRealtime(`countdown:${locationId}:${roomCode}`, locationId, {
      onOnlineCount: (c) => setOnlineCount(c),
      onFireworkBurst: () => {
        const started = Date.now() + clockOffset;
        setNow(started);
        setPreviewStart(started);
      },
    });
    realtimeRef.current = rt;
    return () => {
      rt.close();
      realtimeRef.current = null;
    };
  }, [locationId, roomCode, clockOffset]);

  function startPreview() {
    const started = Date.now() + clockOffset;
    setNow(started);
    setPreviewStart(started);
    realtimeRef.current?.sendFireworkBurst();
  }

  function resolveInvite() {
    const code = roomCode === "main" ? Math.random().toString(36).slice(2, 8) : roomCode;
    const url = `${window.location.origin}/countdown/${locationId}?room=${code}`;
    if (roomCode === "main") {
      setRoomCode(code);
      window.history.replaceState(null, "", `?room=${code}`);
    }
    return url;
  }

  return (
    <div className="mt-5 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--night)]/70 px-3.5 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--success)]">
          <Users className="h-4 w-4" aria-hidden="true" />
          อยู่ในห้องเคาท์ดาวน์เดียวกัน: {onlineCount} คน
        </span>
        <ShareButton label="ชวนเพื่อนเคาท์ดาวน์ด้วยกัน" resolveUrl={resolveInvite} />
      </div>

      <label className="flex min-h-11 w-fit items-center gap-2 text-xs text-[var(--muted)]">
        <input type="checkbox" checked={reduced} disabled={systemReduced} onChange={(event) => setLessMotion(event.target.checked)} />
        ลดเอฟเฟกต์พลุ
      </label>

      {!previewing && now >= NEW_YEAR_2027_MS + FIREWORKS_DURATION_MS && (
        <p className="text-sm text-[var(--muted)]">โชว์พลุปีใหม่จบแล้ว</p>
      )}

      {showStart !== null ? (
        <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-[var(--action)]/50 bg-[#081512]">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_48%_48%,#53355455,transparent_65%)]" />
          {!reduced && <FireworksStage startedAt={showStart - clockOffset} />}
          <div className="pointer-events-none absolute inset-x-0 top-4 text-center">
            <p
              lang="en"
              className="font-display text-3xl font-bold text-[var(--action)] drop-shadow-[0_0_20px_rgba(242,197,114,0.75)] sm:text-4xl"
            >
              Happy New Year 2027
            </p>
            <p className="text-xs text-[var(--text)]/90">
              {locationName} · วินาทีที่ {elapsed} / 120
            </p>
          </div>
          {!live && <div className="absolute bottom-3 left-3 right-3 flex justify-between gap-2">
            <button
              type="button"
              onClick={startPreview}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--action)] px-3.5 text-xs font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              จุดพลุฉลองพร้อมเพื่อน
            </button>
            <button
              type="button"
              onClick={() => setPreviewStart(null)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--night)]/90 px-3 text-xs font-bold text-[var(--text)] hover:border-[var(--action)]"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              หยุดตัวอย่าง
            </button>
          </div>}
        </div>
      ) : (
        <button
          type="button"
          onClick={startPreview}
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-[var(--action)]/70 bg-[var(--raised)] px-4 text-sm font-bold text-[var(--action)] hover:bg-[#2b4b3c]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>จุดพลุ / ทดสอบโชว์ปีใหม่ 2027 พร้อมกัน</span>
        </button>
      )}
    </div>
  );
}
