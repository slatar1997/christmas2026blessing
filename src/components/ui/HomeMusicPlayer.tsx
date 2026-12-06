"use client";

import { ATTACHMENT_AUDIO_CHANGE, isAttachmentPlaying } from "@/lib/client/attachmentPlayback";
import { IconButton } from "@/components/ui/FestivalControls";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Music2, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";

import { FIREWORK_SHOW_AUDIO_CHANGE, isFireworkShowActive, wakeFireworkAudio } from "@/scenes/fireworkAudio";

const DEFAULT_VOLUME = 35;
const MUSIC_PREFERENCES = "festival.music.preferences.v1";

function updateMusicPreferences(values: { volume: number; track: number }) {
  try {
    localStorage.setItem(MUSIC_PREFERENCES, JSON.stringify(values));
  } catch {
    // Playback still works when storage is unavailable.
  }
}

const tracks = [
  { title: "Christmas Music", src: "/assets/music/christmas-music.mp3" },
  { title: "Jingle Bells", src: "/assets/music/jingle-bells.mp3" },
  { title: "Upbeat", src: "/assets/music/upbeat.mp3" },
  { title: "โจงกระเบน", src: "/assets/music/chong-kraben.mp3" },
] as const;

function canPlayHere() {
  return document.visibilityState === "visible" && document.hasFocus();
}

const MusicSlotContext = createContext<((slot: HTMLDivElement | null) => void) | null>(null);

export function HeaderMusicSlot() {
  const setSlot = useContext(MusicSlotContext);
  return <div ref={setSlot} className="relative" />;
}

export function FestivalMusic({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);

  return (
    <MusicSlotContext.Provider value={setSlot}>
      {children}
      <HomeMusicPlayer slot={slot} />
    </MusicSlotContext.Provider>
  );
}

function HomeMusicPlayer({ slot }: { slot: HTMLDivElement | null }) {
  const home = usePathname() === "/";
  const trackField = useId();
  const preferredVolume = useRef(DEFAULT_VOLUME / 100);
  const needsInteraction = useRef(false);
  const audio = useRef<HTMLAudioElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const volumeControl = useRef<{ context: AudioContext; gain: GainNode } | null>(null);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const currentTrack = useRef(0);
  const wantsPlayback = useRef(true);
  const requestId = useRef(0);
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("");

  const changeVolume = useCallback((value: number) => {
    const player = audio.current;
    if (!player) return;
    preferredVolume.current = value / 100;
    const level = preferredVolume.current;

    if (!volumeControl.current) {
      player.volume = level;
      if (player.volume === level) {
        setVolume(value);
        return;
      }

      // iOS can ignore writes to HTMLMediaElement.volume.
      if (!window.AudioContext) return;
      const context = new AudioContext();
      const gain = context.createGain();
      context.createMediaElementSource(player).connect(gain).connect(context.destination);
      volumeControl.current = { context, gain };
      player.muted = false;
    }

    const { context, gain } = volumeControl.current;
    gain.gain.value = level;
    if (context.state !== "running") void context.resume().catch(() => {});
    setVolume(value);
  }, []);

  const start = useCallback(async (player: HTMLAudioElement) => {
    if (!canPlayHere() || !wantsPlayback.current || (isFireworkShowActive() || isAttachmentPlaying())) return;
    const id = ++requestId.current;
    needsInteraction.current = false;
    changeVolume(preferredVolume.current * 100);
    setStatus("");
    try {
      await player.play();
      if (!wantsPlayback.current || !canPlayHere() || (isFireworkShowActive() || isAttachmentPlaying())) player.pause();
    } catch (error) {
      if (id !== requestId.current || !wantsPlayback.current || !canPlayHere() || (isFireworkShowActive() || isAttachmentPlaying())) return;
      needsInteraction.current = error instanceof DOMException && error.name === "NotAllowedError";
      setStatus(needsInteraction.current
        ? "แตะเล่นเพลงเพื่อเริ่ม"
        : "เปิดเพลงนี้ไม่ได้ ลองเลือกเพลงอื่น");
    }
  }, [changeVolume]);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;

    function pause() {
      requestId.current++;
      player?.pause();
    }

    function syncVisibility() {
      if (!player) return;
      if (canPlayHere() && !(isFireworkShowActive() || isAttachmentPlaying())) void start(player);
      else pause();
    }

    let blurTimer = 0;
    function checkBlur() {
      window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        if (!canPlayHere()) pause();
      }, 0);
    }

    function closeOutside(event: PointerEvent) {
      const details = menu.current;
      if (details?.open && event.target instanceof Node && !details.contains(event.target)) {
        details.open = false;
      }
    }

    function retryAfterInteraction() {
      wakeFireworkAudio();
      if (player && needsInteraction.current) void start(player);
    }

    const attempt = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(MUSIC_PREFERENCES) ?? "{}");
        if (Number.isFinite(saved?.volume) && saved.volume >= 0 && saved.volume <= 100) {
          changeVolume(saved.volume);
        }
        if (Number.isInteger(saved?.track) && saved.track > 0 && saved.track < tracks.length) {
          currentTrack.current = saved.track;
          setSelected(saved.track);
          player.src = tracks[saved.track].src;
        }
      } catch {
        // Invalid preferences fall back to the default playlist.
      }
      syncVisibility();
    });
    document.addEventListener("click", retryAfterInteraction);
    document.addEventListener("keydown", retryAfterInteraction);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("visibilitychange", syncVisibility);
    window.addEventListener("blur", checkBlur);
    window.addEventListener(ATTACHMENT_AUDIO_CHANGE, syncVisibility);
    window.addEventListener(FIREWORK_SHOW_AUDIO_CHANGE, syncVisibility);
    window.addEventListener("focus", syncVisibility);
    window.addEventListener("pagehide", pause);
    window.addEventListener("pageshow", syncVisibility);
    return () => {
      cancelAnimationFrame(attempt);
      document.removeEventListener("click", retryAfterInteraction);
      document.removeEventListener("keydown", retryAfterInteraction);
      document.removeEventListener("pointerdown", closeOutside);
      void volumeControl.current?.context.close().catch(() => {});
      document.removeEventListener("visibilitychange", syncVisibility);
      window.clearTimeout(blurTimer);
      window.removeEventListener("blur", checkBlur);
      window.removeEventListener(ATTACHMENT_AUDIO_CHANGE, syncVisibility);
      window.removeEventListener(FIREWORK_SHOW_AUDIO_CHANGE, syncVisibility);
      window.removeEventListener("focus", syncVisibility);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("pageshow", syncVisibility);
      pause();
    };
  }, [changeVolume, start]);

  function choose(next: number) {
    const player = audio.current;
    if (!player) return;
    if (next !== currentTrack.current) {
      requestId.current++;
      currentTrack.current = next;
      setSelected(next);
      player.src = tracks[next].src;
    }
    updateMusicPreferences({ track: next, volume: Math.round(preferredVolume.current * 100) });
    wantsPlayback.current = true;
    void start(player);
  }

  function toggle() {
    const player = audio.current;
    if (!player) return;
    if (player.paused) {
      wantsPlayback.current = true;
      void start(player);
    } else {
      wantsPlayback.current = false;
      requestId.current++;
      player.pause();
    }
  }

  const controls = (
    <details ref={menu} className="group" onKeyDown={(event) => {
      if (event.key !== "Escape" || !event.currentTarget.open) return;
      event.preventDefault();
      event.currentTarget.open = false;
      event.currentTarget.querySelector("summary")?.focus();
    }}>
      <summary aria-label="เพลง" className={`ml-auto flex min-h-11 w-fit cursor-pointer list-none items-center justify-center gap-2 rounded-full border border-white/25 bg-[var(--night)]/90 text-sm font-semibold text-[var(--text)] shadow-lg hover:bg-[var(--raised)] [&::-webkit-details-marker]:hidden ${home ? "px-4" : "min-w-11 sm:px-3"}`}>
        <Music2 size={17} aria-hidden="true" className="text-[var(--action)]" />
        <span className={home ? undefined : "hidden sm:inline"}>เพลง</span>
        <ChevronDown size={16} aria-hidden="true" className={home ? "group-open:rotate-180" : "hidden group-open:rotate-180 sm:block"} />
      </summary>
      <div className="absolute right-0 top-full mt-2 w-[min(22rem,calc(100vw-2rem))] festival-glass p-3 shadow-xl">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={trackField} className="flex min-w-[8.5rem] flex-1 items-center gap-2">
            <Music2 aria-hidden="true" className="size-4 shrink-0 text-[var(--action)]" />
            <span className="sr-only">เลือกเพลง</span>
            <select id={trackField} value={selected} onChange={(event) => choose(Number(event.currentTarget.value))}
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-white/15 bg-[var(--night)] px-2 text-sm text-[var(--text)]">
              {tracks.map((track, index) => <option key={track.src} value={index}>{track.title}</option>)}
            </select>
          </label>
          <div className="flex gap-1">
            <IconButton label="เพลงก่อนหน้า" onClick={() => choose((currentTrack.current + tracks.length - 1) % tracks.length)}
              className="grid size-11 place-items-center rounded-lg text-[var(--text)] hover:bg-white/10"><SkipBack size={18} aria-hidden="true" /></IconButton>
            <button type="button" aria-label={playing ? "พักเพลง" : "เล่นเพลง"} title={playing ? "พักเพลง" : "เล่นเพลง"} onClick={toggle}
              className="grid size-11 place-items-center rounded-lg bg-[var(--action)] text-[var(--action-ink)]">
              {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            </button>
            <IconButton label="เพลงถัดไป" onClick={() => choose((currentTrack.current + 1) % tracks.length)}
              className="grid size-11 place-items-center rounded-lg text-[var(--text)] hover:bg-white/10"><SkipForward size={18} aria-hidden="true" /></IconButton>
          </div>
        </div>
        <label className="mt-3 flex min-h-11 items-center gap-3 border-t border-white/15 pt-2 text-sm text-[var(--text)]">
          {volume === 0 ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
          <span className="sr-only">ระดับเสียงเพลง</span>
          <input type="range" min={0} max={100} value={volume} onChange={(event) => {
              const volume = event.currentTarget.valueAsNumber;
              changeVolume(volume);
              updateMusicPreferences({ track: currentTrack.current, volume });
            }}
            aria-valuetext={`${volume}%`} className="h-11 min-w-0 flex-1 accent-[var(--action)]" />
          <span aria-hidden="true" className="w-11 text-right tabular-nums">{volume}%</span>
        </label>
        {status && <p role="status" className="mt-1 text-xs text-[var(--text)]">{status}</p>}
      </div>
    </details>
  );

  return (
    <>
      <audio ref={audio} src={tracks[0].src} preload="none" data-home-audio
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          if (wantsPlayback.current) choose((currentTrack.current + 1) % tracks.length);
        }} />
      {slot ? createPortal(controls, slot) : home ? (
        <section aria-label="เพลงเทศกาล" className="fixed right-4 top-[calc(env(safe-area-inset-top)+0.75rem)] z-50 sm:right-8">
          {controls}
        </section>
      ) : null}
    </>
  );
}
