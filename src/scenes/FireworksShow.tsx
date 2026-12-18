"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Maximize, Minimize, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { FIREWORKS_DURATION_MS, FIREWORKS_END_MS, NEW_YEAR_2027_MS } from "@/lib/server/time";
import { CountdownInvitationDialog, CountdownRoomStatus } from "./CountdownInvitationDialog";
import { countdownLocationsHref } from "./countdownNavigation";
import { useFireworkAudioPreferences } from "@/lib/client/fireworkAudioPreferences";
import { useDraftField } from "@/lib/client/workshopDraft";
import { beginFireworkShow } from "./fireworkAudio";
import { createSoundEvents, createTextSoundEvents } from "./fireworkSoundCues";
import { enablePremiumAudio, preloadFireworkSounds, schedulePremiumAudio, setPremiumVolume } from "./premiumFireworkAudio";
import {
  CELEBRATION_TEXT_SLOT_MS, MAX_FIREWORK_TEXT, MESSAGE_DURATION_MS, TEXT_FIREWORK_MS, celebrationGreeting,
  celebrationMessage, readFireworkText, type FireworkTextCue,
} from "./fireworkTextCues";
import { sceneFireworkSeed } from "./fireworkTiming";
import { createNewYearCues, outsideTextSlots, type NewYearCue } from "./newYearCues";
import { NightScene, type NightProfile, type NightVariants } from "./NightScene";
import type { FireworkSceneSpace } from "./fireworkSceneSpace";
import { readNewYearClock, useNewYearClock } from "./useNewYearClock";

import { MESSAGE_START_MS } from "./countdownRoomEvents";
import { OFFICIAL_WARMUP_MS, useCountdownRoom } from "./useCountdownRoom";
import type { CountdownTreeLayout } from "./CountdownTree";
import { FESTIVAL_DATA_END_MS } from "@/lib/festivalLifecycle";
import styles from "./countdown-panel.module.css";

const FireworksStage = dynamic(() => import("./FireworksStage"), { ssr: false });
const officialGreeting = celebrationGreeting(NEW_YEAR_2027_MS);
const idleShells: readonly NewYearCue[] = [];
const control = "festival-button festival-button-secondary min-h-11 gap-2 px-3 text-xs";

export function FireworksShow({ locationId, locationName, locationEnglish, initialNowMs, initialRoom, initialPreview, initialMessage, variants, profiles, treeLayout }: {
  locationId: string;
  locationName: string;
  locationEnglish: string;
  initialNowMs: number;
  initialRoom?: string;
  initialPreview: number | null;
  initialMessage: string;
  variants: NightVariants;
  profiles: Record<string, NightProfile>;
  treeLayout: CountdownTreeLayout;
}) {
  const [previewStart, setPreviewStart] = useState(initialPreview);
  const [message, setMessage] = useDraftField("countdown", "firework-message", initialMessage, { enabled: !initialMessage });
  const [previewMessage, setPreviewMessage] = useState(initialMessage);
  const [collapsed, setCollapsed] = useState(false);
  const [invitationOrigin, setInvitationOrigin] = useState<string>();
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenError, setFullscreenError] = useState(false);
  const { sound, volume } = useFireworkAudioPreferences();
  const [messageOnly, setMessageOnly] = useState(false);
  const receiveStandardPreview = useCallback((startedAt: number, text: string) => {
    setPreviewStart(startedAt);
    setPreviewMessage(text);
    setMessageOnly(false);
  }, []);
  const multiplayer = useCountdownRoom(locationId, initialRoom, receiveStandardPreview);
  const previewDuration = messageOnly ? MESSAGE_START_MS + MESSAGE_DURATION_MS : FIREWORKS_DURATION_MS;
  const { now, confirmed } = useNewYearClock(initialNowMs, multiplayer.queue.length > 0, (previewStart ?? 0) + previewDuration);
  const [lessMotion, setLessMotion] = useState(false);
  const systemReduced = useReducedMotion();
  const reduced = systemReduced || lessMotion;
  const root = useRef<HTMLDivElement>(null);
  const grabber = useRef<HTMLButtonElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const controlsId = useId();
  const previewToggle = useRef<HTMLButtonElement>(null);

  const remaining = Math.max(0, Math.ceil((NEW_YEAR_2027_MS - now) / 1000));
  const live = confirmed && now >= NEW_YEAR_2027_MS && now < FIREWORKS_END_MS;
  const officialArmed = confirmed && now >= NEW_YEAR_2027_MS - OFFICIAL_WARMUP_MS && now < FIREWORKS_END_MS;
  const ended = now >= FIREWORKS_END_MS;
  const previewing = confirmed && previewStart !== null && now >= previewStart && now - previewStart < previewDuration;
  const roomCue = confirmed && !live ? multiplayer.queue.find(cue => now < cue.endsAt) : undefined;
  const roomPlaying = roomCue && now >= roomCue.startedAt ? roomCue : undefined;
  const ordinaryStart = roomPlaying?.startedAt ?? (previewing && !live ? previewStart : null);
  const ordinaryStageStart = ordinaryStart ?? roomCue?.startedAt ?? null;
  const stageRoomCue = roomPlaying || ordinaryStart === null ? roomCue : undefined;
  const stageStart = live ? NEW_YEAR_2027_MS : ordinaryStageStart ?? (officialArmed ? NEW_YEAR_2027_MS : null);
  const connected = multiplayer.connectionState === "connected";
  const seed = sceneFireworkSeed(locationId);
  const catalog = useMemo(() => createNewYearCues(seed), [seed]);
  const audible = sound && volume > 0;
  const { requestOfficialMessage } = multiplayer;

  useEffect(() => {
    if (officialArmed && connected) requestOfficialMessage();
  }, [officialArmed, connected, requestOfficialMessage]);

  useEffect(() => {
    if (!audible) return;
    preloadFireworkSounds();
    document.addEventListener("pointerup", enablePremiumAudio, { once: true });
    document.addEventListener("keydown", enablePremiumAudio, { once: true });
    window.addEventListener("online", preloadFireworkSounds);
    return () => {
      document.removeEventListener("pointerup", enablePremiumAudio);
      document.removeEventListener("keydown", enablePremiumAudio);
      window.removeEventListener("online", preloadFireworkSounds);
    };
  }, [audible]);

  useEffect(() => {
    setPremiumVolume(sound ? volume / 100 : 0);
  }, [sound, volume]);

  const showing = live || ordinaryStart !== null;
  useEffect(() => {
    if (showing) return beginFireworkShow();
  }, [showing]);

  const roomText = stageRoomCue?.message;
  const roomSeed = stageRoomCue?.seed;
  const roomStart = stageRoomCue?.startedAt;
  const ordinaryText = useMemo(() => {
    if (roomText && roomStart !== undefined) return [{
      text: roomText, color: "#ffce92", seed: roomSeed,
      startedAt: roomStart + MESSAGE_START_MS, durationMs: MESSAGE_DURATION_MS,
    }];
    if (ordinaryStageStart === null) return [];
    if (messageOnly) return [{
      text: previewMessage, color: "#ffce92",
      startedAt: ordinaryStageStart + MESSAGE_START_MS, durationMs: MESSAGE_DURATION_MS,
    }];
    const greetingAt = ordinaryStageStart + CELEBRATION_TEXT_SLOT_MS;
    const greeting = celebrationGreeting(greetingAt);
    return previewMessage ? [greeting, celebrationMessage(greetingAt, previewMessage)] : [greeting];
  }, [ordinaryStageStart, previewMessage, messageOnly, roomText, roomStart, roomSeed]);

  const officialText = multiplayer.room ? multiplayer.officialMessage?.message ?? "" : readFireworkText(message);
  const officialSeed = multiplayer.officialMessage?.seed;
  const officialTextCues = useMemo(() => officialText
    ? [officialGreeting, celebrationMessage(NEW_YEAR_2027_MS, officialText, officialSeed)]
    : [officialGreeting], [officialText, officialSeed]);
  const ordinaryCues = useMemo(() => {
    if (ordinaryStageStart === null) return idleShells;
    // Preserve the accompanying shells for the standalone and room message actions.
    return messageOnly || roomStart !== undefined ? catalog : outsideTextSlots(catalog, ordinaryText, ordinaryStageStart);
  }, [catalog, messageOnly, ordinaryStageStart, ordinaryText, roomStart]);
  const officialCues = useMemo(() =>
    outsideTextSlots(catalog, officialTextCues, NEW_YEAR_2027_MS), [catalog, officialTextCues]);
  const textCues = useMemo(() => {
    if (!officialArmed) return ordinaryText;
    return live ? officialTextCues : [...officialTextCues, ...ordinaryText];
  }, [live, officialArmed, officialTextCues, ordinaryText]);
  const cues = live ? officialCues : ordinaryCues;

  useEffect(() => {
    if (!audible || live || ordinaryStageStart === null) return;
    const duration = roomStart === undefined ? previewDuration : MESSAGE_START_MS + MESSAGE_DURATION_MS;
    const limit = ordinaryStageStart < NEW_YEAR_2027_MS
      ? Math.min(duration, NEW_YEAR_2027_MS - ordinaryStageStart) : duration;
    const events = [
      ...createSoundEvents(ordinaryCues, seed),
      ...ordinaryText.flatMap(cue => createTextSoundEvents(cue, ordinaryStageStart, seed, reduced)),
    ].filter(event => event.time < limit).sort((a, b) => a.time - b.time);
    return schedulePremiumAudio(events, () => readNewYearClock() - ordinaryStageStart);
  }, [audible, live, ordinaryCues, ordinaryStageStart, ordinaryText, previewDuration, reduced, roomStart, seed]);

  useEffect(() => {
    if (!audible || !officialArmed) return;
    // This scheduling survives the transition from the countdown to live.
    return schedulePremiumAudio(createTextSoundEvents(officialGreeting, NEW_YEAR_2027_MS, seed),
      () => readNewYearClock() - NEW_YEAR_2027_MS);
  }, [audible, officialArmed, seed]);

  useEffect(() => {
    if (!audible || !officialArmed) return;
    const events = [
      ...createSoundEvents(officialCues, seed),
      ...officialTextCues.slice(1).flatMap(cue => createTextSoundEvents(cue, NEW_YEAR_2027_MS, seed)),
    ].filter(event => event.time < FIREWORKS_DURATION_MS).sort((a, b) => a.time - b.time);
    return schedulePremiumAudio(events, () => readNewYearClock() - NEW_YEAR_2027_MS);
  }, [audible, officialArmed, officialCues, officialTextCues, seed]);

  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement === root.current);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setCollapsed(false);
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
      else setCollapsed(true);
    } catch {
      setFullscreenError(true);
      setCollapsed(true);
    }
    grabber.current?.focus({ preventScroll: true });
  }

  function startPreview(custom = false) {
    const started = readNewYearClock();
    if (!started || live) return;
    const text = readFireworkText(message);
    if (custom && !text) return;
    if (audible) enablePremiumAudio();
    if (custom && connected) {
      void multiplayer.launch(text);
      return;
    }
    setMessageOnly(custom);
    setPreviewMessage(text);
    setPreviewStart(started);
    if (custom) window.requestAnimationFrame(() => previewToggle.current?.focus({ preventScroll: true }));
    else multiplayer.shareStandardPreview(started, text);
  }

  const activeText: FireworkTextCue | undefined = textCues.find(cue =>
    now >= cue.startedAt && now < cue.startedAt + (cue.durationMs ?? TEXT_FIREWORK_MS));
  const textVisible = activeText !== undefined;
  const renderFireworks = useCallback((space: FireworkSceneSpace) => stageStart !== null && (!reduced || textVisible || officialArmed)
    ? <FireworksStage startedAt={stageStart} overScene sceneShow={{ cues, readClock: readNewYearClock, space }}
        textCues={textCues} stableText={reduced} />
    : null, [stageStart, reduced, cues, textCues, textVisible, officialArmed]);

  const destination = countdownLocationsHref(locationId, {
    room: multiplayer.room,
    previewStart: !live && previewing && initialPreview === previewStart ? previewStart : undefined,
    message: !live && previewing && initialPreview === previewStart ? initialMessage : undefined,
  });
  const units = [
    [Math.floor(remaining / 86400), "วัน · Days"],
    [Math.floor(remaining / 3600) % 24, "ชม. · Hours"],
    [Math.floor(remaining / 60) % 60, "นาที · Minutes"],
    [remaining % 60, "วินาที · Seconds"],
  ] as const;

  return <div ref={root} className="flex min-h-dvh flex-col bg-[var(--night)] fullscreen:overflow-auto">
    <SiteHeader title={`เคาท์ดาวน์ · ${locationName}`} countdownLocationId={locationId} />
    <main className={`relative isolate flex min-h-[calc(100dvh-3.5rem)] flex-1 flex-col items-center justify-end overflow-hidden ${styles.scene}`}
      data-room={Boolean(multiplayer.room)} data-playing={Boolean(roomPlaying)} data-text-visible={textVisible}>
      <NightScene variants={variants} profiles={profiles} effectStart={reduced ? null : live ? NEW_YEAR_2027_MS : ordinaryStart} cues={cues}
        locationId={locationId} treeLayout={treeLayout} treeSuspended={!confirmed || officialArmed || stageStart !== null}
        treeExpired={now >= FESTIVAL_DATA_END_MS}>
        {renderFireworks}
      </NightScene>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071222e0] via-transparent to-transparent" aria-hidden="true" />
      <div className={`z-20 flex flex-wrap justify-end gap-2 ${textVisible
        ? "relative order-last mt-2 w-full max-w-xl"
        : `absolute ${styles.fullscreenControl}`}`}>
        <button type="button" className={control} aria-pressed={fullscreen} onClick={toggleFullscreen}>
          {fullscreen ? <Minimize size={16} aria-hidden /> : <Maximize size={16} aria-hidden />}
          <span className="sr-only">{fullscreen ? "ออกจากเต็มจอ · Exit fullscreen" : "เต็มจอ · Fullscreen"}</span>
        </button>
      </div>

      {activeText && <span className="sr-only">{activeText.text}</span>}

      <section aria-label="เคาท์ดาวน์ปีใหม่ · New Year countdown" data-collapsed={collapsed}
        className={`relative z-10 w-full max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--night)]/90 shadow-xl ${styles.panel}`}>
        <button ref={grabber} type="button" className={styles.grabber}
          aria-label={collapsed ? "ขยายแผงเคานต์ดาวน์ · Expand countdown panel" : "ย่อแผงเคานต์ดาวน์ · Collapse countdown panel"}
          aria-expanded={!collapsed} aria-controls={controlsId}
          onClick={event => {
            if (!dragged.current || event.detail === 0) setCollapsed(value => !value);
            dragged.current = false;
          }}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            dragged.current = false;
            gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerUp={event => {
            const start = gesture.current;
            if (start?.id !== event.pointerId) return;
            gesture.current = null;
            const dx = event.clientX - start.x;
            const dy = event.clientY - start.y;
            dragged.current = Math.hypot(dx, dy) >= 24;
            if (Math.abs(dy) >= 24 && Math.abs(dy) > Math.abs(dx)) setCollapsed(dy > 0);
          }}
          onLostPointerCapture={() => { gesture.current = null; }}>
          <span aria-hidden="true" />
        </button>
        <div className={styles.panelBody} id={controlsId} inert={collapsed} aria-hidden={collapsed}>
          <div className={styles.panelClip}>
            <div className={`px-4 pb-4 sm:px-6 sm:pb-6 ${styles.panelContent}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 className="font-display text-xl font-bold text-[var(--text)]">{locationName} <span lang="en" className="text-sm text-[var(--muted)]">· {locationEnglish}</span></h2>
                <p className="text-xs text-[var(--action)]">เวลาไทย · Bangkok (UTC+7)</p>
              </div>
              {roomPlaying && <p role="status" data-room-event={roomCue?.id} className="mt-1 text-xs text-[var(--action)]">
                พลุข้อความในห้อง · Room message fireworks
              </p>}
              {previewing && !live && !roomPlaying && <p role="status" className="mt-1 w-fit rounded-full bg-[var(--raised)] px-2 py-1 text-xs text-[var(--action)]">
                {messageOnly ? "พลุข้อความส่วนตัว · Message preview" : ended ? "เล่นย้อนหลัง · Replay" : "ตัวอย่างโชว์ · Preview"}
              </p>}
              {remaining > 0 ? <dl data-countdown={remaining} className="mt-3 grid grid-cols-4 gap-1.5 text-center sm:gap-2">
                {units.map(([value, label]) => <div key={label} className="grid min-w-0 grid-rows-[auto_1fr] gap-1 rounded-lg bg-[var(--raised)] p-1.5 sm:p-2">
                  <dt className="row-start-2 text-xs text-[var(--muted)]">{label}</dt>
                  <dd className="row-start-1 text-2xl font-countdown tabular-nums text-[var(--action)] sm:text-3xl">{String(value).padStart(2, "0")}</dd>
                </div>)}
              </dl> : <p role="status" className="mt-2 text-sm text-[var(--action)]">
                {live ? "โชว์สดกำลังเล่น · Live celebration" : ended ? "โชว์สดจบแล้ว · Live show ended" : "กำลังยืนยันเวลา · Confirming time"}
              </p>}
              {remaining > 0 && remaining <= 10 && <p data-final-countdown className="mt-2 text-center text-lg text-[var(--action)]">นับถอยหลังครั้งสุดท้าย · Final countdown</p>}
              {!confirmed && <p role="status" className="mt-2 text-xs">กำลังยืนยันเวลาเซิร์ฟเวอร์ · Syncing server time</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {!live && !roomPlaying && <button ref={previewToggle} type="button" className={control} disabled={!confirmed} onClick={previewing ? () => setPreviewStart(null) : () => startPreview()}>
                  <Sparkles size={15} aria-hidden />
                  {previewing ? "หยุด · Stop" : ended ? "เล่นย้อนหลัง · Replay" : "ชมตัวอย่าง · Preview"}
                </button>}
                <Link className={control} href={destination}>เปลี่ยนสถานที่ · Locations</Link>
                <button type="button" aria-haspopup="dialog" onClick={() => setInvitationOrigin(window.location.origin)}
                  className="festival-button festival-button-primary min-h-11 px-3 text-sm">
                  ชวนเพื่อนเคานต์ดาวน์ด้วยกัน · Countdown Together
                </button>
              </div>
              {multiplayer.room && !invitationOrigin &&
                <CountdownRoomStatus connectionState={multiplayer.connectionState} count={multiplayer.count} />}
              {roomCue && !roomPlaying && <p role="status" className="mt-1 text-xs">กำลังรอจุดพลุ · Fireworks queued</p>}
              {multiplayer.sendError && <p role="status" className="mt-1 text-xs">ส่งพลุไม่ได้ในขณะนี้ ลองอีกครั้ง · Could not send fireworks. Try again shortly.</p>}
              {!live && !roomPlaying && (!previewing || connected) && <details className="festival-disclosure mt-2">
                <summary className="text-sm">เขียนข้อความพลุ · Fireworks message</summary>
                <form className="mt-2 grid gap-2" onSubmit={event => { event.preventDefault(); startPreview(true); }}>
                  <label htmlFor="firework-message" className="text-sm font-semibold">เขียนข้อความพลุของคุณ · Your Fireworks Message</label>
                  <textarea id="firework-message" aria-describedby="firework-message-limit"
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--night)] p-2 text-sm" rows={2}
                    placeholder="พิมพ์ข้อความให้สว่างบนฟ้า · Turn your words into fireworks"
                    maxLength={MAX_FIREWORK_TEXT} value={message}
                    onChange={event => setMessage(event.currentTarget.value.split("\n").slice(0, 3).join("\n"))} />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p id="firework-message-limit" className="text-xs text-[var(--muted)]">
                      {message.length}/{MAX_FIREWORK_TEXT} · ไทย / English
                    </p>
                    <button className="festival-button festival-button-primary min-h-11 px-3 text-xs"
                      disabled={!confirmed || multiplayer.sending || !readFireworkText(message)} type="submit">
                      {connected ? "จุดพลุให้ห้อง · Launch Message Fireworks" : "ทดลองแสดงพลุข้อความ · Preview Message Fireworks"}
                    </button>
                  </div>
                </form>
              </details>}
              <details className="festival-disclosure mt-2">
                <summary className="text-sm">การแสดงผล · Display</summary>
                <div className="mt-2 flex flex-wrap items-start gap-x-4 text-xs text-[var(--muted)]">
                  <label className="flex min-h-11 items-center gap-2">
                    <input type="checkbox" checked={reduced} disabled={systemReduced} onChange={event => setLessMotion(event.currentTarget.checked)} />
                    ลดเอฟเฟกต์ · Reduce effects
                  </label>
                </div>
              </details>
            </div>
          </div>
        </div>
      </section>
      {fullscreenError && <span role="status" className="sr-only">เปิดเต็มจอไม่ได้ · Fullscreen unavailable</span>}
    </main>
    {invitationOrigin && <CountdownInvitationDialog
      invitationUrl={multiplayer.invitationPath ? new URL(multiplayer.invitationPath, invitationOrigin).href : undefined}
      onCreate={multiplayer.createInvitation} onClose={() => setInvitationOrigin(undefined)}
      connectionState={multiplayer.connectionState} count={multiplayer.count} />}
  </div>;
}
