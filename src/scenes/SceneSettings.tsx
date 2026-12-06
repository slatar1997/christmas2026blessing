
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Camera, Maximize, Minimize, RotateCcw, Settings2 } from "lucide-react";
import { DEFAULT_SCENE_PREFERENCES, QUALITY_LEVELS, SNOW_LEVELS, type EffectQuality, type ScenePreferences } from "./scenePreferences";

const levelLabels = {
  off: "ปิด · Off", auto: "อัตโนมัติ · Auto", low: "ต่ำ · Low", medium: "ปานกลาง · Medium", high: "สูง · High",
};

export function SceneSettings({ preferences, quality, onSave, fullscreen, onFullscreen, onPhoto, suspended }: {
  preferences: ScenePreferences;
  quality: EffectQuality;
  onSave: (value: ScenePreferences) => void;
  fullscreen: "native" | "immersive" | null;
  onFullscreen: () => void;
  onPhoto: () => void;
  suspended: boolean;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const snowSelect = useRef<HTMLSelectElement>(null);
  const id = useId();
  const title = useId();

  useEffect(() => {
    if (!open || suspended) return;
    snowSelect.current?.focus({ preventScroll: true });
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !wrap.current?.contains(event.target)) setOpen(false);
    }
    window.addEventListener("pointerdown", outside);
    return () => window.removeEventListener("pointerdown", outside);
  }, [open, suspended]);

  function dismiss() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return <div ref={wrap} data-scene-settings className="pointer-events-auto relative"
    onKeyDown={event => {
      if (event.key !== "Escape" || !open) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    }}>
    <button ref={trigger} type="button" onClick={() => open ? dismiss() : setOpen(true)}
      aria-label="ตั้งค่าฉาก · Scene settings" aria-expanded={open} aria-controls={open ? id : undefined}
      className="festival-icon-button rounded-full bg-[var(--night)]/95 text-[var(--action)] shadow-lg">
      <Settings2 size={18} aria-hidden="true" />
    </button>

    {open && <section id={id} role="dialog" aria-labelledby={title} data-settings-panel
      className="absolute right-0 top-[calc(100%+0.45rem)] z-30 grid max-h-[min(25rem,calc(100dvh-8.5rem))] w-[min(17.25rem,calc(100vw-1.5rem))] gap-2 overflow-y-auto overscroll-contain rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-3 text-[var(--text)] shadow-2xl">
      <h2 id={title} className="text-sm font-bold">ตั้งค่าฉาก · Scene settings</h2>

      <label className="grid gap-1 text-xs font-semibold">ความหนาแน่นของหิมะ · Snow intensity
        <select ref={snowSelect} value={preferences.snow}
          onChange={event => onSave({ ...preferences, snow: event.target.value as ScenePreferences["snow"] })}
          className="min-h-11 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--night)] px-2 text-sm">
          {SNOW_LEVELS.map(level => <option key={level} value={level}>{levelLabels[level]}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-xs font-semibold">คุณภาพเอฟเฟกต์ · Effects quality
        <select value={preferences.quality}
          onChange={event => onSave({ ...preferences, quality: event.target.value as ScenePreferences["quality"] })}
          className="min-h-11 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--night)] px-2 text-sm">
          {QUALITY_LEVELS.map(level => <option key={level} value={level}>{levelLabels[level]}</option>)}
        </select>
      </label>
      {preferences.quality === "auto" && <p className="text-xs text-[var(--muted)]">คุณภาพที่ใช้อยู่ · Current quality {levelLabels[quality]}</p>}

      <label className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-2 text-sm">
        เสริมแสงต้นไม้ · Tree lighting
        <input type="checkbox" checked={preferences.lights}
          onChange={event => onSave({ ...preferences, lights: event.target.checked })} className="size-4 shrink-0 accent-[var(--action)]" />
      </label>
      <label className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-2 text-sm">
        ประกายและดาว · Sparkles &amp; halo
        <input type="checkbox" checked={preferences.sparkles}
          onChange={event => onSave({ ...preferences, sparkles: event.target.checked })} className="size-4 shrink-0 accent-[var(--action)]" />
      </label>

      <button type="button" onClick={onFullscreen} aria-pressed={fullscreen !== null}
        className="festival-button festival-button-secondary justify-start gap-2 px-2.5 text-xs">
        {fullscreen ? <Minimize size={16} aria-hidden="true" /> : <Maximize size={16} aria-hidden="true" />}
        {fullscreen === "immersive" ? "ออกจากเต็มพื้นที่ · Exit immersive view"
          : fullscreen === "native" ? "ออกจากเต็มจอ · Exit fullscreen" : "เต็มจอ · Fullscreen"}
      </button>
      <button type="button" onClick={onPhoto} className="festival-button festival-button-secondary justify-start gap-2 px-2.5 text-xs">
        <Camera size={16} aria-hidden="true" /> โหมดถ่ายภาพ · Photo mode
      </button>
      <button type="button" onClick={() => onSave(DEFAULT_SCENE_PREFERENCES)}
        className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-left text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]">
        <RotateCcw size={15} aria-hidden="true" /> คืนค่าเริ่มต้น · Reset defaults
      </button>
    </section>}
  </div>;
}

