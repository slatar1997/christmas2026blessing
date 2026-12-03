"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Sparkles, Square, Users } from "lucide-react";
import { connectSceneRealtime, type SceneRealtimeConnection } from "@/lib/client/realtime";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const COLORS = ["#f2c572", "#ff91b3", "#fff3de", "#ffc775", "#94dcc2"];

export function FireworksShow({
  locationId,
  locationName,
}: {
  locationId: string;
  locationName: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const realtimeRef = useRef<SceneRealtimeConnection | null>(null);
  const manualBurstQueueRef = useRef<number>(0);

  const [previewing, setPreviewing] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [onlineCount, setOnlineCount] = useState(1);
  const [roomCode, setRoomCode] = useState(() => {
    if (typeof window === "undefined") return "main";
    return new URLSearchParams(window.location.search).get("room")?.trim() || "main";
  });
  const [copiedInvite, setCopiedInvite] = useState(false);

  useEffect(() => {
    const rt = connectSceneRealtime(`countdown:${locationId}:${roomCode}`, locationId, {
      onOnlineCount: (c) => setOnlineCount(c),
      onFireworkBurst: () => {
        manualBurstQueueRef.current += 1;
        setPreviewing(true);
      },
    });
    realtimeRef.current = rt;
    return () => {
      rt.close();
      realtimeRef.current = null;
    };
  }, [locationId, roomCode]);

  useEffect(() => {
    if (!previewing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const particles: Particle[] = [];
    let rafId = 0;
    const startedAt = Date.now();
    let lastBurst = 0;

    function spawnBurst(w: number, h: number) {
      const cx = w * (0.2 + Math.random() * 0.6);
      const cy = h * (0.16 + Math.random() * 0.34);
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const count = reduced ? 12 : 44;
      const isRing = Math.random() > 0.55;

      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const speed = isRing ? 3.2 : 1.4 + Math.random() * 3.4;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed * (isRing ? 0.55 : 1),
          life: 0,
          maxLife: 55 + Math.random() * 30,
          color,
          size: 1.8 + Math.random() * 1.8,
        });
      }
    }

    function frame() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width) || canvas.height !== Math.floor(rect.height)) {
        canvas.width = Math.floor(rect.width);
        canvas.height = Math.floor(rect.height);
      }

      const now = Date.now();
      const sec = Math.min(120, Math.floor((now - startedAt) / 1000));
      setElapsed(sec);
      if (sec >= 120) {
        setPreviewing(false);
        return;
      }

      if (manualBurstQueueRef.current > 0) {
        manualBurstQueueRef.current -= 1;
        spawnBurst(canvas.width, canvas.height);
      }

      if (now - lastBurst > (reduced ? 1200 : 650)) {
        spawnBurst(canvas.width, canvas.height);
        lastBurst = now;
      }

      ctx.fillStyle = "rgba(10, 24, 20, 0.22)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.vx *= 0.985;
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(frame);
    }

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [previewing]);

  function handleCopyInvite() {
    const code = roomCode === "main" ? Math.random().toString(36).slice(2, 8) : roomCode;
    const url = `${window.location.origin}/countdown/${locationId}?room=${code}`;
    if (roomCode === "main") {
      setRoomCode(code);
      window.history.replaceState(null, "", `?room=${code}`);
    }
    navigator.clipboard.writeText(url).then(() => {
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2400);
    });
  }

  return (
    <div className="mt-5 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--night)]/70 px-3.5 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--success)]">
          <Users className="h-4 w-4" aria-hidden="true" />
          อยู่ในห้องเคาท์ดาวน์เดียวกัน: {onlineCount} คน
        </span>
        <button
          type="button"
          onClick={handleCopyInvite}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--raised)] px-3 font-bold text-[var(--action)] hover:border-[var(--action)]"
        >
          {copiedInvite ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedInvite ? "คัดลอกลิงก์ชวนแล้ว!" : "ชวนเพื่อนเคาท์ดาวน์ด้วยกัน"}
        </button>
      </div>

      {previewing ? (
        <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-[var(--action)]/50 bg-[#081512]">
          <canvas ref={canvasRef} className="h-full w-full" />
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
          <div className="absolute bottom-3 left-3 right-3 flex justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                manualBurstQueueRef.current += 1;
                realtimeRef.current?.sendFireworkBurst();
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[var(--action)] px-3.5 text-xs font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              จุดพลุฉลองพร้อมเพื่อน
            </button>
            <button
              type="button"
              onClick={() => setPreviewing(false)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--night)]/90 px-3 text-xs font-bold text-[var(--text)] hover:border-[var(--action)]"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              หยุดตัวอย่าง
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setElapsed(0);
            setPreviewing(true);
            realtimeRef.current?.sendFireworkBurst();
          }}
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-[var(--action)]/70 bg-[var(--raised)] px-4 text-sm font-bold text-[var(--action)] hover:bg-[#2b4b3c]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>จุดพลุ / ทดสอบโชว์ปีใหม่ 2027 พร้อมกัน</span>
        </button>
      )}
    </div>
  );
}
