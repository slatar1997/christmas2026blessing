"use client";

import { captureWorkshopDraft, useDraftField } from "@/lib/client/workshopDraft";
import { useUnsavedDraft } from "@/lib/client/useUnsavedDraft";

import { Feedback, LoadingSpinner } from "@/components/ui/FestivalControls";
import { ShareButton } from "@/components/ui/ShareButton";
import { rememberGiftItem } from "@/features/gifts/giftLibrary";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, Shuffle, Sparkles } from "lucide-react";
import styles from "./snow-globe.module.css";

const BASES = [
  { id: "bronze", label: "สำริดลายไทย", color: "#6b4f32" },
  { id: "wood", label: "ไม้สักอุ่น", color: "#7a4b2a" },
  { id: "gold", label: "ทองแชมเปญ", color: "#d4a553" },
] as const;

import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { DEFAULT_SNOW_COLOR, GLOBE_OBJECTS, positionInGlobe, type GlobeObject, type GlobeObjectId } from "./globeLayout";

const SnowGlobeScene = dynamic(() => import("./SnowGlobeScene"), { ssr: false });

const START_POSITIONS: Record<GlobeObjectId, { x: number; z: number }> = {
  tree: { x: -0.33, z: 0.07 },
  cabin: { x: 0.34, z: 0.16 },
  reindeer: { x: -0.43, z: 0.40 },
  snowman: { x: 0.38, z: 0.46 },
  heart: { x: 0.06, z: 0.57 },
  boy: { x: -0.59, z: -0.12 },
  girl: { x: -0.33, z: -0.41 },
  gnome: { x: 0.05, z: -0.55 },
  santa: { x: 0.38, z: -0.40 },
  gingerbread: { x: 0.60, z: -0.12 },
};
const MIN_ZOOM = 0.76;
const MAX_ZOOM = 1.65;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

interface SnowGlobeWorkshopProps {
  initialBase?: (typeof BASES)[number]["id"];
  initialObjects?: GlobeObject[];
  initialMessage?: string;
  initialSnowColor?: string;
  readOnly?: boolean;
}

export function SnowGlobeWorkshop({
  initialBase = "bronze",
  initialObjects = [],
  initialMessage = "Merry Christmas 2026",
  initialSnowColor = DEFAULT_SNOW_COLOR,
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
  const [message, setMessage] = useDraftField("globe", "message", initialMessage, { enabled: !readOnly });
  const [snowColor, setSnowColor] = useState(initialSnowColor);
  const [spinning, setSpinning] = useState(false);
  const [dragAngle, setDragAngle] = useState<number | null>(null);
  const [pitch, setPitch] = useState(6);
  const [zoom, setZoom] = useState(1);
  const angleRef = useRef(0);
  const dragged = useRef(false);
  const [shaking, setShaking] = useState(false);
  const saveLock = useRef(false);
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  const draft = JSON.stringify([base, objects, message, snowColor]);
  const markDraftSaved = useUnsavedDraft(draft, !readOnly);

  async function handleCreateLink() {
    if (saveLock.current) return;
    saveLock.current = true;
    const clearSavedDraft = captureWorkshopDraft("globe");
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/globes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseStyle: base,
          objects,
          snowColor,
          message,
          visibility: "link",
        }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        rememberGiftItem("globes", data.token, message);
        setShareUrl(`${window.location.origin}/globes/${data.token}`);
        markDraftSaved(draft);
        clearSavedDraft();
      } else {
        setError(data.error ?? "สร้างลิงก์ไม่สำเร็จ ลองอีกครั้ง");
      }
    } catch {
      setError("เชื่อมต่อไม่สำเร็จ ลองอีกครั้ง");
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  const surface = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const shakeTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(shakeTimer.current), []);
  useEffect(() => {
    const target = surface.current;
    if (!target) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 120 : 1);
      setZoom((current) => clamp(current * Math.exp(-delta * 0.0018), MIN_ZOOM, MAX_ZOOM));
    };
    target.addEventListener("wheel", wheel, { passive: false });
    return () => target.removeEventListener("wheel", wheel);
  }, []);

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
    setObjects((current) => current.some((object) => object.id === id)
      ? current
      : [...current, { id, ...START_POSITIONS[id] }]);
    setSelectedId(id);
  }

  const moveMode = moving && !readOnly;
  const availableObjects = GLOBE_OBJECTS.filter(({ id }) => !objects.some((object) => object.id === id));

  function addRandomObject() {
    const choice = availableObjects[Math.floor(Math.random() * availableObjects.length)];
    if (choice) selectOrAdd(choice.id);
  }

  function toggleSpin() {
    if (moveMode) return;
    setDragAngle(null);
    setSpinning((value) => !value);
  }

  function rotateBy(degrees: number, elevation = 0) {
    setSpinning(false);
    angleRef.current = ((angleRef.current + degrees) % 360 + 360) % 360;
    setDragAngle(angleRef.current);
    setPitch((current) => clamp(current + elevation, -24, 65));
  }

  function changeZoom(factor: number) {
    setZoom((current) => clamp(current * factor, MIN_ZOOM, MAX_ZOOM));
  }

  function resetView() {
    setSpinning(false);
    angleRef.current = 0;
    setDragAngle(0);
    setPitch(6);
    setZoom(1);
  }

  const baseStyle = BASES.find((b) => b.id === base) ?? BASES[0];

  return (
    <div className={`${styles.layout} ${readOnly ? styles.reader : ""}`}>
      <section className={styles.preview} aria-label="ตัวอย่างลูกแก้วหิมะ">
        <div
          ref={surface}
          role={moveMode ? "group" : "button"}
          tabIndex={moveMode ? undefined : 0}
          aria-label={moveMode ? "ลูกแก้วหิมะ ลากเพื่อย้ายวัตถุที่เลือก" : "หมุนลูกแก้วหิมะ"}
          aria-pressed={moveMode ? undefined : spinning}
          aria-describedby="globe-interaction"
          data-view-angle={dragAngle ?? 0}
          data-view-pitch={pitch}
          data-view-zoom={zoom}
          onClick={(event) => {
            if (event.detail === 0 || !dragged.current) toggleSpin();
          }}
          onKeyDown={(event) => {
            if (moveMode) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              rotateBy(event.key === "ArrowLeft" ? -22.5 : 22.5);
            } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              rotateBy(0, event.key === "ArrowUp" ? 8 : -8);
            } else if (["+", "=", "-"].includes(event.key)) {
              event.preventDefault();
              changeZoom(event.key === "-" ? 1 / 1.18 : 1.18);
            } else if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              if (!event.repeat) toggleSpin();
            }
          }}
          onPointerDown={(event) => {
            const active = pointers.current;
            if (event.button !== 0 || active.size >= 2) return;
            dragged.current = active.size > 0;
            event.currentTarget.setPointerCapture(event.pointerId);
            active.set(event.pointerId, { x: event.clientX, y: event.clientY });
          }}
          onPointerMove={(event) => {
            const active = pointers.current;
            const drag = active.get(event.pointerId);
            if (!drag) return;
            if (active.size === 2) {
              const other = [...active.entries()].find(([id]) => id !== event.pointerId)?.[1];
              if (other) {
                const previous = Math.hypot(drag.x - other.x, drag.y - other.y);
                const next = Math.hypot(event.clientX - other.x, event.clientY - other.y);
                if (previous > 4 && next > 4) changeZoom(next / previous);
              }
              drag.x = event.clientX;
              drag.y = event.clientY;
              return;
            }
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (!dragged.current && Math.hypot(dx, dy) < 5) return;
            dragged.current = true;
            drag.x = event.clientX;
            drag.y = event.clientY;
            if (moveMode) {
              const radians = angleRef.current * Math.PI / 180;
              const x = dx * 0.009 / zoom;
              const z = dy * 0.012 / zoom;
              moveSelected(x * Math.cos(radians) - z * Math.sin(radians), x * Math.sin(radians) + z * Math.cos(radians));
            } else {
              rotateBy(dx * 360 / Math.min(event.currentTarget.clientWidth, 540), dy * 0.3);
            }
          }}
          onLostPointerCapture={(event) => {
            pointers.current.delete(event.pointerId);
          }}
          className={`${styles.dragSurface} touch-none ${shaking && reduced ? "ring-2 ring-[var(--action)]" : ""}`}
        >
          <div className={styles.stage} data-globe-stage>
            <div aria-hidden="true" className={styles.fallback}>
              {objects.map((object) => (
                <span key={object.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 text-3xl"
                  style={{ left: `${50 + object.x * 32}%`, top: `${58 + object.z * 22}%` }}>
                  {GLOBE_OBJECTS.find((item) => item.id === object.id)?.symbol}
                </span>
              ))}
            </div>
            <SnowGlobeScene objects={objects} base={base} angleRef={angleRef} dragAngle={dragAngle} spinning={spinning}
              pitch={pitch} zoom={zoom} shake={shake} reduced={reduced} snowColor={snowColor} />
          </div>
        </div>

        <p className={styles.inscription} style={{ borderColor: baseStyle.color }}>{message.trim() || "Christmas 2026"}</p>
        <div className={styles.controls}>
          <div role="group" aria-label="ซูมลูกแก้ว" className={styles.zoomControls}>
            <button type="button" aria-label="ซูมออก" onClick={() => changeZoom(1 / 1.18)} disabled={zoom <= MIN_ZOOM}><Minus size={17} /></button>
            <button type="button" aria-label="ซูมเข้า" onClick={() => changeZoom(1.18)} disabled={zoom >= MAX_ZOOM}><Plus size={17} /></button>
            <button type="button" aria-label="คืนมุมมองเดิม" onClick={resetView}><RotateCcw size={16} /></button>
          </div>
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
            ลดเอฟเฟกต์
          </label>
        </div>
        <p id="globe-interaction" className={styles.hint}>
          {moveMode ? "ลากเพื่อย้ายวัตถุที่เลือก" : spinning ? "แตะลูกแก้วอีกครั้งเพื่อหยุดหมุน" : "ลากเพื่อหมุน · เลื่อนล้อเมาส์หรือกางสองนิ้วเพื่อซูม"}
        </p>
      </section>

      {!readOnly && (
        <section className={styles.panel}>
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
            <button
              type="button"
              onClick={addRandomObject}
              disabled={availableObjects.length === 0}
              className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3 text-sm font-semibold enabled:hover:border-[var(--action)] disabled:opacity-55"
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" />
              {availableObjects.length ? "สุ่มเพิ่มของ" : "เพิ่มของครบแล้ว"}
            </button>
            {selectedId && (
              <div className={styles.objectControls} role="group" aria-label="ควบคุมวัตถุที่เลือก">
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

          <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-semibold">
            สีเกล็ดหิมะ
            <input type="color" value={snowColor} onChange={(event) => setSnowColor(event.target.value)}
              className="h-11 w-16 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--night)] p-1" />
          </label>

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
            className="festival-button festival-button-primary mt-1 min-h-12 w-full gap-2 text-sm"
          >
            {saving && <LoadingSpinner />}
            {saving ? "กำลังสร้างลิงก์…" : "สร้างลิงก์ส่งลูกแก้วให้เพื่อน"}
          </button>

          {error && <Feedback tone="error">{error}</Feedback>}

          {shareUrl && <><Feedback tone="success">สร้างลิงก์ลูกแก้วหิมะแล้ว</Feedback><ShareButton title="ลูกแก้วหิมะ" url={shareUrl} /></>}
        </section>
      )}
    </div>
  );
}
