"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Music2, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { ATTACHMENT_AUDIO_CHANGE, claimAudioTab, isAttachmentPlaying, watchAudioTab } from "@/lib/client/attachmentPlayback";
import { mediaTime, MUSIC_DEFAULTS, MUSIC_TRACKS, musicQueue, readMusicPreferences, writeMusicPreferences, type MusicPreferences, type RepeatMode } from "@/lib/client/musicPreferences";
import { saveFireworkAudioPreferences, useFireworkAudioPreferences } from "@/lib/client/fireworkAudioPreferences";
import { FIREWORK_DUCK, FIREWORK_SHOW_AUDIO_CHANGE, getFestivalAudioOutput, isFireworkShowActive, setFestivalEffectsLevel, wakeFireworkAudio } from "@/scenes/fireworkAudio";

const MusicSlotContext = createContext<((slot: HTMLDivElement | null) => void) | null>(null);
const buttonStyle = "grid size-11 shrink-0 place-items-center rounded-lg text-[var(--text)] hover:bg-white/10 aria-pressed:bg-[var(--raised)] aria-pressed:text-[var(--action)]";
const inputStyle = "min-h-11 min-w-0 rounded-lg border border-white/15 bg-[var(--night)] px-2 text-sm text-[var(--text)]";
const unavailable = "เล่นเพลงไม่ได้ · Track unavailable";
const needsGesture = "แตะหน้าหรือกดเล่นเพื่อเริ่มเพลง · Tap the page or press Play to start";

export function HeaderMusicSlot() {
  const setSlot = useContext(MusicSlotContext);
  return <div ref={setSlot} className="relative" />;
}

export function FestivalMusic({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  return <MusicSlotContext.Provider value={setSlot}>
    {children}
    <HomeMusicPlayer slot={slot} />
  </MusicSlotContext.Provider>;
}

function HomeMusicPlayer({ slot }: { slot: HTMLDivElement | null }) {
  const path = usePathname();
  const fireworks = useFireworkAudioPreferences();
  const trackField = useId();
  const audio = useRef<HTMLAudioElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const graph = useRef<{ context: AudioContext; source: MediaElementAudioSourceNode; gain: GainNode } | null>(null);
  const prefs = useRef<MusicPreferences>(MUSIC_DEFAULTS);
  const queue = useRef<number[]>([0, 1, 2, 3]);
  const wantsPlayback = useRef(false);
  const awaitingGesture = useRef(false);
  const ownsPreferences = useRef(false);
  const playAttempt = useRef(0);
  const lastWrite = useRef(0);
  const pendingSeek = useRef<number | null>(null);
  const duck = useRef(1);
  const [options, setOptions] = useState(MUSIC_DEFAULTS);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState<number>(MUSIC_TRACKS[0].duration);
  const [status, setStatus] = useState("");
  const [ready, setReady] = useState(false);

  const persist = useCallback(() => {
    if (!ownsPreferences.current) return;
    const player = audio.current;
    if (player?.hasAttribute("src") && player.readyState > 0 && pendingSeek.current === null) {
      prefs.current = { ...prefs.current, position: player.currentTime };
    }
    writeMusicPreferences(prefs.current);
    lastWrite.current = performance.now();
  }, []);

  const updateGain = useCallback(() => {
    const userLevel = prefs.current.muted ? 0 : prefs.current.volume / 100;
    const level = duck.current < 1 ? Math.min(.24, userLevel * duck.current) : userLevel;
    const route = graph.current;
    if (route) {
      const now = route.context.currentTime;
      route.gain.gain.cancelScheduledValues(now);
      route.gain.gain.setTargetAtTime(level, now, duck.current < 1 ? .018 : .075);
    } else if (audio.current) {
      audio.current.volume = level;
      audio.current.muted = prefs.current.muted;
    }
  }, []);

  const start = useCallback(async (fromGesture = false) => {
    const player = audio.current;
    if (!player || !wantsPlayback.current) return;
    if (isAttachmentPlaying() || isFireworkShowActive()) {
      setWaiting(true);
      return;
    }
    if (fromGesture) {
      awaitingGesture.current = false;
      const context = wakeFireworkAudio();
      if (context && !graph.current) {
        // Keep the global music and both fireworks renderers on the same context.
        const source = context.createMediaElementSource(player);
        const gain = context.createGain();
        gain.gain.value = 0;
        source.connect(gain).connect(getFestivalAudioOutput(context));
        graph.current = { context, source, gain };
        player.volume = 1;
        player.muted = false;
      }
    }
    if (!player.hasAttribute("src")) {
      pendingSeek.current = prefs.current.position;
      player.src = MUSIC_TRACKS[prefs.current.track].src;
    }
    const request = ++playAttempt.current;
    updateGain();
    setWaiting(false);
    setStatus("");
    try {
      await player.play();
      if (request !== playAttempt.current) return;
      if (!wantsPlayback.current || isAttachmentPlaying() || isFireworkShowActive()) {
        player.pause();
        return;
      }
      awaitingGesture.current = false;
      if (!ownsPreferences.current) {
        claimAudioTab();
        ownsPreferences.current = true;
      }
    } catch (error) {
      if (request !== playAttempt.current) return;
      awaitingGesture.current = error instanceof DOMException && error.name === "NotAllowedError";
      setStatus(awaitingGesture.current ? needsGesture : unavailable);
    }
  }, [updateGain]);

  const pause = useCallback(() => {
    ++playAttempt.current;
    audio.current?.pause();
    setWaiting(false);
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const saved = readMusicPreferences();
      prefs.current = saved;
      wantsPlayback.current = saved.autoplay;
      awaitingGesture.current = saved.autoplay;
      queue.current = musicQueue(saved.shuffle, saved.track);
      setOptions(saved);
      setPosition(saved.position);
      setDuration(MUSIC_TRACKS[saved.track].duration);
      setFestivalEffectsLevel(saved.effectsVolume / 100);
      updateGain();
      setReady(true);
      if (saved.autoplay && !document.hidden) void start();
    });
    return () => cancelAnimationFrame(frame);
  }, [start, updateGain]);

  useEffect(() => {
    const mountedPlayer = audio.current;
    let duckTimer = 0;
    function syncExternalAudio() {
      if (isAttachmentPlaying() || isFireworkShowActive()) {
        pause();
        if (wantsPlayback.current) setWaiting(true);
      } else if (wantsPlayback.current && audio.current?.paused && !document.hidden) {
        void start();
      }
    }

    function duckMusic(event: Event) {
      const value: unknown = (event as CustomEvent).detail;
      if (typeof value !== "number" || !(value >= 0 && value <= 1)) return;
      window.clearTimeout(duckTimer);
      duck.current = Math.min(duck.current, value);
      updateGain();
      duckTimer = window.setTimeout(() => { duck.current = 1; updateGain(); }, 560);
    }

    function closeOutside(event: PointerEvent) {
      if (menu.current?.open && event.target instanceof Node && !menu.current.contains(event.target)) menu.current.open = false;
    }

    function retryAfterGesture(event: MouseEvent | KeyboardEvent) {
      if (!event.isTrusted || !awaitingGesture.current || !wantsPlayback.current) return;
      if (event instanceof KeyboardEvent && (
        event.repeat || (event.key !== "Enter" && event.key !== " ") ||
        (event.target instanceof Element && event.target.closest("button, summary, a, input, textarea, select, [contenteditable]"))
      )) return;
      void start(true);
    }

    function handlePageHide() {
      persist();
      pause();
    }

    function retryOnline() {
      const player = audio.current;
      if (!player?.error || !wantsPlayback.current) return;
      pendingSeek.current = player.currentTime || prefs.current.position;
      player.load();
      void start();
    }

    const unwatch = watchAudioTab(() => {
      wantsPlayback.current = false;
      ownsPreferences.current = false;
      awaitingGesture.current = false;
      pause();
    });
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("click", retryAfterGesture);
    document.addEventListener("keydown", retryAfterGesture);
    document.addEventListener("visibilitychange", syncExternalAudio);
    window.addEventListener(ATTACHMENT_AUDIO_CHANGE, syncExternalAudio);
    window.addEventListener(FIREWORK_SHOW_AUDIO_CHANGE, syncExternalAudio);
    window.addEventListener(FIREWORK_DUCK, duckMusic);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", syncExternalAudio);
    window.addEventListener("online", retryOnline);
    return () => {
      unwatch();
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("click", retryAfterGesture);
      document.removeEventListener("keydown", retryAfterGesture);
      document.removeEventListener("visibilitychange", syncExternalAudio);
      window.removeEventListener(ATTACHMENT_AUDIO_CHANGE, syncExternalAudio);
      window.removeEventListener(FIREWORK_SHOW_AUDIO_CHANGE, syncExternalAudio);
      window.removeEventListener(FIREWORK_DUCK, duckMusic);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", syncExternalAudio);
      window.removeEventListener("online", retryOnline);
      window.clearTimeout(duckTimer);
      graph.current?.source.disconnect();
      graph.current?.gain.disconnect();
      mountedPlayer?.pause();
    };
  }, [pause, persist, start, updateGain]);

  function update(changes: Partial<MusicPreferences>) {
    const player = audio.current;
    const position = player && player.readyState > 0 && pendingSeek.current === null ? player.currentTime : prefs.current.position;
    prefs.current = { ...prefs.current, position, ...changes };
    setOptions(prefs.current);
    writeMusicPreferences(prefs.current);
    updateGain();
  }

  function choose(track: number, fromGesture = false) {
    const player = audio.current;
    if (!player || !MUSIC_TRACKS[track]) return;
    if (fromGesture) {
      claimAudioTab();
      ownsPreferences.current = true;
      wantsPlayback.current = true;
      if (!prefs.current.autoplay) update({ autoplay: true });
    }
    if (track !== prefs.current.track) {
      ++playAttempt.current;
      pendingSeek.current = 0;
      player.removeAttribute("src");
      player.load();
      update({ track, position: 0 });
      setPosition(0);
      setDuration(MUSIC_TRACKS[track].duration);
    }
    void start(fromGesture);
  }

  function skip(direction: -1 | 1, fromGesture = true) {
    const order = queue.current;
    const index = order.indexOf(prefs.current.track);
    const next = index === -1 ? (direction === 1 ? 0 : order.length - 1) : index + direction;
    if (!fromGesture && next === order.length && prefs.current.repeat === "off") {
      wantsPlayback.current = false;
      if (audio.current) audio.current.currentTime = 0;
      persist();
      return;
    }
    choose(order[(next + order.length) % order.length], fromGesture);
  }

  function togglePlayback() {
    if (playing || waiting) {
      wantsPlayback.current = false;
      awaitingGesture.current = false;
      pause();
      update({ autoplay: false });
      return;
    }
    const player = audio.current;
    if (!player) return;
    if (player.error) {
      pendingSeek.current = player.currentTime || prefs.current.position;
      player.load();
    }
    choose(prefs.current.track, true);
  }

  function seek(seconds: number) {
    const player = audio.current;
    if (!player) return;
    const next = Math.min(duration, Math.max(0, seconds));
    if (player.readyState > 0) player.currentTime = next;
    else pendingSeek.current = next;
    setPosition(next);
    update({ position: next });
  }

  function changeShuffle(shuffle: boolean) {
    queue.current = musicQueue(shuffle, prefs.current.track);
    update({ shuffle });
  }

  const activeTrack = MUSIC_TRACKS[options.track];
  const repeatLabels: Record<RepeatMode, string> = {
    off: "ปิดเล่นซ้ำ · Repeat off", all: "เล่นซ้ำทั้งหมด · Repeat all", one: "เล่นซ้ำเพลงเดียว · Repeat one",
  };
  const controls = (
    <details key={path} ref={menu} className="group" onKeyDown={event => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.currentTarget.open = false;
      event.currentTarget.querySelector("summary")?.focus();
    }}>
      <summary aria-label="เพลงเทศกาล · Festival music"
        className="ml-auto flex min-h-11 min-w-11 w-fit cursor-pointer list-none items-center justify-center gap-2 rounded-full border border-white/25 bg-[var(--night)] text-sm font-semibold text-[var(--text)] shadow-lg hover:bg-[var(--raised)] sm:px-3 [&::-webkit-details-marker]:hidden">
        <Music2 size={17} aria-hidden="true" className="text-[var(--action)]" />
        <span className="hidden sm:inline">เพลง</span>
        <ChevronDown size={14} aria-hidden="true" className="hidden group-open:rotate-180 sm:block" />
      </summary>
      <section aria-label="ตัวเล่นเพลง · Music player"
        className="festival-glass fixed inset-x-3 top-[calc(env(safe-area-inset-top)+3.65rem)] max-h-[calc(100dvh-4.75rem)] overflow-y-auto overscroll-contain p-4 text-[var(--text)] shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[min(22rem,calc(100vw-2rem))]">
        <header className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] text-[var(--action)]">
            <Music2 size={19} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="break-words font-display">{activeTrack.title}</p>
          </div>
        </header>
        <label className="mt-2 flex min-h-11 items-center">
          <span className="sr-only">ตำแหน่งเพลง · Seek track</span>
          <input type="range" min={0} max={duration || 1} step={1} value={Math.min(position, duration)}
            disabled={!ready} aria-valuetext={`${mediaTime(position)} / ${mediaTime(duration)}`}
            onChange={event => seek(event.currentTarget.valueAsNumber)}
            className="h-10 w-full accent-[var(--action)]" />
        </label>
        <div className="-mt-1 flex justify-between text-xs tabular-nums text-[var(--muted)]">
          <span>{mediaTime(position)}</span><span>{mediaTime(duration)}</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
          <button type="button" className={buttonStyle} aria-label="สุ่มเพลง · Shuffle" aria-pressed={options.shuffle}
            onClick={() => changeShuffle(!options.shuffle)}><Shuffle size={16} aria-hidden="true" /></button>
          <button type="button" className={buttonStyle} aria-label="เพลงก่อนหน้า · Previous track" disabled={!ready}
            onClick={() => skip(-1)}><SkipBack size={18} aria-hidden="true" /></button>
          <button type="button" aria-label={playing || waiting ? "พักเพลง · Pause music" : "เล่นเพลง · Play music"} disabled={!ready}
            onClick={togglePlayback} className="grid size-11 shrink-0 place-items-center rounded-lg bg-[var(--action)] text-[var(--action-ink)]">
            {playing || waiting ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          </button>
          <button type="button" className={buttonStyle} aria-label="เพลงถัดไป · Next track" disabled={!ready}
            onClick={() => skip(1)}><SkipForward size={18} aria-hidden="true" /></button>
          <button type="button" className={buttonStyle} aria-label={repeatLabels[options.repeat]} title={repeatLabels[options.repeat]}
            aria-pressed={options.repeat !== "off"} onClick={() => update({ repeat: options.repeat === "all" ? "one" : options.repeat === "one" ? "off" : "all" })}>
            {options.repeat === "one" ? <Repeat1 size={16} aria-hidden="true" /> : <Repeat size={16} aria-hidden="true" />}
          </button>
        </div>
        <div className="mt-2 flex items-center gap-2 border-t border-white/15 pt-2">
          <button type="button" className={buttonStyle} aria-label="ปิดเสียงเพลง · Mute music" aria-pressed={options.muted}
            onClick={() => update({ muted: !options.muted })}>
            {options.muted || options.volume === 0 ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
          </button>
          <label className="flex min-w-0 flex-1 items-center gap-2">
            <span className="sr-only">ระดับเสียงเพลง · Music volume</span>
            <input type="range" min={0} max={100} value={options.volume} aria-valuetext={`${options.volume}%`}
              onChange={event => update({ volume: event.currentTarget.valueAsNumber })}
              className="h-11 min-w-0 flex-1 accent-[var(--action)]" />
            <span aria-hidden="true" className="w-10 text-right text-xs tabular-nums">{options.volume}%</span>
          </label>
        </div>
        <div className="mt-2 grid gap-2">
          <label htmlFor={trackField} className="text-xs text-[var(--muted)]">รายการเพลง · Playlist <span className="sr-only">· Select track</span></label>
          <select id={trackField} className={inputStyle} value={options.track} disabled={!ready} onChange={event => choose(Number(event.currentTarget.value), true)}>
            {MUSIC_TRACKS.map((track, index) =>
              <option key={track.src} value={index}>{track.title}</option>)}
          </select>
        </div>
        <label className="mt-2 flex min-h-11 items-center gap-2 text-xs text-[var(--muted)]">
          <span>เสียงเอฟเฟกต์ · Effects</span>
          <input type="range" min={0} max={100} value={options.effectsVolume} aria-valuetext={`${options.effectsVolume}%`}
            onChange={event => {
              const effectsVolume = event.currentTarget.valueAsNumber;
              setFestivalEffectsLevel(effectsVolume / 100);
              update({ effectsVolume });
            }} className="h-10 min-w-0 flex-1 accent-[var(--action)]" />
        </label>
        {path.startsWith("/countdown/") && <div className="mt-2 grid gap-1 border-t border-white/15 pt-2 text-xs text-[var(--muted)]">
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={fireworks.sound} onChange={event => {
              if (event.currentTarget.checked) wakeFireworkAudio();
              saveFireworkAudioPreferences({ ...fireworks, sound: event.currentTarget.checked });
            }} />
            เสียงพลุ · Fireworks sound
          </label>
          <label className="flex min-h-11 items-center gap-2">
            ระดับเสียงพลุ · Fireworks volume
            <input type="range" min={0} max={100} value={fireworks.volume}
              onChange={event => saveFireworkAudioPreferences({ ...fireworks, volume: event.currentTarget.valueAsNumber })}
              className="min-w-0 flex-1 accent-[var(--action)]" />
          </label>
        </div>}
        {(status || waiting) && <p role="status" className="mt-2 text-xs">{waiting ? "พักเพลงระหว่างเล่นเสียงกิจกรรม · Paused for activity audio" : status}</p>}
      </section>
    </details>
  );

  return <>
    <audio ref={audio} preload="none" loop={options.repeat === "one"} data-home-audio
      onPlaying={() => { setPlaying(true); setStatus(""); }}
      onPause={() => setPlaying(false)}
      onError={() => { setPlaying(false); setStatus(unavailable); }}
      onLoadedMetadata={({ currentTarget: player }) => {
        if (Number.isFinite(player.duration) && player.duration > 0) setDuration(player.duration);
        if (pendingSeek.current !== null) {
          player.currentTime = Math.min(pendingSeek.current, Number.isFinite(player.duration) ? player.duration : pendingSeek.current);
          pendingSeek.current = null;
        }
      }}
      onTimeUpdate={({ currentTarget: player }) => {
        setPosition(player.currentTime);
        if (performance.now() - lastWrite.current >= 5000) persist();
      }}
      onEnded={({ currentTarget: player }) => {
        setPlaying(false);
        if (!wantsPlayback.current) return;
        if (prefs.current.repeat === "one") {
          player.currentTime = 0;
          void start();
        } else skip(1, false);
      }} />
    {slot ? createPortal(controls, slot) : !path.startsWith("/countdown/") && (
      <div className="fixed right-4 top-[calc(env(safe-area-inset-top)+.75rem)] z-40 sm:right-8">{controls}</div>
    )}
  </>;
}
