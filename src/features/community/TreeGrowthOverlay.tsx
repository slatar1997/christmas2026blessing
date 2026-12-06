"use client";

import type { CSSProperties } from "react";
import type { EffectQuality } from "@/scenes/scenePreferences";
import type { TreeGrowth } from "./wishes";

interface LightPoint {
  x: number;
  y: number;
  minLevel: TreeGrowth["level"];
  tone: "gold" | "amber" | "champagne" | "crimson";
  size: number;
  delay: number;
  duration: number;
}

// Normalized coordinates inside treeBounds forming natural pine-bough garlands (no tree resizing).
const FAIRY_LIGHTS: readonly LightPoint[] = [
  // Baseline light stays visible before the first wish.
  { x: 0.44, y: 0.78, minLevel: 1, tone: "gold", size: 6, delay: 0.2, duration: 3.4 },
  { x: 0.62, y: 0.74, minLevel: 2, tone: "amber", size: 5, delay: 1.1, duration: 3.8 },
  { x: 0.35, y: 0.64, minLevel: 2, tone: "gold", size: 4.5, delay: 0.6, duration: 3.1 },
  { x: 0.56, y: 0.60, minLevel: 1, tone: "champagne", size: 5, delay: 1.8, duration: 3.5 },
  { x: 0.48, y: 0.46, minLevel: 1, tone: "gold", size: 5, delay: 0.9, duration: 3.2 },
  { x: 0.68, y: 0.82, minLevel: 2, tone: "amber", size: 5, delay: 2.1, duration: 3.9 },
  { x: 0.29, y: 0.80, minLevel: 2, tone: "gold", size: 4.5, delay: 1.5, duration: 3.3 },
  { x: 0.52, y: 0.32, minLevel: 1, tone: "champagne", size: 4, delay: 0.4, duration: 3.0 },

  // Level 3 (>25–50%): expanded golden garland
  { x: 0.40, y: 0.54, minLevel: 3, tone: "amber", size: 5, delay: 0.5, duration: 2.9 },
  { x: 0.65, y: 0.52, minLevel: 3, tone: "gold", size: 5, delay: 1.4, duration: 3.2 },
  { x: 0.46, y: 0.38, minLevel: 3, tone: "champagne", size: 4.5, delay: 2.0, duration: 2.8 },
  { x: 0.58, y: 0.42, minLevel: 3, tone: "gold", size: 4.5, delay: 0.8, duration: 3.4 },
  { x: 0.32, y: 0.72, minLevel: 3, tone: "champagne", size: 5, delay: 1.7, duration: 3.1 },
  { x: 0.72, y: 0.68, minLevel: 3, tone: "amber", size: 5, delay: 0.3, duration: 3.6 },
  { x: 0.50, y: 0.68, minLevel: 3, tone: "gold", size: 5, delay: 2.4, duration: 3.0 },
  { x: 0.44, y: 0.26, minLevel: 3, tone: "gold", size: 4, delay: 1.2, duration: 2.9 },
  { x: 0.56, y: 0.24, minLevel: 3, tone: "amber", size: 4, delay: 0.7, duration: 3.3 },
  { x: 0.24, y: 0.84, minLevel: 3, tone: "gold", size: 5, delay: 1.9, duration: 3.5 },

  // Level 4 (>50–75%): fuller multi-tone festive lights
  { x: 0.38, y: 0.45, minLevel: 4, tone: "crimson", size: 4.5, delay: 0.6, duration: 2.7 },
  { x: 0.62, y: 0.62, minLevel: 4, tone: "crimson", size: 5, delay: 1.3, duration: 3.0 },
  { x: 0.49, y: 0.18, minLevel: 4, tone: "champagne", size: 4.5, delay: 0.4, duration: 2.6 },
  { x: 0.34, y: 0.58, minLevel: 4, tone: "gold", size: 5, delay: 2.2, duration: 2.9 },
  { x: 0.68, y: 0.58, minLevel: 4, tone: "champagne", size: 5, delay: 1.0, duration: 3.2 },
  { x: 0.53, y: 0.52, minLevel: 4, tone: "amber", size: 5, delay: 1.6, duration: 2.8 },
  { x: 0.41, y: 0.72, minLevel: 4, tone: "gold", size: 5, delay: 0.9, duration: 3.1 },
  { x: 0.59, y: 0.82, minLevel: 4, tone: "crimson", size: 5, delay: 2.0, duration: 3.4 },
  { x: 0.76, y: 0.78, minLevel: 4, tone: "gold", size: 5, delay: 0.2, duration: 3.0 },
  { x: 0.46, y: 0.86, minLevel: 4, tone: "champagne", size: 5, delay: 1.5, duration: 3.3 },

  // Level 5 (>75–<100%): rich shimmering garland across all tiers
  { x: 0.50, y: 0.13, minLevel: 5, tone: "gold", size: 4.5, delay: 0.3, duration: 2.4 },
  { x: 0.42, y: 0.31, minLevel: 5, tone: "champagne", size: 4.5, delay: 1.1, duration: 2.7 },
  { x: 0.59, y: 0.33, minLevel: 5, tone: "crimson", size: 4.5, delay: 1.8, duration: 2.9 },
  { x: 0.31, y: 0.49, minLevel: 5, tone: "gold", size: 4.5, delay: 0.7, duration: 2.6 },
  { x: 0.69, y: 0.47, minLevel: 5, tone: "amber", size: 4.5, delay: 2.1, duration: 2.8 },
  { x: 0.27, y: 0.68, minLevel: 5, tone: "champagne", size: 5, delay: 1.4, duration: 3.0 },
  { x: 0.74, y: 0.73, minLevel: 5, tone: "champagne", size: 5, delay: 0.5, duration: 2.7 },
  { x: 0.36, y: 0.85, minLevel: 5, tone: "amber", size: 5, delay: 1.9, duration: 3.1 },
  { x: 0.64, y: 0.86, minLevel: 5, tone: "gold", size: 5, delay: 0.9, duration: 2.8 },
  { x: 0.52, y: 0.77, minLevel: 5, tone: "champagne", size: 5.5, delay: 1.6, duration: 2.5 },

  // Level 6 (100%): crown brilliance & outer shimmer
  { x: 0.47, y: 0.10, minLevel: 6, tone: "champagne", size: 5, delay: 0.2, duration: 2.2 },
  { x: 0.54, y: 0.10, minLevel: 6, tone: "gold", size: 5, delay: 1.0, duration: 2.3 },
  { x: 0.39, y: 0.22, minLevel: 6, tone: "champagne", size: 4.5, delay: 0.6, duration: 2.4 },
  { x: 0.61, y: 0.22, minLevel: 6, tone: "gold", size: 4.5, delay: 1.5, duration: 2.5 },
  { x: 0.24, y: 0.75, minLevel: 6, tone: "gold", size: 5, delay: 0.8, duration: 2.6 },
  { x: 0.78, y: 0.84, minLevel: 6, tone: "champagne", size: 5, delay: 1.7, duration: 2.4 },
  { x: 0.50, y: 0.42, minLevel: 6, tone: "champagne", size: 5.5, delay: 0.4, duration: 2.2 },
  { x: 0.50, y: 0.59, minLevel: 6, tone: "gold", size: 5.5, delay: 1.2, duration: 2.3 },
];

const SPARK_MOTES = [
  { x: 0.38, y: 0.72, minLevel: 1, delay: 1.4, duration: 5.4, size: 4 },
  { x: 0.60, y: 0.68, minLevel: 1, delay: 3.1, duration: 5.8, size: 3 },
  { x: 0.48, y: 0.55, minLevel: 2, delay: 2.8, duration: 5.0, size: 3.5 },
  { x: 0.32, y: 0.80, minLevel: 4, delay: 3.9, duration: 6.0, size: 3 },
  { x: 0.66, y: 0.78, minLevel: 4, delay: 0.9, duration: 5.5, size: 2.5 },
  { x: 0.52, y: 0.40, minLevel: 3, delay: 2.1, duration: 4.8, size: 3.5 },
  { x: 0.44, y: 0.62, minLevel: 5, delay: 0.5, duration: 4.9, size: 3 },
  { x: 0.56, y: 0.48, minLevel: 5, delay: 1.9, duration: 5.2, size: 3 },
  { x: 0.36, y: 0.52, minLevel: 5, delay: 3.1, duration: 5.1, size: 2.5 },
  { x: 0.64, y: 0.58, minLevel: 5, delay: 4.2, duration: 5.3, size: 3 },
  { x: 0.50, y: 0.24, minLevel: 6, delay: 0.3, duration: 4.2, size: 3.5 },
  { x: 0.42, y: 0.32, minLevel: 6, delay: 1.4, duration: 4.5, size: 3 },
  { x: 0.58, y: 0.30, minLevel: 6, delay: 2.5, duration: 4.4, size: 3 },
  { x: 0.50, y: 0.16, minLevel: 6, delay: 3.4, duration: 4.0, size: 3.5 },
] as const;

const TONE_STYLES: Record<LightPoint["tone"], { bg: string; glow: string }> = {
  gold: { bg: "#ffe49e", glow: "0 0 8px 2px rgba(242, 197, 114, 0.85)" },
  amber: { bg: "#ffc166", glow: "0 0 9px 2px rgba(255, 174, 72, 0.82)" },
  champagne: { bg: "#fff6dc", glow: "0 0 8px 2px rgba(255, 243, 222, 0.88)" },
  crimson: { bg: "#ff9bb0", glow: "0 0 8px 2px rgba(212, 68, 92, 0.78)" },
};

const EFFECT_BUDGET = {
  low: { glow: .48, sparkleLimit: 3, animatedLights: 0 },
  medium: { glow: .76, sparkleLimit: 8, animatedLights: 14 },
  high: { glow: 1, sparkleLimit: 14, animatedLights: 46 },
};

const CANOPY_GLOW_OPACITY: Record<TreeGrowth["level"], number> = {
  1: 0.27,
  2: 0.36,
  3: 0.44,
  4: 0.52,
  5: 0.61,
  6: 0.72,
};

export function TreeGrowthOverlay({
  level,
  treeBounds,
  quality = "high",
  lights = true,
  sparkles = true,
}: {
  level: TreeGrowth["level"];
  quality?: EffectQuality;
  lights?: boolean;
  sparkles?: boolean;
  treeBounds: readonly [left: number, top: number, width: number, height: number];
}) {
  const [left, top, width, height] = treeBounds;
  const budget = EFFECT_BUDGET[quality];
  const glowOpacity = CANOPY_GLOW_OPACITY[level] * budget.glow;

  return (
    <div
      aria-hidden="true"
      data-tree-growth-level={level}
      className="pointer-events-none absolute"
      style={{
        left: `${left}%`,
        top: `${top}%`,
        width: `${width}%`,
        height: `${height}%`,
      }}
    >
      {lights && <>
        <div
          data-photo-effect="ground"
          className="tree-ground-light"
          style={{ opacity: glowOpacity }}
        />
        {/* Warm light over the branches, intensified as the tree grows. */}
        <div
          data-photo-effect="canopy"
          className="absolute inset-0 rounded-full transition-opacity duration-700"
          style={{
            opacity: glowOpacity,
            background:
              level === 6
                ? "radial-gradient(ellipse 56% 64% at 50% 52%, rgba(255, 226, 150, 0.55) 0%, rgba(242, 197, 114, 0.24) 48%, rgba(242, 197, 114, 0) 78%)"
                : "radial-gradient(ellipse 50% 60% at 50% 56%, rgba(242, 197, 114, 0.46) 0%, rgba(242, 197, 114, 0.12) 52%, rgba(242, 197, 114, 0) 76%)",
            mixBlendMode: "screen",
          }}
        />

        {/* Fairy lights build from the first visit to a full tree */}
        {FAIRY_LIGHTS.filter((light) => light.minLevel <= level).map((light, idx) => {
          const tone = TONE_STYLES[light.tone];
          return (
            <span
              key={idx}
              data-photo-effect="light"
              className="tree-fairy-light"
              style={
                {
                  left: `${light.x * 100}%`,
                  top: `${light.y * 100}%`,
                  width: `${light.size}px`,
                  height: `${light.size}px`,
                  backgroundColor: tone.bg,
                  boxShadow: quality === "high" ? tone.glow : quality === "medium" ? "0 0 5px " + tone.bg : undefined,
                  animation: idx < budget.animatedLights ? undefined : "none",
                  opacity: idx < budget.animatedLights ? undefined : .64,
                  "--twinkle-dur": `${light.duration}s`,
                  "--twinkle-del": `${-light.delay}s`,
                } as CSSProperties
              }
            />
          );
        })}
      </>}

      {/* Golden sparks drift up between the branches */}
      {sparkles && SPARK_MOTES.filter((mote) => mote.minLevel <= level).slice(0, budget.sparkleLimit).map((mote, idx) => (
          <span
            key={`mote-${idx}`}
            data-photo-effect="sparkle"
            className="tree-spark-mote"
            style={
              {
                left: `${mote.x * 100}%`,
                top: `${mote.y * 100}%`,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                "--spark-dur": `${mote.duration}s`,
                "--spark-drift": idx % 2 ? "8px" : "-8px",
                "--spark-del": `${-mote.delay}s`,
              } as CSSProperties
            }
          />
        ))}

      {/* Level 6 (100%) Special Celebration: Radiant Apex Starlight Halo */}
      {level === 6 && sparkles && (
        <div
          className="tree-apex-star"
          style={{
            left: "50%",
            top: "5%",
            animation: quality === "low" ? "none" : undefined,
            opacity: quality === "low" ? .65 : undefined,
          }}
        >
          <span className="tree-apex-halo" data-photo-effect="halo" />
          <span className="tree-apex-ray-h" data-photo-effect="ray-h" />
          <span className="tree-apex-ray-v" data-photo-effect="ray-v" />
          <span className="tree-apex-core" data-photo-effect="core" />
        </div>
      )}
    </div>
  );
}
