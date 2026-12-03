"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, RotateCw, Sparkles } from "lucide-react";

const BASES = [
  { id: "bronze", label: "สำริดลายไทย", color: "from-[#6b4f32] via-[#3e2c1a] to-[#24180d]" },
  { id: "wood", label: "ไม้สักอุ่น", color: "from-[#7a4b2a] via-[#4d2d18] to-[#2b170b]" },
  { id: "gold", label: "ทองแชมเปญ", color: "from-[#d4a553] via-[#9b7028] to-[#5e4112]" },
] as const;

const OBJECTS = [
  { id: "tree", label: "ต้นคริสต์มาส" },
  { id: "cabin", label: "บ้านหิมะ" },
  { id: "reindeer", label: "กวางเรนเดียร์" },
  { id: "watarun", label: "พระปรางค์วัดอรุณฯ" },
] as const;

interface SnowFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface SnowGlobeWorkshopProps {
  initialBase?: (typeof BASES)[number]["id"];
  initialObject?: (typeof OBJECTS)[number]["id"];
  initialMessage?: string;
  readOnly?: boolean;
}

export function SnowGlobeWorkshop({
  initialBase = "bronze",
  initialObject = "tree",
  initialMessage = "Merry Christmas 2026",
  readOnly = false,
}: SnowGlobeWorkshopProps) {
  const [base, setBase] = useState<(typeof BASES)[number]["id"]>(initialBase);
  const [sceneObj, setSceneObj] = useState<(typeof OBJECTS)[number]["id"]>(initialObject);
  const [message, setMessage] = useState(initialMessage);
  const [angle, setAngle] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  async function handleCreateLink() {
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/globes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseStyle: base,
          sceneObj,
          message,
          visibility: "link",
        }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        setShareUrl(`${window.location.origin}/globes/${data.token}`);
      }
    } finally {
      setSaving(false);
    }
  }

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flakesRef = useRef<SnowFlake[]>([]);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const shakeEnergyRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 280;
    const cx = size / 2;
    const cy = size / 2;
    const radius = 122;

    if (flakesRef.current.length === 0) {
      flakesRef.current = Array.from({ length: 75 }, (_, i) => {
        const a = (i * 137.5 * Math.PI) / 180;
        const dist = Math.sqrt((i + 1) / 75) * (radius - 12);
        return {
          x: cx + Math.cos(a) * dist,
          y: cy + Math.sin(a) * dist,
          vx: (Math.random() - 0.5) * 0.4,
          vy: 0.35 + Math.random() * 0.55,
          r: i % 5 === 0 ? 3 : i % 2 === 0 ? 2 : 1.3,
          alpha: 0.45 + Math.random() * 0.5,
        };
      });
    }

    let rafId = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function tick() {
      if (!ctx) return;
      ctx.clearRect(0, 0, size, size);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      const energy = shakeEnergyRef.current;
      shakeEnergyRef.current = Math.max(0, energy * 0.965);

      for (const f of flakesRef.current) {
        if (!reduced) {
          if (energy > 0.15) {
            f.vx += (Math.random() - 0.5) * energy * 1.4;
            f.vy -= Math.random() * energy * 1.1;
          }
          f.vy += 0.035;
          f.vx *= 0.985;
          f.vy = Math.max(-4.5, Math.min(1.6, f.vy));
          f.x += f.vx;
          f.y += f.vy;

          const dx = f.x - cx;
          const dy = f.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist > radius - 6) {
            const nx = dx / dist;
            const ny = dy / dist;
            f.x = cx + nx * (radius - 6);
            f.y = cy + ny * (radius - 6);
            if (ny > 0.55 && energy < 0.2) {
              // Respawn gently at top for continuous calm snowfall
              f.y = cy - radius + 14 + Math.random() * 20;
              f.x = cx + (Math.random() - 0.5) * radius * 1.1;
              f.vy = 0.35 + Math.random() * 0.45;
              f.vx = (Math.random() - 0.5) * 0.3;
            } else {
              f.vx *= -0.5;
              f.vy *= -0.4;
            }
          }
        }

        ctx.fillStyle = `rgba(255, 250, 240, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  function triggerShake() {
    shakeEnergyRef.current = 3.6;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 600);
  }

  const baseStyle = BASES.find((b) => b.id === base) ?? BASES[0];

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)] lg:px-8">
      {/* Interactive 360° Globe Stage */}
      <section className="flex flex-col items-center justify-center gap-5 rounded-2xl border border-[var(--border)] bg-[radial-gradient(ellipse_at_center,#1e3c2f,#10251f_72%)] p-6 shadow-2xl">
        <div
          role="application"
          aria-label="ลูกแก้วหิมะ ลากซ้ายขวาเพื่อหมุน 360 องศา"
          onPointerDown={(e) => {
            dragRef.current = { active: true, lastX: e.clientX };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            const dx = e.clientX - dragRef.current.lastX;
            dragRef.current.lastX = e.clientX;
            setAngle((a) => (a + dx * 0.9) % 360);
          }}
          onPointerUp={() => {
            dragRef.current.active = false;
          }}
          className={`relative flex cursor-grab select-none flex-col items-center active:cursor-grabbing ${
            shaking ? "animate-bounce" : ""
          }`}
        >
          {/* Glass Sphere */}
          <div className="relative h-[280px] w-[280px] overflow-hidden rounded-full border-2 border-[#fff3de44] bg-[radial-gradient(circle_at_32%_25%,#2d5d6b_0%,#14333d_55%,#0b1d24_100%)] shadow-[inset_0_0_40px_rgba(255,243,222,0.18),0_20px_40px_rgba(0,0,0,0.55)]">
            {/* Inner Rotating Diorama */}
            <div
              className="pointer-events-none absolute inset-0 flex items-end justify-center pb-10 transition-transform duration-75"
              style={{
                transform: `perspective(600px) rotateY(${angle}deg)`,
              }}
            >
              <div className="flex flex-col items-center">
                {sceneObj === "tree" && (
                  <svg viewBox="0 0 120 140" className="h-36 w-32 drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]">
                    <polygon points="60,8 28,58 44,58 18,100 40,100 12,130 108,130 80,100 102,100 76,58 92,58" fill="#1e5638" />
                    <circle cx="60" cy="12" r="6" fill="#f2c572" />
                    <circle cx="48" cy="54" r="4" fill="#ff91b3" />
                    <circle cx="72" cy="70" r="4" fill="#f2c572" />
                    <circle cx="42" cy="96" r="4.5" fill="#f2c572" />
                    <circle cx="78" cy="108" r="4.5" fill="#c8394f" />
                  </svg>
                )}
                {sceneObj === "cabin" && (
                  <svg viewBox="0 0 140 120" className="h-32 w-36 drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]">
                    <polygon points="70,18 18,62 122,62" fill="#e8f0f2" />
                    <rect x="30" y="60" width="80" height="52" rx="4" fill="#5e3a22" />
                    <rect x="44" y="74" width="18" height="18" rx="2" fill="#ffd989" />
                    <rect x="78" y="74" width="18" height="18" rx="2" fill="#ffd989" />
                  </svg>
                )}
                {sceneObj === "reindeer" && (
                  <svg viewBox="0 0 140 130" className="h-32 w-36 drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]">
                    <ellipse cx="70" cy="84" rx="28" ry="18" fill="#8d5b34" />
                    <circle cx="96" cy="54" r="14" fill="#9c683d" />
                    <circle cx="108" cy="54" r="4" fill="#d93848" />
                    <path d="M90 42 L84 22 M96 40 L104 20" stroke="#e8c896" strokeWidth="4" strokeLinecap="round" />
                    <rect x="52" y="96" width="7" height="24" rx="3" fill="#6d4323" />
                    <rect x="82" y="96" width="7" height="24" rx="3" fill="#6d4323" />
                  </svg>
                )}
                {sceneObj === "watarun" && (
                  <svg viewBox="0 0 140 140" className="h-36 w-36 drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]">
                    <polygon points="70,12 58,64 82,64" fill="#f2c572" />
                    <polygon points="70,40 42,126 98,126" fill="#e5b868" />
                    <polygon points="34,76 24,126 44,126" fill="#c99a4b" />
                    <polygon points="106,76 96,126 116,126" fill="#c99a4b" />
                  </svg>
                )}
              </div>
            </div>

            {/* Snow ground mound */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 rounded-t-[50%] bg-gradient-to-b from-[#fffaf0] to-[#cfdce0]" />

            {/* Multi-size physics snow canvas */}
            <canvas
              ref={canvasRef}
              width={280}
              height={280}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            {/* Specular glass reflection */}
            <div
              className="pointer-events-none absolute inset-3 rounded-full border-l-4 border-t-4 border-white/25"
              aria-hidden="true"
            />
          </div>

          {/* Sculpted Base with Inscription */}
          <div
            className={`-mt-6 flex min-h-20 w-56 flex-col items-center justify-center rounded-b-2xl rounded-t-lg border border-[#f2c57255] bg-gradient-to-b ${baseStyle.color} px-4 py-3 text-center shadow-2xl`}
          >
            <span className="line-clamp-2 text-xs font-bold tracking-wide text-[#fff3de]">
              {message.trim() || "Christmas 2026"}
            </span>
            <span className="mt-0.5 text-[10px] text-[#f2c572]">
              มุมหมุน {Math.round(((angle % 360) + 360) % 360)}°
            </span>
          </div>
        </div>

        {/* Accessible Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setAngle((a) => a - 30)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3.5 text-xs font-bold text-[var(--text)] hover:border-[var(--action)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            หมุนซ้าย
          </button>
          <button
            type="button"
            onClick={triggerShake}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            เขย่าลูกแก้ว
          </button>
          <button
            type="button"
            onClick={() => setAngle((a) => a + 30)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3.5 text-xs font-bold text-[var(--text)] hover:border-[var(--action)]"
          >
            หมุนขวา
            <RotateCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Customization Panel */}
      {!readOnly && (
        <section className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-xl">
          <h2 className="text-xl font-bold text-[var(--text)]">แต่งลูกแก้วหิมะ</h2>
          <p className="text-xs text-[var(--muted)]">
            ลากนิ้วหรือเมาส์ซ้าย–ขวาบนลูกแก้วเพื่อหมุนดู 360° และกดเขย่าซ้ำได้ตลอดเวลา
          </p>

          <fieldset>
            <legend className="mb-2 text-xs font-bold text-[var(--muted)]">วัตถุในลูกแก้ว</legend>
            <div className="grid grid-cols-2 gap-2">
              {OBJECTS.map((obj) => (
                <button
                  key={obj.id}
                  type="button"
                  onClick={() => setSceneObj(obj.id)}
                  aria-pressed={sceneObj === obj.id}
                  className={`min-h-11 rounded-xl border px-3 text-xs font-semibold transition ${
                    sceneObj === obj.id
                      ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                      : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                  }`}
                >
                  {obj.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-xs font-bold text-[var(--muted)]">ฐานลูกแก้ว</legend>
            <div className="grid grid-cols-3 gap-2">
              {BASES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBase(b.id)}
                  aria-pressed={base === b.id}
                  className={`min-h-11 rounded-xl border px-2 text-xs font-semibold transition ${
                    base === b.id
                      ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                      : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>ข้อความบนฐานลูกแก้ว</span>
            <input
              type="text"
              maxLength={40}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="เช่น สุขสันต์วันคริสต์มาส 2026"
              className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal text-[var(--text)]"
            />
          </label>

          <button
            type="button"
            disabled={saving}
            onClick={handleCreateLink}
            className="mt-1 min-h-12 w-full rounded-xl bg-[var(--action)] text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)] disabled:opacity-60"
          >
            {saving ? "กำลังสร้างลิงก์…" : "สร้างลิงก์ส่งลูกแก้วให้เพื่อน"}
          </button>

          {shareUrl && (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--success)]/40 bg-[var(--night)] p-2.5 text-xs">
              <input
                type="url"
                readOnly
                value={shareUrl}
                aria-label="ลิงก์ลูกแก้วหิมะ"
                className="min-w-0 flex-1 bg-transparent text-[var(--text)] outline-none"
              />
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(shareUrl)}
                className="shrink-0 rounded-lg bg-[var(--action)] px-2.5 py-1.5 font-bold text-[var(--action-ink)]"
              >
                คัดลอก
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
