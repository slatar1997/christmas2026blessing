"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { FIREWORK_AUDIO_EVENT } from "@/scenes/fireworkTiming";

const MELODY_HZ = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99];

export function SoundToggle() {
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(60);
  const [audioError, setAudioError] = useState(false);
  const master = useRef<GainNode | null>(null);

  function changeVolume(value: number) {
    setVolume(value);
    if (master.current) master.current.gain.value = value / 100;
    localStorage.setItem("festival-volume", String(value));
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = localStorage.getItem("festival-volume");
      if (saved !== null) changeVolume(Math.min(100, Math.max(0, Number(saved) || 0)));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let samples: AudioBuffer | undefined;

    function playFirework() {
      const ctx = ctxRef.current;
      if (!ctx || ctx.state !== "running" || timerRef.current === null) return;
      const now = ctx.currentTime;
      if (!samples) {
        samples = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.32), ctx.sampleRate);
        const data = samples.getChannelData(0);
        let previous = 0;
        for (let i = 0; i < data.length; i++) {
          previous = previous * 0.78 + (Math.random() * 2 - 1) * 0.22;
          data[i] = previous * (1 - i / data.length) ** 2;
        }
      }
      const source = ctx.createBufferSource();
      source.buffer = samples;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.2, now);
      source.connect(gain).connect(master.current ?? ctx.destination);
      source.start(now);
    }
    window.addEventListener(FIREWORK_AUDIO_EVENT, playFirework);
    return () => {
      window.removeEventListener(FIREWORK_AUDIO_EVENT, playFirework);
      if (timerRef.current) window.clearInterval(timerRef.current);
      ctxRef.current?.close().catch(() => {});
    };
  }, []);

  function playChime(ctx: AudioContext, freq: number) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    osc.connect(gain);
    gain.connect(master.current ?? ctx.destination);
    osc.start(now);
    osc.stop(now + 1.45);
  }

  async function toggle() {
    setAudioError(false);
    if (playing) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
      ctxRef.current?.suspend().catch(() => {});
      setPlaying(false);
      localStorage.setItem("festival-muted", "true");
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = ctxRef.current ?? new AudioCtx();
      ctxRef.current = ctx;
      if (!master.current) {
        master.current = ctx.createGain();
        master.current.connect(ctx.destination);
      }
      master.current.gain.value = volume / 100;
      await ctx.resume();
      if (timerRef.current !== null) return;
      let idx = 0;
      playChime(ctx, MELODY_HZ[idx++ % MELODY_HZ.length]);
      timerRef.current = window.setInterval(() => {
        if (ctx.state === "running") {
          playChime(ctx, MELODY_HZ[idx++ % MELODY_HZ.length]);
        }
      }, 1500);
      setPlaying(true);
      localStorage.setItem("festival-muted", "false");
    } catch {
      setPlaying(false);
      setAudioError(true);
    }
  }

  return (
    <div className="relative flex items-center gap-1">
    <button
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      aria-label={playing ? "ปิดเสียงเทศกาล" : "เปิดเสียงเทศกาล"}
      title={playing ? "ปิดเสียง" : "เปิดเสียง"}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border px-2.5 transition ${
        playing
          ? "border-[var(--action)] bg-[var(--raised)] text-[var(--action)]"
          : "border-[var(--border)] bg-[var(--raised)] text-[var(--muted)] hover:border-[var(--action)] hover:text-[var(--text)]"
      }`}
    >
      {playing ? (
        <Volume2 className="h-4 w-4" aria-hidden="true" />
      ) : (
        <VolumeX className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
    <details className="relative">
      <summary className="cursor-pointer text-xs">ระดับเสียง</summary>
      <label className="absolute right-0 top-full z-30 grid min-w-40 gap-2 rounded border bg-[var(--panel)] p-3 text-xs">
        ระดับเสียง {volume}%
        <input type="range" min={0} max={100} value={volume} onChange={(e) => changeVolume(Number(e.target.value))} />
      </label>
    </details>
    {audioError && <p role="alert" className="absolute right-0 top-full rounded bg-[var(--panel)] p-2 text-xs">เปิดเสียงไม่ได้ ลองกดอีกครั้ง</p>}
    </div>
  );
}
