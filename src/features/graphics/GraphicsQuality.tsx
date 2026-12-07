"use client";

export type GraphicsQuality = "auto" | "low" | "medium" | "high";
const options = {
  auto: "อัตโนมัติ · Auto",
  low: "ต่ำ · Low",
  medium: "กลาง · Medium",
  high: "สูง · High",
} as const;

export function GraphicsQualitySelect({ quality, onChange }: {
  quality: GraphicsQuality;
  onChange: (quality: GraphicsQuality) => void;
}) {
  return <label className="inline-flex min-h-11 items-center gap-2 text-xs text-[var(--muted)]">
    กราฟิก · Graphics
    <select value={quality} onChange={event => onChange(event.currentTarget.value as GraphicsQuality)}
      className="min-h-10 rounded-lg border border-[var(--border)] bg-[var(--night)] px-2 text-[var(--text)]">
      {Object.entries(options).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  </label>;
}
