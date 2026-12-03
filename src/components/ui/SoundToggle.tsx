"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

const MELODY_HZ = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99];

export function SoundToggle() {
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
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
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.45);
  }

  function toggle() {
    if (playing) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = null;
      ctxRef.current?.suspend().catch(() => {});
      setPlaying(false);
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = ctxRef.current ?? new AudioCtx();
      ctxRef.current = ctx;
      ctx.resume().catch(() => {});
      let idx = 0;
      playChime(ctx, MELODY_HZ[idx++ % MELODY_HZ.length]);
      timerRef.current = window.setInterval(() => {
        if (ctx.state === "running") {
          playChime(ctx, MELODY_HZ[idx++ % MELODY_HZ.length]);
        }
      }, 1500);
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      aria-label={playing ? "ปิดเสียงเทศกาล" : "เปิดเสียงเทศกาล"}
      title={playing ? "ปิดเสียง" : "เปิดเสียง"}
      className={`inline-flex min-h-10 items-center justify-center rounded-xl border px-2.5 transition ${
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
  );
}
