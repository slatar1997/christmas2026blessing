"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Maximize, Minimize, Sparkles, Volume2, VolumeX } from "lucide-react";
import { ShareButton } from "@/components/ui/ShareButton";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import type { SceneRealtimeConnection } from "@/lib/client/realtime";
import { FIREWORKS_DURATION_MS, NEW_YEAR_2027_MS } from "@/lib/server/time";
import { countdownHref, countdownLocationsHref } from "./countdownNavigation";
import { beginFireworkShow } from "./fireworkAudio";
import { createSoundEvents, enablePremiumAudio, schedulePremiumAudio, setPremiumVolume } from "./premiumFireworkAudio";
import { GREETING_DURATION_MS, MESSAGE_DURATION_MS, MAX_FIREWORK_TEXT, PREVIEW_MESSAGE_OFFSET_MS, readFireworkText } from "./fireworkTextCues";
import { sceneFireworkSeed } from "./fireworkTiming";
import { createNewYearCues } from "./newYearCues";
import { NightScene, type NightProfile, type NightVariants } from "./NightScene";
import { readNewYearClock, useNewYearClock } from "./useNewYearClock";

const FireworksStage = dynamic(() => import("./FireworksStage"), { ssr: false });
const AUDIO_PREFS = "festival.new-year.audio.v1";
const control = "festival-button festival-button-secondary min-h-11 gap-2 px-3 text-xs";

export function FireworksShow({ locationId, locationName, locationEnglish, initialNowMs, initialRoom, initialPreview, initialMessage, variants, profiles }: {
  locationId: string;
  locationName: string;
  locationEnglish: string;
  initialNowMs: number;
  initialRoom?: string;
  initialPreview: number | null;
  initialMessage: string;
  variants: NightVariants;
  profiles: Record<string, NightProfile>;
}) {
  const { now, confirmed } = useNewYearClock(initialNowMs);
  const [previewStart, setPreviewStart] = useState(initialPreview);
  const [message, setMessage] = useState(initialMessage);
  const [previewMessage, setPreviewMessage] = useState(initialMessage);
  const [clean, setClean] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState(false);
  const [sound, setSound] = useState(false);
  const [volume, setVolume] = useState(75);
  const [lessMotion, setLessMotion] = useState(false);
  const systemReduced = useReducedMotion();
  const reduced = systemReduced || lessMotion;
  const root = useRef<HTMLDivElement>(null);
  const cleanToggle = useRef<HTMLButtonElement>(null);
  const legacyPreviewRoom = useRef<SceneRealtimeConnection | null>(null);

  const remaining = Math.max(0, Math.ceil((NEW_YEAR_2027_MS - now) / 1000));
  const live = confirmed && now >= NEW_YEAR_2027_MS && now < NEW_YEAR_2027_MS + FIREWORKS_DURATION_MS;
  const ended = now >= NEW_YEAR_2027_MS + FIREWORKS_DURATION_MS;
  const previewing = confirmed && previewStart !== null && now >= previewStart && now - previewStart < FIREWORKS_DURATION_MS;
  const startedAt = live ? NEW_YEAR_2027_MS : previewing ? previewStart : null;
  const age = startedAt === null ? 0 : now - startedAt;
  const seed = sceneFireworkSeed(locationId);
  const cues = useMemo(() => createNewYearCues(seed), [seed]);
  const audioEvents = useMemo(() => createSoundEvents(cues, seed), [cues, seed]);
  const audible = sound && volume > 0;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(AUDIO_PREFS) ?? "{}");
        if (typeof saved.sound === "boolean") setSound(saved.sound);
        if (Number.isFinite(saved.volume)) setVolume(Math.max(0, Math.min(100, saved.volume)));
      } catch { /* The default remains muted. */ }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!audible) return;
    const unlock = () => enablePremiumAudio(volume / 100);
    document.addEventListener("pointerup", unlock, { once: true });
    document.addEventListener("keydown", unlock, { once: true });
    return () => {
      document.removeEventListener("pointerup", unlock);
      document.removeEventListener("keydown", unlock);
    };
  }, [audible, volume]);

  useEffect(() => {
    setPremiumVolume(sound ? volume / 100 : 0);
  }, [sound, volume]);

  useEffect(() => {
    if (audible && startedAt !== null) return schedulePremiumAudio(audioEvents, () => readNewYearClock() - startedAt);
  }, [audioEvents, audible, startedAt]);

  useEffect(() => {
    if (startedAt !== null) return beginFireworkShow();
  }, [startedAt]);

  function updateAudio(enabled: boolean, level: number) {
    if (enabled && level > 0) enablePremiumAudio(level / 100);
    else setPremiumVolume(0);
    setSound(enabled);
    setVolume(level);
    try { localStorage.setItem(AUDIO_PREFS, JSON.stringify({ sound: enabled, volume: level })); }
    catch { /* Audio still works without storage. */ }
  }

  const textCues = useMemo(() => startedAt !== null && !live && previewMessage ? [{
    text: previewMessage, color: "#ffafd0", startedAt: startedAt + PREVIEW_MESSAGE_OFFSET_MS, durationMs: MESSAGE_DURATION_MS,
  }] : [], [startedAt, live, previewMessage]);

  useEffect(() => {
    if (!initialRoom || initialRoom === "main") return;
    let active = true;
    void import("@/lib/client/realtime").then(({ connectSceneRealtime }) => {
      if (!active) return;
      legacyPreviewRoom.current = connectSceneRealtime(`countdown:${locationId}:${initialRoom}`, locationId, {
        onFireworkBurst: ({ startedAt, message }) => {
          const current = readNewYearClock();
          if (typeof startedAt !== "number" || !Number.isFinite(startedAt) || startedAt > current + 2000 || current - startedAt >= FIREWORKS_DURATION_MS) return;
          setPreviewStart(startedAt);
          setPreviewMessage(readFireworkText(message));
        },
      });
    });
    return () => {
      active = false;
      legacyPreviewRoom.current?.close();
      legacyPreviewRoom.current = null;
    };
  }, [initialRoom, locationId]);

  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === root.current);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setClean(false);
    };
    document.addEventListener("fullscreenchange", update);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", update);
      window.removeEventListener("keydown", escape);
    };
  }, []);

  async function toggleFullscreen() {
    setFullscreenError(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (root.current?.requestFullscreen) await root.current.requestFullscreen();
      else setClean(true);
    } catch {
      setFullscreenError(true);
      setClean(true);
    }
    cleanToggle.current?.focus();
  }

  function startPreview() {
    const started = readNewYearClock();
    if (!started) return;
    const text = readFireworkText(message);
    setPreviewMessage(text);
    setPreviewStart(started);
    legacyPreviewRoom.current?.sendFireworkBurst(started, text);
  }

  const renderFireworks = useCallback((skyDepth: number) => startedAt !== null && !reduced
    ? <FireworksStage startedAt={startedAt} overScene sceneShow={{ cues, readClock: readNewYearClock, skyDepth }} textCues={textCues} />
    : null, [startedAt, reduced, cues, textCues]);

  const destination = countdownLocationsHref(locationId, {
    room: initialRoom,
    previewStart: !live && previewing ? previewStart : undefined,
    message: !live && previewing ? previewMessage : undefined,
  });
  const units = [
    [Math.floor(remaining / 86400), "วัน · Days"],
    [Math.floor(remaining / 3600) % 24, "ชม. · Hours"],
    [Math.floor(remaining / 60) % 60, "นาที · Minutes"],
    [remaining % 60, "วินาที · Seconds"],
  ] as const;

  return <div ref={root} className="flex min-h-dvh flex-col bg-[var(--night)] fullscreen:overflow-auto">
    {!clean && <SiteHeader title={`เคาท์ดาวน์ · ${locationName}`} countdownLocationId={locationId} />}
    <main className="relative isolate flex min-h-[calc(100svh-3.5rem)] flex-1 flex-col items-center justify-end overflow-hidden px-3 pb-4 pt-[max(13rem,38svh)] sm:px-6 sm:pb-7">
      <NightScene variants={variants} profiles={profiles} effectStart={reduced ? null : startedAt} cues={cues}>
        {renderFireworks}
      </NightScene>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071222e0] via-transparent to-transparent" aria-hidden="true" />
      <div className="absolute right-3 top-3 z-20 flex flex-wrap justify-end gap-2">
        <button ref={cleanToggle} type="button" className={control} aria-pressed={clean} onClick={() => setClean(!clean)}>
          {clean ? "แสดงเมนู · Show controls" : "ซ่อนเมนู · Hide controls"}
        </button>
        <button type="button" className={control} aria-pressed={fullscreen} onClick={toggleFullscreen}>
          {fullscreen ? <Minimize size={16} aria-hidden /> : <Maximize size={16} aria-hidden />}
          <span className="sr-only">{fullscreen ? "ออกจากเต็มจอ · Exit fullscreen" : "เต็มจอ · Fullscreen"}</span>
        </button>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-[17%] px-4 text-center" data-new-year-hero>
        {startedAt !== null && (live || reduced || age < GREETING_DURATION_MS) &&
          <p lang="en" className="font-display text-[clamp(2rem,7vw,5.5rem)] leading-none text-[#fff1ce] [text-shadow:0_2px_24px_#12233e,0_0_48px_#ce9a6670]">Happy New Year 2027</p>}
        {previewing && !live && <p role="status" className="mx-auto mt-3 w-fit rounded-full bg-[var(--night)]/90 px-3 py-1 text-xs text-[var(--action)]">
          {ended ? "เล่นย้อนหลัง · Replay" : "ตัวอย่างโชว์ · Preview"}
        </p>}
        {reduced && textCues.some(cue => now >= cue.startedAt && now < cue.startedAt + MESSAGE_DURATION_MS) &&
          <p className="mt-2 whitespace-pre-line text-lg text-[#fff1ce]">{previewMessage}</p>}
      </div>

      {(!clean || (remaining > 0 && remaining <= 10)) &&
      <section aria-label="เคาท์ดาวน์ปีใหม่ · New Year countdown" className="relative z-10 w-full max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--night)]/90 p-4 shadow-xl sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="font-display text-xl font-bold text-[var(--text)]">{locationName} <span lang="en" className="text-sm text-[var(--muted)]">· {locationEnglish}</span></h2>
          <p className="text-xs text-[var(--action)]">เวลาไทย · Bangkok (UTC+7)</p>
        </div>
        {remaining > 0 ? <dl data-countdown={remaining} className="mt-3 grid grid-cols-4 gap-1.5 text-center sm:gap-2">
          {units.map(([value, label]) => <div key={label} className="flex flex-col-reverse gap-1 rounded-lg bg-[var(--raised)] p-1.5 sm:p-2">
            <dt className="text-[.65rem] text-[var(--muted)]">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums text-[var(--action)] sm:text-3xl">{String(value).padStart(2, "0")}</dd>
          </div>)}
        </dl> : <p role="status" className="mt-2 text-sm text-[var(--action)]">
          {live ? "โชว์สดกำลังเล่น · Live celebration" : ended ? "โชว์สดจบแล้ว · Live show ended" : "กำลังยืนยันเวลา · Confirming time"}
        </p>}
        {remaining > 0 && remaining <= 10 && <p data-final-countdown className="mt-2 text-center text-lg text-[var(--action)]">นับถอยหลังครั้งสุดท้าย · Final countdown</p>}
        {!confirmed && <p role="status" className="mt-2 text-xs">กำลังยืนยันเวลาเซิร์ฟเวอร์ · Syncing server time</p>}
        {!clean && <>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {!live && <button type="button" className={control} disabled={!confirmed} onClick={previewing ? () => setPreviewStart(null) : startPreview}>
              <Sparkles size={15} aria-hidden />
              {previewing ? "หยุด · Stop" : ended ? "เล่นย้อนหลัง · Replay" : "ชมตัวอย่าง · Preview"}
            </button>}
            <button type="button" className={control} aria-pressed={sound} onClick={() => updateAudio(!sound, volume)}>
              {sound ? <Volume2 size={15} aria-hidden /> : <VolumeX size={15} aria-hidden />}
              เสียงพลุ · Fireworks sound
            </button>
            <Link className={control} href={destination}>เปลี่ยนสถานที่ · Locations</Link>
            <Link className={control} href={`/scene/${encodeURIComponent(locationId)}`}>ฉากคริสต์มาส · Christmas scene</Link>
            <ShareButton label="แชร์ · Share" url={countdownHref(locationId, {})} title="Happy New Year 2027" />
          </div>
          <div className="mt-2 flex flex-wrap items-start gap-x-4 text-xs text-[var(--muted)]">
            <label className="flex min-h-11 items-center gap-2">
              ระดับเสียงพลุ · Fireworks volume
              <input type="range" min={0} max={100} value={volume}
                onChange={event => updateAudio(sound, Number(event.currentTarget.value))}
                className="w-20 accent-[var(--action)]" />
            </label>
            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" checked={reduced} disabled={systemReduced} onChange={event => setLessMotion(event.currentTarget.checked)} />
              ลดเอฟเฟกต์ · Reduce effects
            </label>
            {!live && <details className="min-w-0 grow">
              <summary className="flex min-h-11 cursor-pointer items-center">ข้อความตัวอย่าง · Preview message</summary>
              <textarea className="w-full rounded-lg border border-[var(--border)] bg-[var(--night)] p-2" rows={3}
                maxLength={MAX_FIREWORK_TEXT} aria-label="ข้อความบนฟ้า · Message in the sky" value={message}
                onChange={event => setMessage(event.currentTarget.value.split("\n").slice(0, 3).join("\n"))} />
            </details>}
          </div>
        </>}
      </section>}
      {fullscreenError && <span role="status" className="sr-only">เปิดเต็มจอไม่ได้ · Fullscreen unavailable</span>}
    </main>
  </div>;
}
