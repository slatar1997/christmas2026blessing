"use client";

import { ShareButton } from "@/components/ui/ShareButton";
import { ModalDialog } from "@/components/ui/ModalDialog";

import dynamic from "next/dynamic";
import Link from "next/link";
import { countdownHref, countdownLocationsHref } from "./countdownNavigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Sparkles, Square, Users } from "lucide-react";
import { connectSceneRealtime, type SceneRealtimeConnection } from "@/lib/client/realtime";

import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { useFireworksAudio } from "./useFireworksAudio";
import { FIREWORKS_DURATION_MS, NEW_YEAR_2027_MS } from "@/lib/server/time";
import { GREETING_DURATION_MS, MESSAGE_DURATION_MS, LIVE_GREETING_OFFSET_MS, MAX_FIREWORK_TEXT, PREVIEW_GREETING_OFFSET_MS, PREVIEW_MESSAGE_OFFSET_MS, readFireworkText, type FireworkTextCue } from "./fireworkTextCues";

import { BASE_FONT_SIZE, layoutFireworkText } from "./fireworkTextLayout";

const FireworksStage = dynamic(() => import("./FireworksStage"), { ssr: false });

export function FireworksShow({
  locationId,
  locationName,
  initialNowMs,
  initialRoom,
  initialPreview,
  initialMessage,
  children,
}: {
  locationId: string;
  locationName: string;
  initialNowMs: number;
  initialRoom?: string;
  initialPreview: number | null;
  initialMessage: string;
  children: ReactNode;
}) {
  const realtimeRef = useRef<SceneRealtimeConnection | null>(null);
  const [now, setNow] = useState(initialNowMs);
  const [clockOffset, setClockOffset] = useState(0);
  const [previewStart, setPreviewStart] = useState(initialPreview);
  const [draftMessage, setDraftMessage] = useState(initialMessage);
  const [previewMessage, setPreviewMessage] = useState(initialMessage);
  const [draftLines, setDraftLines] = useState<string[]>([]);
  const [tooManyLines, setTooManyLines] = useState(false);
  useEffect(() => {
    let active = true;
    const value = readFireworkText(draftMessage);
    const canvas = document.createElement("canvas").getContext("2d");
    if (canvas) {
      const font = '700 ' + BASE_FONT_SIZE + 'px "Noto Sans Thai"';
      const update = () => {
        if (!active) return;
        canvas.font = font;
        setDraftLines(value ? layoutFireworkText(value, canvas).lines : []);
      };
      update();
      void document.fonts.load(font).then(update, update);
    }
    return () => { active = false; };
  }, [draftMessage]);
  const systemReduced = useReducedMotion();
  const [lessMotion, setLessMotion] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [inviteUrl, setInviteUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const inviteInput = useRef<HTMLInputElement>(null);
  const reduced = systemReduced || lessMotion;
  const live = now >= NEW_YEAR_2027_MS && now < NEW_YEAR_2027_MS + FIREWORKS_DURATION_MS;
  const previewing = previewStart !== null && now < previewStart + FIREWORKS_DURATION_MS;
  const showStart = live ? NEW_YEAR_2027_MS : previewing ? previewStart : null;
  const localShowStart = showStart === null ? null : showStart - clockOffset;
  useFireworksAudio(localShowStart, FIREWORKS_DURATION_MS);
  const textCues = useMemo<FireworkTextCue[]>(() => {
    if (localShowStart === null) return [];
    const greeting = { text: "Happy New Year 2027", color: "#ffca74", durationMs: GREETING_DURATION_MS,
      startedAt: localShowStart + (live || !previewMessage ? LIVE_GREETING_OFFSET_MS : PREVIEW_GREETING_OFFSET_MS) };
    return !live && previewMessage ? [greeting, {
      text: previewMessage, color: "#ff9dc0", durationMs: MESSAGE_DURATION_MS, startedAt: localShowStart + PREVIEW_MESSAGE_OFFSET_MS,
    }] : [greeting];
  }, [localShowStart, live, previewMessage]);
  const textLighting = textCues.some(({ startedAt, durationMs = GREETING_DURATION_MS }) => {
    const age = now - clockOffset - startedAt;
    return age >= -800 && age < durationMs;
  });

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
  const [roomCode, setRoomCode] = useState(initialRoom ?? "main");

  useEffect(() => {
    const rt = connectSceneRealtime(`countdown:${locationId}:${roomCode}`, locationId, {
      onOnlineCount: (c) => setOnlineCount(c),
      onFireworkBurst: ({ startedAt, message }) => {
        const current = Date.now() + clockOffset;
        const started = typeof startedAt === "number" && Number.isFinite(startedAt) &&
          startedAt <= current + 2000 && current - startedAt < FIREWORKS_DURATION_MS ? startedAt : current;
        setNow(current);
        setPreviewStart(started);
        setPreviewMessage(readFireworkText(message));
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
    const message = readFireworkText(draftMessage);
    setNow(started);
    setPreviewStart(started);
    setPreviewMessage(message);
    realtimeRef.current?.sendFireworkBurst(started, message);
  }

  function openInvite() {
    const code = roomCode === "main"
      ? Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, "0")).join("")
      : roomCode;
    const href = countdownHref(locationId, {
      room: code,
      previewStart: previewing ? previewStart : undefined,
      message: previewing ? previewMessage : undefined,
    });
    if (roomCode === "main") {
      setRoomCode(code);
      window.history.replaceState(null, "", href);
    }
    setCopied(false);
    setInviteUrl(new URL(href, window.location.origin).href);
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
    } catch {
      inviteInput.current?.focus();
      inviteInput.current?.select();
    }
  }

  return (
    <>
      <span className="pointer-events-none absolute left-3 top-3 z-[2] rounded-full bg-black/55 px-3 py-1.5 text-sm font-semibold text-white sm:left-5 sm:top-5">
        {locationName}
      </span>
      {localShowStart !== null && !reduced && (
        <div className="pointer-events-none absolute inset-0 z-[1]" data-countdown-sky>
          <div aria-hidden="true" data-firework-contrast
            className="absolute inset-0 transition-opacity duration-500"
            style={{
              background: "radial-gradient(ellipse 76% 49% at 50% 28%, #050917c9 0%, #050917a1 51%, transparent 100%)",
              opacity: textLighting ? 1 : 0,
            }} />
          <FireworksStage startedAt={localShowStart} overScene textCues={textCues} />
        </div>
      )}

      <div className="relative z-10 mb-2 flex w-full max-w-2xl justify-end">
        <button type="button" aria-expanded={panelOpen} aria-controls="countdown-panel"
          aria-label={panelOpen ? "พับแผงเคาท์ดาวน์" : "กางแผงเคาท์ดาวน์"}
          onClick={() => setPanelOpen((open) => !open)}
          className="inline-flex size-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--night)]/90 text-[var(--text)] shadow-lg hover:border-[var(--action)]">
          {panelOpen ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
        </button>
      </div>
      <div id="countdown-panel" hidden={!panelOpen}
        className="relative z-10 w-full max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--panel)]/90 p-4 shadow-2xl backdrop-blur-sm sm:p-6">
        {children}
        <div className="mt-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--night)]/70 px-3 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--success)]">
              <Users className="h-4 w-4" aria-hidden="true" />
              อยู่ในห้องเคาท์ดาวน์เดียวกัน: {onlineCount} คน
            </span>
            <button type="button" onClick={openInvite}
              className="min-h-11 rounded-lg border border-[var(--border)] bg-[var(--raised)] px-3 text-sm font-semibold">
              ชวนเพื่อนเคาท์ดาวน์ด้วยกัน
            </button>
          </div>
          {!previewing && now >= NEW_YEAR_2027_MS + FIREWORKS_DURATION_MS && (
            <p className="text-sm text-[var(--muted)]">โชว์พลุปีใหม่จบแล้ว</p>
          )}
          {!live && <label className="grid gap-1 text-xs font-semibold text-[var(--text)]">
            ข้อความบนฟ้า
            <textarea rows={3} maxLength={MAX_FIREWORK_TEXT} value={draftMessage} aria-describedby="firework-line-help"
              onChange={(event) => {
                const value = event.currentTarget.value;
                const exceeds = value.split("\n").length > 3;
                setTooManyLines(exceeds);
                if (!exceeds) setDraftMessage(value);
              }} placeholder="พิมพ์ชื่อ แล้วกด Enter เพื่อเขียนคำอวยพร"
              className="min-h-11 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--night)] px-3 py-2 text-sm font-normal" />
            <span id="firework-line-help" aria-live="polite">{tooManyLines ? "จัดได้สูงสุด 3 บรรทัด" : "กด Enter เพื่อขึ้นบรรทัดใหม่ (สูงสุด 3 บรรทัด)"}</span>
          </label>}
          {!live && draftLines.length > 0 && (
            <div className="rounded-xl bg-[var(--night)] px-3 py-2 text-center" aria-label="ตัวอย่างการจัดบรรทัดพลุ">
              <p className="mb-1 text-xs text-[var(--muted)]">ตัวอย่างการจัดบรรทัด</p>
              {draftLines.map((line, index) => (
                <p key={index} className="break-words text-sm font-bold text-[#ff9dc0]">{line}</p>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {!live && <button type="button" onClick={startPreview}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--action)] px-3 text-xs font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {draftMessage.trim() ? "จุดพลุข้อความ" : previewing ? "จุดพลุฉลองพร้อมเพื่อน" : "จุดพลุ / ทดสอบโชว์ปีใหม่ 2027 พร้อมกัน"}
            </button>}
            {previewing && !live && <button type="button" onClick={() => setPreviewStart(null)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--night)]/90 px-3 text-xs font-bold text-[var(--text)]">
              <Square className="h-3.5 w-3.5" aria-hidden="true" /> หยุดตัวอย่าง
            </button>}
            <Link href={countdownLocationsHref(locationId, { room: roomCode, previewStart: previewing ? previewStart : undefined,
              message: previewing ? previewMessage : undefined })}
              className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3.5 text-xs font-semibold hover:border-[var(--action)]">
              เปลี่ยนสถานที่
            </Link>
            <label className="flex min-h-11 items-center gap-2 px-1 text-xs text-[var(--muted)]">
              <input type="checkbox" checked={reduced} disabled={systemReduced} onChange={(event) => setLessMotion(event.target.checked)} />
              ลดเอฟเฟกต์พลุ
            </label>
          </div>
        </div>
      </div>
      {inviteUrl && (
        <ModalDialog aria-label="ลิงก์ชวนเพื่อนเคาท์ดาวน์" dismissOnBackdrop onDismiss={() => setInviteUrl("")}
          className="m-auto w-[calc(100%_-_2rem)] max-w-md rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 text-[var(--text)] backdrop:bg-black/60">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold">ชวนเพื่อนเคาท์ดาวน์ด้วยกัน</h2>
            <button type="button" onClick={() => setInviteUrl("")} className="min-h-11 px-2 text-sm">ปิด</button>
          </div>
          <p className="my-2 text-sm text-[var(--muted)]">เพื่อนเปิดลิงก์นี้เพื่อเข้าห้องเดียวกันที่{locationName}</p>
          {/^(https?:\/\/)(localhost|127\.0\.0\.1)([:/])/.test(inviteUrl) &&
            <p className="mb-2 text-xs text-[var(--muted)]">ลิงก์พรีวิวนี้ใช้บนเครื่องนี้ สำหรับชวนเพื่อนต่างเครื่องให้ใช้ลิงก์จากเว็บที่เปิดให้เข้าถึงได้</p>}
          <label className="grid gap-1.5 text-sm font-semibold">
            ลิงก์ชวนเข้าห้อง
            <input ref={inviteInput} type="url" readOnly value={inviteUrl}
              onFocus={(event) => event.currentTarget.select()}
              className="min-h-11 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--night)] px-3 py-2 text-sm font-normal" />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={copyInvite}
              className="min-h-11 rounded-lg bg-[var(--action)] px-3 text-sm font-bold text-[var(--action-ink)]">คัดลอกลิงก์</button>
            <ShareButton label="แชร์ลิงก์" url={inviteUrl} />
            {copied && <span role="status" className="text-sm text-[var(--success)]">คัดลอกแล้ว</span>}
          </div>
        </ModalDialog>
      )}
    </>
  );
}
