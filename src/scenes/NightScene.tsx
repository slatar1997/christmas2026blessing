"use client";

import { memo, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { frameSmartCover, type getSceneVariants } from "./sceneFraming";

import { newYearLighting, type NewYearCue } from "./newYearCues";
import { readNewYearClock } from "./useNewYearClock";

export type NightProfile = [exposure: number, highlights: number, sky: number, skyline: number[], water: number];
export type NightVariants = ReturnType<typeof getSceneVariants>;

const defaultProfile: NightProfile = [.78, .91, 31, Array<number>(12).fill(28), 0];

export const NightScene = memo(function NightScene({ variants, profiles, effectStart, cues, children }: {
  variants: NightVariants;
  profiles: Record<string, NightProfile>;
  effectStart: number | null;
  cues: readonly NewYearCue[];
  children: (skyDepth: number) => ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const filterId = useId();
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const node = viewport.current;
    if (!node) return;
    const measure = () => setSize({ width: node.clientWidth, height: node.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const rendering = useMemo(() => frameSmartCover(variants, size), [variants, size]);
  const variant = rendering?.variant ?? variants[0];
  if (!variant) return null;
  const [exposure, highlight, sky, skyline, water] = profiles[variant.image] ?? defaultProfile;
  const treeTop = variant.treeBounds[1] - 4;
  const treeLeft = variant.treeBounds[0];
  const treeRight = treeLeft + variant.treeBounds[2];
  const lowerSkyEdge = (x: number, y: number) => x >= treeLeft && x <= treeRight
    ? Math.min(treeTop, Math.max(18, y)) : Math.max(18, y);
  // Compress middle values and roll off to near-original highlights. Red/green lift near the
  // end of the curve retains incandescent lights, even when the surrounding image grades blue.
  const curve = (shadow: number, middle: number, white: number) =>
    [0, .065, .25 * exposure * shadow, .5 * exposure * middle, .75 * Math.min(.96, exposure + .10), white, 1].join(" ");
  const bottomEdge = [[100, skyline.at(-1) ?? sky], ...skyline.map((height, i) => [(i + .5) * 100 / skyline.length, height]).reverse(), [0, skyline[0] ?? sky]];
  const clip = `polygon(0 0, 100% 0, ${bottomEdge.map(([x, y]) => `${x}% ${lowerSkyEdge(x, y)}%`).join(", ")})`;
  const skyCanvasHeight = Math.max(28, ...skyline) + 2;

  return <div ref={viewport} className="pointer-events-none absolute inset-0 overflow-hidden bg-[#081323]" aria-hidden="true">
    <svg width="0" height="0" className="absolute">
      <filter id={filterId} colorInterpolationFilters="sRGB">
        <feComponentTransfer>
          <feFuncR type="table" tableValues={curve(.58, .72, highlight * .96)} />
          <feFuncG type="table" tableValues={curve(.76, .87, highlight * .96)} />
          <feFuncB type="table" tableValues={curve(1.12, 1.07, highlight * .94)} />
        </feComponentTransfer>
      </filter>
    </svg>
    <div data-night-frame data-night-variant={variant.image} className="absolute"
      style={rendering ? { left: rendering.frame.x, top: rendering.frame.y, width: rendering.frame.width, height: rendering.frame.height } : { inset: 0 }}>
      {/* The image, sky mask, and illumination use the same image-space transform. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {rendering && <img src={variant.image} alt="" fetchPriority="high" className="h-full w-full object-contain [will-change:transform]" style={{ filter: `url("#${filterId}")` }} />}
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg,#0816329c, #10274624 ${Math.max(24, sky)}%,transparent 58%,#070d1f34)` }} />
      <div className="absolute inset-0" style={{ clipPath: clip }}>
        <div className="absolute inset-x-0 top-0" style={{ height: `${skyCanvasHeight}%` }}>
          {children(Math.max(sky, 22) / skyCanvasHeight)}
        </div>
      </div>
      {effectStart !== null && <SceneIllumination startedAt={effectStart} cues={cues} sky={sky} water={Boolean(water)} />}
    </div>
  </div>;
});

function SceneIllumination({ startedAt, cues, sky, water }: {
  startedAt: number; cues: readonly NewYearCue[]; sky: number; water: boolean;
}) {
  const light = useRef<HTMLDivElement>(null);
  const reflection = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let lastColor = "";
    let lastX = -1;
    function paint() {
      if (document.hidden || !light.current) return;
      const flash = newYearLighting(cues, readNewYearClock() - startedAt);
      if (flash.intensity > 0 && (flash.color !== lastColor || flash.x !== lastX)) {
        lastColor = flash.color;
        lastX = flash.x;
        const x = flash.x * 100;
        light.current.style.background = `radial-gradient(ellipse at ${x}% ${sky}%,${flash.color}70,transparent 61%)`;
        if (reflection.current) reflection.current.style.background =
          `radial-gradient(ellipse 22% 14% at ${x}% 79%,${flash.color}58,transparent), repeating-linear-gradient(0deg,transparent 0 3px,#d3ac721f 4px 5px)`;
      }
      light.current.style.opacity = String(flash.intensity * .37);
      if (reflection.current) reflection.current.style.opacity = String(flash.intensity * .42);
    }

    paint();
    const timer = window.setInterval(paint, 50);
    return () => window.clearInterval(timer);
  }, [cues, sky, startedAt, water]);

  return <>
    <div ref={light} className="absolute inset-0 opacity-0 [will-change:opacity]" />
    {water && <div ref={reflection} className="absolute inset-0 opacity-0 [will-change:opacity]"
      style={{ maskImage: "radial-gradient(ellipse 32% 13% at 50% 79%,black,transparent)" }} />}
  </>;
}
