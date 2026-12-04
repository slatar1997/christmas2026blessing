"use client";

import { ShareButton } from "@/components/ui/ShareButton";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";

const BASES = [
  { id: "bronze", label: "สำริดลายไทย", color: "from-[#6b4f32] via-[#3e2c1a] to-[#24180d]" },
  { id: "wood", label: "ไม้สักอุ่น", color: "from-[#7a4b2a] via-[#4d2d18] to-[#2b170b]" },
  { id: "gold", label: "ทองแชมเปญ", color: "from-[#d4a553] via-[#9b7028] to-[#5e4112]" },
] as const;

import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { GLOBE_OBJECTS, positionInGlobe, type GlobeObject, type GlobeObjectId } from "./globeLayout";

const SnowGlobeScene = dynamic(() => import("./SnowGlobeScene"), { ssr: false });

interface SnowGlobeWorkshopProps {
  initialBase?: (typeof BASES)[number]["id"];
  initialObjects?: GlobeObject[];
  initialMessage?: string;
  readOnly?: boolean;
}

export function SnowGlobeWorkshop({
  initialBase = "bronze",
  initialObjects = [{ id: "tree", x: 0, z: 0 }],
  initialMessage = "Merry Christmas 2026",
  readOnly = false,
}: SnowGlobeWorkshopProps) {
  const [base, setBase] = useState<(typeof BASES)[number]["id"]>(initialBase);
  const [objects, setObjects] = useState(initialObjects);
  const [selectedId, setSelectedId] = useState<GlobeObjectId | null>(initialObjects[0]?.id ?? null);
  const [moving, setMoving] = useState(false);
  const [shake, setShake] = useState(0);
  const [error, setError] = useState("");
  const systemReduced = useReducedMotion();
  const [lessMotion, setLessMotion] = useState(false);
  const reduced = systemReduced || lessMotion;
  const [message, setMessage] = useState(initialMessage);
  const [spinning, setSpinning] = useState(false);
  const [dragAngle, setDragAngle] = useState<number | null>(null);
  const angleRef = useRef(0);
  const dragged = useRef(false);
  const [shaking, setShaking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  async function handleCreateLink() {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/globes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseStyle: base,
          objects,
          message,
          visibility: "link",
        }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        setShareUrl(`${window.location.origin}/globes/${data.token}`);
      } else {
        setError(data.error ?? "สร้างลิงก์ไม่สำเร็จ ลองอีกครั้ง");
      }
    } catch {
      setError("เชื่อมต่อไม่สำเร็จ ลองอีกครั้ง");
    } finally {
      setSaving(false);
    }
  }

  const dragRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const shakeTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(shakeTimer.current), []);

  function triggerShake() {
    setShake((count) => count + 1);
    setShaking(true);
    window.clearTimeout(shakeTimer.current);
    shakeTimer.current = window.setTimeout(() => setShaking(false), 600);
  }

  function moveSelected(dx: number, dz: number) {
    setObjects((current) => current.map((object) => object.id === selectedId
      ? { ...object, ...positionInGlobe(object.x + dx, object.z + dz) }
      : object));
  }

  function selectOrAdd(id: GlobeObjectId) {
    if (!objects.some((object) => object.id === id)) {
      const angle = GLOBE_OBJECTS.findIndex((object) => object.id === id) * Math.PI / 2;
      setObjects((current) => [...current, { id, x: Math.cos(angle) * 0.57, z: Math.sin(angle) * 0.57 }]);
    }
    setSelectedId(id);
  }

  const moveMode = moving && !readOnly;

  function toggleSpin() {
    if (moveMode) return;
    setDragAngle(null);
    setSpinning((value) => !value);
  }

  const baseStyle = BASES.find((b) => b.id === base) ?? BASES[0];

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)] lg:px-8">
      {/* Interactive 360° Globe Stage */}
      <section className="flex flex-col items-center justify-center gap-5 rounded-2xl border border-[var(--border)] bg-[radial-gradient(ellipse_at_center,#1e3c2f,#10251f_72%)] p-6 shadow-2xl">
        <div
          role={moveMode ? "group" : "button"}
          tabIndex={moveMode ? undefined : 0}
          aria-label={moveMode ? "ลูกแก้วหิมะ ลากเพื่อย้ายวัตถุที่เลือก" : "หมุนลูกแก้วหิมะ"}
          aria-pressed={moveMode ? undefined : spinning}
          aria-describedby="globe-interaction"
          onClick={(event) => {
            if (event.detail === 0 || !dragged.current) toggleSpin();
          }}
          onKeyDown={(event) => {
            if (moveMode || (event.key !== "Enter" && event.key !== " ")) return;
            event.preventDefault();
            if (!event.repeat) toggleSpin();
          }}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            dragged.current = false;
            event.currentTarget.setPointerCapture(event.pointerId);
            dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
          }}
          onPointerMove={(event) => {
            const drag = dragRef.current;
            if (drag?.pointerId !== event.pointerId) return;
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (!dragged.current && Math.hypot(dx, dy) < 5) return;
            dragged.current = true;
            drag.x = event.clientX;
            drag.y = event.clientY;
            if (moveMode) {
              const radians = angleRef.current * Math.PI / 180;
              const x = dx * 0.009;
              const z = dy * 0.012;
              moveSelected(x * Math.cos(radians) - z * Math.sin(radians), x * Math.sin(radians) + z * Math.cos(radians));
            } else {
              setSpinning(false);
              angleRef.current = (angleRef.current + dx * 0.9) % 360;
              setDragAngle(angleRef.current);
            }
          }}
          onLostPointerCapture={(event) => {
            if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
          }}
          className={`relative flex cursor-grab select-none flex-col items-center rounded-[2rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--action)] active:cursor-grabbing ${moving && !readOnly ? "touch-none" : "touch-pan-y"} ${
            shaking && reduced ? "ring-2 ring-[var(--action)]" : ""
          }`}
        >
          <div className="relative aspect-square w-[min(76vw,340px)] overflow-hidden rounded-[2rem] bg-[#132c32]" data-globe-stage>
            <div aria-hidden="true" className="absolute inset-[13%] rounded-full border border-[#c6e9ef]/60 bg-[radial-gradient(circle_at_35%_20%,#386574,#162b39_72%)] shadow-inner">
              {objects.map((object) => (
                <span key={object.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 text-3xl"
                  style={{ left: `${50 + object.x * 32}%`, top: `${58 + object.z * 22}%` }}>
                  {GLOBE_OBJECTS.find((item) => item.id === object.id)?.symbol}
                </span>
              ))}
            </div>
            <SnowGlobeScene objects={objects} base={base} angleRef={angleRef} dragAngle={dragAngle} spinning={spinning} shake={shake} reduced={reduced} />
          </div>

          {/* Sculpted Base with Inscription */}
          <div
            className={`relative z-10 -mt-3 flex min-h-20 w-56 flex-col items-center justify-center rounded-b-2xl rounded-t-lg border border-[#f2c57255] bg-gradient-to-b ${baseStyle.color} px-4 py-3 text-center shadow-2xl`}
          >
            <span className="line-clamp-2 text-xs font-bold tracking-wide text-[#fff3de]">
              {message.trim() || "Christmas 2026"}
            </span>
          </div>
        </div>

        <p id="globe-interaction" className="text-center text-xs text-[var(--muted)]">
          {moveMode ? "ลากเพื่อย้ายวัตถุที่เลือก" : spinning ? "แตะลูกแก้วอีกครั้งเพื่อหยุดหมุน" : "แตะลูกแก้วเพื่อหมุน หรือลากเพื่อเปลี่ยนมุม"}
        </p>
        <button
          type="button"
          onClick={triggerShake}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          เขย่าลูกแก้ว
        </button>
        <label className="flex min-h-11 items-center gap-2 text-xs text-[var(--muted)]">
          <input type="checkbox" checked={reduced} disabled={systemReduced} onChange={(event) => setLessMotion(event.target.checked)} />
          ลดเอฟเฟกต์ลูกแก้ว
        </label>
      </section>

      {/* Customization Panel */}
      {!readOnly && (
        <section className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-xl">
          <h2 className="text-xl font-bold text-[var(--text)]">แต่งลูกแก้วหิมะ</h2>

          <fieldset>
            <legend className="mb-2 text-xs font-bold text-[var(--muted)]">วัตถุในลูกแก้ว</legend>
            <div className="grid grid-cols-2 gap-2">
              {GLOBE_OBJECTS.map((obj) => (
                <button
                  key={obj.id}
                  type="button"
                  onClick={() => selectOrAdd(obj.id)}
                  aria-pressed={selectedId === obj.id}
                  className={`min-h-11 rounded-xl border px-3 text-xs font-semibold transition ${
                    selectedId === obj.id
                      ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                      : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                  }`}
                >
                  {objects.some((object) => object.id === obj.id) ? obj.label : `เพิ่ม${obj.label}`}
                </button>
              ))}
            </div>
            {selectedId && (
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" aria-pressed={moving} onClick={() => {
                  setSpinning(false);
                  setMoving((value) => !value);
                }} className="min-h-11 rounded-lg border border-[var(--border)] px-3 text-xs">
                  {moving ? "กลับไปหมุนลูกแก้ว" : "ลากเพื่อย้ายวัตถุ"}
                </button>
                <button type="button" onClick={() => {
                  setObjects(objects.filter((object) => object.id !== selectedId));
                  setSelectedId(null);
                  setMoving(false);
                }} className="min-h-11 rounded-lg border border-[var(--border)] px-3 text-xs">
                  ลบชิ้นที่เลือก
                </button>
                {([["ซ้าย", -0.15, 0], ["ขวา", 0.15, 0], ["หน้า", 0, 0.15], ["หลัง", 0, -0.15]] as const).map(([label, x, z]) => (
                  <button type="button" key={label} onClick={() => moveSelected(x, z)} className="min-h-11 rounded-lg border border-[var(--border)] px-3 text-xs">ย้าย{label}</button>
                ))}
              </div>
            )}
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

          {error && <p role="alert" className="text-sm text-[var(--text)]">{error}</p>}

          {shareUrl && <ShareButton title="ลูกแก้วหิมะ" url={shareUrl} />}
        </section>
      )}
    </div>
  );
}
