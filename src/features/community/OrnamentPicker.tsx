
"use client";

import { useId } from "react";
import { OrnamentArt } from "./OrnamentArt";
import { getOrnamentVariant, ORNAMENT_CATALOG, ORNAMENT_COLORS, ornamentValue, type OrnamentColor } from "./ornaments";

export function OrnamentPicker({ value, disabled, onChange }: {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const selected = getOrnamentVariant(value) ?? getOrnamentVariant("cranberry")!;
  const colors: readonly OrnamentColor[] = selected.shape.colors;
  const legend = useId();

  return <div className="space-y-3">
    <fieldset disabled={disabled} className="min-w-0">
      <legend id={legend} className="mb-2 text-xs font-bold">รูปทรง · Shape</legend>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-labelledby={legend}>
        {ORNAMENT_CATALOG.map(shape => {
          const active = selected.shape.id === shape.id;
          const firstColor: OrnamentColor | null = shape.colors[0] ?? null;
          const thumbnail = active ? value : ornamentValue(shape, firstColor);
          return <button key={shape.id} type="button" aria-pressed={active} aria-label={shape.th + " · " + shape.en}
            title={shape.en} onClick={() => { if (!active) onChange(thumbnail); }}
            className={"festival-button min-w-0 flex-col gap-1 rounded-lg border px-1 py-1.5 text-center text-[0.7rem] leading-tight " +
              (active ? "border-[var(--action)] bg-[var(--action)]/15 text-[var(--action)]" : "border-[var(--border)] bg-[var(--raised)]")}>
            <span className="block size-8" aria-hidden="true"><OrnamentArt value={thumbnail} /></span>
            <span className="break-words">{shape.th}</span>
          </button>;
        })}
      </div>
    </fieldset>

    {colors.length > 1 && <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1 text-xs font-bold">สี · Color</legend>
      <div className="flex flex-wrap gap-0.5">
        {colors.map(color => <button key={color} type="button" aria-pressed={selected.color === color}
          title={ORNAMENT_COLORS[color].th + " · " + ORNAMENT_COLORS[color].en}
          aria-label={ORNAMENT_COLORS[color].th + " · " + ORNAMENT_COLORS[color].en}
          onClick={() => onChange(ornamentValue(selected.shape, color))}
          className="grid size-11 place-items-center rounded-full border-2 border-transparent aria-pressed:border-[var(--action)]">
          <span aria-hidden="true" className="size-6 rounded-full border border-white/40 shadow-sm" style={{ background: ORNAMENT_COLORS[color].hex }} />
        </button>)}
      </div>
    </fieldset>}

    <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--night)]/70 px-2 py-1.5">
      <span className="block size-10 shrink-0" aria-hidden="true"><OrnamentArt value={value} /></span>
      <span aria-live="polite" className="min-w-0 text-xs">
        {selected.shape.th} <span lang="en">· {selected.shape.en}</span>
        {selected.color && <span className="block text-[var(--muted)]">{ORNAMENT_COLORS[selected.color].th} · {ORNAMENT_COLORS[selected.color].en}</span>}
      </span>
    </div>
  </div>;
}

