"use client";

import { RetentionNotice } from "@/components/ui/FestivalRetention";

import { GraphicsQualitySelect, type GraphicsQuality } from "@/features/graphics/GraphicsQuality";
import { captureWorkshopDraft, updateWorkshopReceipt, useDraftField } from "@/lib/client/workshopDraft";
import { useUnsavedDraft } from "@/lib/client/useUnsavedDraft";

import { Feedback, LoadingSpinner } from "@/components/ui/FestivalControls";
import { GiftAttachLink } from "@/features/gifts/GiftAttachLink";
import { ShareButton } from "@/components/ui/ShareButton";
import Link from "next/link";
import { forgetGiftItem, rememberGiftItem } from "@/features/gifts/giftLibrary";

import dynamic from "next/dynamic";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, Shuffle, Sparkles } from "lucide-react";
import styles from "./snow-globe.module.css";

import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import {
  clampGlobeTransform, maxGlobeScale, DEFAULT_SNOW_COLOR, GLOBE_BASES, GLOBE_LIMIT, GLOBE_OBJECTS, nextPlacement,
  readGlobeLayout, type GlobeBase, type GlobeObject, type GlobeObjectId, type GlobeVisibility,
} from "./globeLayout";
import { globeWrite } from "./globeRequest";

const SnowGlobeScene = dynamic(() => import("./SnowGlobeScene"), { ssr: false });
const MIN_ZOOM = 0.76;
const MAX_ZOOM = 1.65;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

interface SnowGlobeWorkshopProps {
  initialBase?: GlobeBase;
  initialToken?: string;
  initialVisibility?: GlobeVisibility;
  initialObjects?: GlobeObject[];
  initialMessage?: string;
  initialSnowColor?: string;
  readOnly?: boolean;
  giftDraft?: string;
}

export function SnowGlobeWorkshop({
  initialBase = "bronze",
  initialObjects = [],
  initialMessage = "",
  initialToken,
  initialVisibility = "link",
  initialSnowColor = DEFAULT_SNOW_COLOR,
  readOnly = false,
  giftDraft,
}: SnowGlobeWorkshopProps) {
  const id = useId();
  const draftKey = initialToken ? "globe-edit-" + initialToken : "globe";
  const options = { enabled: !readOnly };
  const [base, setBase] = useDraftField(draftKey, "base", initialBase, options);
  const [serializedObjects, setSerializedObjects] = useDraftField(draftKey, "objects", JSON.stringify(initialObjects), options);
  const objects = useMemo(() => {
    try { return readGlobeLayout(JSON.parse(serializedObjects)); } catch { return []; }
  }, [serializedObjects]);
  const [selectedId, setSelectedId] = useState<string | null>(initialObjects[0]?.key ?? null);
  const selected = objects.find(object => object.key === selectedId);
  const [moving, setMoving] = useState(false);
  const [shake, setShake] = useState(0);
  const [error, setError] = useState("");
  const systemReduced = useReducedMotion();
  const [lessMotion, setLessMotion] = useState(false);
  const reduced = systemReduced || lessMotion;
  const [message, setMessage] = useDraftField(draftKey, "message", initialMessage, options);
  const [snowColor, setSnowColor] = useDraftField(draftKey, "snow", initialSnowColor, options);
  const [visibility, setVisibility] = useDraftField(draftKey, "visibility", initialVisibility, options);
  const [submission, setSubmission] = useDraftField(draftKey, "submission", "", options);
  const [notice, setNotice] = useState("");
  const [spinning, setSpinning] = useState(false);
  const [dragAngle, setDragAngle] = useState<number | null>(null);
  const [pitch, setPitch] = useState(6);
  const [zoom, setZoom] = useState(1);
  const angleRef = useRef(0);
  const dragged = useRef(false);
  const [quality, setQuality] = useState<GraphicsQuality>("auto");
  const [inView, setInView] = useState(true);
  const [shaking, setShaking] = useState(false);
  const saveLock = useRef(false);
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useDraftField(draftKey, "receipt", "", { enabled: !readOnly && !initialToken });
  const [receiptToken, receiptVisibility] = receipt.split(":");
  const shareUrl = receiptVisibility === "link" ? "/globes/" + receiptToken : "";
  const completed = !!receiptToken && !initialToken;

  const draft = JSON.stringify({ baseStyle: base, objects, message, snowColor, visibility });
  const markDraftSaved = useUnsavedDraft(draft, !readOnly);

  async function handleCreateLink() {
    if (saveLock.current || completed) return;
    saveLock.current = true;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      let previous: { draft?: string; key?: string } = {};
      try { previous = JSON.parse(submission || "{}"); } catch { /* New request. */ }
      const key = previous.draft === draft && previous.key ? previous.key : crypto.randomUUID();
      setSubmission(JSON.stringify({ draft, key }));
      const clearSavedDraft = captureWorkshopDraft(draftKey);
      const res = await globeWrite({
        ...JSON.parse(draft), idempotencyKey: key,
        ...(initialToken ? { action: "edit", token: initialToken } : {}),
      });
      const data = await res.json();
      if (!res.ok || !data.token) throw new Error(data.error || "บันทึกไม่ได้ · Could not save");
      if (visibility === "private") forgetGiftItem("globes", data.token);
      else rememberGiftItem("globes", data.token, message || "ลูกแก้วหิมะ · Snow globe");
      setNotice("บันทึกลูกแก้วแล้ว · Snow globe saved");
      markDraftSaved(draft);
      clearSavedDraft();
      if (initialToken) updateWorkshopReceipt("globe", data.token, visibility);
      setReceipt(data.token + ":" + visibility);
    } catch (problem) {
      setError(problem instanceof Error && !(problem instanceof TypeError)
        ? problem.message
        : "เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง · Connection failed. Try again.");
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
      if (!event.ctrlKey && document.activeElement !== target) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 120 : 1);
      setZoom((current) => clamp(current * Math.exp(-delta * 0.0018), MIN_ZOOM, MAX_ZOOM));
    };
    target.addEventListener("wheel", wheel, { passive: false });
    const visibility = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    visibility.observe(target);
    return () => {
      visibility.disconnect();
      target.removeEventListener("wheel", wheel);
    };
  }, []);

  function triggerShake() {
    setShake((count) => count + 1);
    setShaking(true);
    window.clearTimeout(shakeTimer.current);
    shakeTimer.current = window.setTimeout(() => setShaking(false), 600);
  }

  function editObject(patch: Partial<GlobeObject>) {
    if (!selected || saving || completed) return;
    const next = clampGlobeTransform(selected, patch);
    setSerializedObjects(JSON.stringify(objects.map(object => object.key === next.key ? next : object)));
  }

  function moveSelected(dx: number, dz: number) {
    if (selected) editObject({ x: selected.x + dx, z: selected.z + dz });
  }

  function addObject(objectId: GlobeObjectId) {
    const next = nextPlacement(objectId, crypto.randomUUID(), objects);
    if (!next) return;
    setSerializedObjects(JSON.stringify([...objects, next]));
    setSelectedId(next.key);
  }

  const moveMode = moving && !!selected && !readOnly && !saving && !completed;
  const availableObjects = objects.length < GLOBE_LIMIT ? GLOBE_OBJECTS : [];

  function addRandomObject() {
    const choice = availableObjects[Math.floor(Math.random() * availableObjects.length)];
    if (choice) addObject(choice.id);
  }

  function toggleSpin() {
    if (moveMode || reduced) return;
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

  const baseStyle = GLOBE_BASES.find((b) => b.id === base) ?? GLOBE_BASES[0];

  return (
    <div className={`${styles.layout} ${readOnly ? styles.reader : ""}`}>
      <section className={styles.preview} aria-label="ตัวอย่างลูกแก้วหิมะ">
        <div
          ref={surface}
          role={moveMode ? "group" : "button"}
          tabIndex={moveMode ? undefined : 0}
          aria-label={moveMode ? "ลากเพื่อย้าย · Drag selected piece" : "หมุนลูกแก้วหิมะ · Orbit globe"}
          aria-pressed={moveMode ? undefined : spinning}
          aria-describedby={id + "-interaction"}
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
              <span className={styles.fallbackSnow} />
            </div>
            <p className={styles.fallbackLabel}>แสดงตัวอย่าง 3D เมื่อ WebGL พร้อม · 3D preview requires WebGL</p>
            <SnowGlobeScene quality={quality} inView={inView} objects={objects} base={baseStyle.id} engraving={message.trim()} angleRef={angleRef}
              dragAngle={dragAngle} spinning={spinning && !reduced} pitch={pitch} zoom={zoom} shake={shake}
              reduced={reduced} snowColor={snowColor} selectedKey={readOnly ? null : selectedId} />
          </div>
        </div>
        {message.trim() && <p className={styles.engraving} dir="auto"><span className="sr-only">ข้อความสลัก · Engraving </span>{message.trim()}</p>}
        <div className={styles.controls}>
          <button
          type="button"
          onClick={triggerShake}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          เขย่าลูกแก้ว · Shake
          </button>
        </div>
        <details className="festival-disclosure mt-2 w-full max-w-sm px-2">
          <summary className="text-sm">มุมมองและเอฟเฟกต์ · View and effects</summary>
          <div role="group" aria-label="ซูมลูกแก้ว" className={styles.zoomControls}>
            <button type="button" aria-label="ซูมออก · Zoom out" onClick={() => changeZoom(1 / 1.18)} disabled={zoom <= MIN_ZOOM}><Minus size={17} /></button>
            <button type="button" aria-label="ซูมเข้า · Zoom in" onClick={() => changeZoom(1.18)} disabled={zoom >= MAX_ZOOM}><Plus size={17} /></button>
            <button type="button" aria-label="คืนมุมมองเดิม · Reset view" onClick={resetView}><RotateCcw size={16} /></button>
          </div>
          <label className="flex min-h-11 items-center gap-2 text-xs text-[var(--muted)]">
            <input type="checkbox" checked={reduced} disabled={systemReduced} onChange={(event) => setLessMotion(event.target.checked)} />
            ลดเอฟเฟกต์ · Reduce motion
          </label>
        <div className="text-center"><GraphicsQualitySelect quality={quality} onChange={setQuality} /></div>
        </details>
        <p id={id + "-interaction"} className={styles.hint}>
          {moveMode ? "ลากเพื่อย้าย · Drag to move" : spinning ? "แตะเพื่อหยุด · Tap to stop" : "ลากเพื่อหมุน กางสองนิ้วเพื่อซูม · Drag to orbit, pinch to zoom"}
        </p>
      </section>

      {!readOnly && <section className={styles.panel} aria-label="แต่งลูกแก้วหิมะ · Snow globe workshop">
        <div className={styles.panelHeader}>
          <h2>แต่งลูกแก้วหิมะ</h2>
          <Link href="/globes/mine" className="inline-flex min-h-11 items-center text-sm text-[var(--action)]">ลูกแก้วของฉัน · My globes</Link>
        </div>
        {!completed && <fieldset disabled={saving} className={styles.editor}>
          <fieldset>
            <legend>ของตกแต่ง · Decorations <span> {objects.length}/{GLOBE_LIMIT}</span></legend>
            <div className={`${styles.catalog} ${styles.decorations}`}>
              {GLOBE_OBJECTS.map(object => <button key={object.id} type="button"
                className={styles.option}
                onClick={() => addObject(object.id)} disabled={objects.length >= GLOBE_LIMIT}>
                <span>{object.label}</span><small lang="en">{object.english}</small>
              </button>)}
            </div>
            <button type="button" className={styles.secondary} disabled={!availableObjects.length} onClick={addRandomObject}>
              <Shuffle size={16} aria-hidden="true" /> สุ่มเพิ่ม · Random
            </button>
          </fieldset>
          {objects.length > 0 && <fieldset>
            <legend>จัดวาง · Arrange</legend>
            <label className={styles.label}>ชิ้นที่เลือก · Selected piece
              <select value={selectedId ?? ""} onChange={event => { setSelectedId(event.target.value || null); }}>
                <option value="">เลือกชิ้นงาน · Select a piece</option>
                {objects.map((object, index) => <option key={object.key} value={object.key}>{index + 1}. {GLOBE_OBJECTS.find(item => item.id === object.id)?.label}</option>)}
              </select>
            </label>
            {selected && <>
              <div className={styles.objectControls}>
                <button type="button" aria-pressed={moving} className={styles.secondary} onClick={() => { setSpinning(false); setMoving(!moving); }}>
                  {moving ? "กลับไปหมุน · Orbit" : "ลากเพื่อย้าย · Drag to move"}
                </button>
                <button type="button" className={styles.secondary} onClick={() => {
                  setSerializedObjects(JSON.stringify(objects.filter(object => object.key !== selectedId)));
                  setSelectedId(null); setMoving(false);
                }}>ลบ · Remove</button>
              </div>
              <div className={styles.objectControls}>
                {([["ซ้าย · Left", -.06, 0], ["ขวา · Right", .06, 0], ["หน้า · Forward", 0, .06], ["หลัง · Back", 0, -.06]] as const)
                  .map(([label, x, z]) => <button type="button" key={label} className={styles.secondary} onClick={() => moveSelected(x,z)}>{label}</button>)}
              </div>
              <label className={styles.label}>หมุน · Rotation <input type="range" min="-180" max="180" step="5" value={selected.yaw}
                onChange={event => editObject({ yaw: Number(event.target.value) })} /></label>
              <label className={styles.label}>ขนาด · Size <input type="range" min="0" max={maxGlobeScale(selected)} step="any" value={selected.scale}
                onChange={event => editObject({ scale: Number(event.target.value) })} /></label>
            </>}
          </fieldset>}
          <details className="festival-disclosure">
            <summary>ฐานและหิมะ · Base &amp; snow</summary>
          <fieldset className="pb-3">
            <div className={styles.catalog}>
              {GLOBE_BASES.map(item => <button key={item.id} type="button" className={styles.option}
                aria-pressed={base === item.id} onClick={() => setBase(item.id)}>
                <span className={styles.swatch} style={{ backgroundColor: item.color }} />{item.label}
              </button>)}
            </div>
            <label className={styles.label}>ข้อความสลักบนฐาน · Base engraving
              <input maxLength={40} value={message} onChange={event => setMessage(event.target.value)} placeholder="ไม่บังคับ · Optional" />
            </label>
            <label className={styles.label}>สีหิมะ · Snow color<input type="color" value={snowColor} onChange={event => setSnowColor(event.target.value)} /></label>
          </fieldset>
          </details>
          <label className={styles.label}>การมองเห็น · Visibility
            <select value={visibility} onChange={event => setVisibility(event.target.value)}>
              <option value="link">ทุกคนที่มีลิงก์ · Anyone with link</option>
              <option value="gift_only">เฉพาะในของขวัญ · Gift only</option>
              <option value="private">ส่วนตัว · Private</option>
            </select>
          </label>
          <RetentionNotice className="basis-full" />
          <button type="button" className="festival-button festival-button-primary min-h-12 w-full" onClick={() => void handleCreateLink()}>
            {saving && <LoadingSpinner />}{saving ? "กำลังบันทึก · Saving…" : initialToken ? "บันทึกการแก้ไข · Save changes" : visibility === "link" ? "สร้างลิงก์ · Generate Link" : "บันทึกลูกแก้ว · Save globe"}
          </button>
        </fieldset>}
        {error && <Feedback tone="error">{error}</Feedback>}
        {notice && <Feedback tone="success">{notice}</Feedback>}
        {shareUrl && <ShareButton url={shareUrl} title="ลูกแก้วหิมะ · Snow globe" showLink />}
        {completed && <button type="button" className={styles.secondary} onClick={() => {
          setReceipt(""); setNotice(""); setError(""); setSubmission("");
          setSerializedObjects("[]"); setSelectedId(null); setMoving(false);
          setBase("bronze"); setMessage(""); setSnowColor(DEFAULT_SNOW_COLOR); setVisibility("link");
          markDraftSaved(JSON.stringify({ baseStyle: "bronze", objects: [], message: "", snowColor: DEFAULT_SNOW_COLOR, visibility: "link" }));
        }}>สร้างลูกแก้วใหม่ · New globe</button>}
        {receiptToken && receiptVisibility !== "private" && <GiftAttachLink kind="globes" token={receiptToken} gift={giftDraft} className={styles.secondary} />}
      </section>}
    </div>
  );
}
