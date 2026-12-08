"use client";

import { memo, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { frameSmartCover, type getSceneVariants } from "./sceneFraming";

import { newYearLighting, type NewYearCue } from "./newYearCues";
import { fireworkSceneSpace, type FireworkSceneSpace } from "./fireworkSceneSpace";
import { readNewYearClock } from "./useNewYearClock";
import { CountdownTree, type CountdownTreeLayout } from "./CountdownTree";

export type NightProfile = [exposure: number, highlights: number, sky: number, skyline: number[], water: number];
export type NightVariants = ReturnType<typeof getSceneVariants>;

const defaultProfile: NightProfile = [.78, .91, 31, Array<number>(12).fill(28), 0];

export const NightScene = memo(function NightScene({ variants, profiles, effectStart, cues, locationId, treeLayout, treeSuspended, treeExpired, children }: {
  variants: NightVariants;
  profiles: Record<string, NightProfile>;
  effectStart: number | null;
  cues: readonly NewYearCue[];
  locationId: string;
  treeLayout: CountdownTreeLayout;
  treeSuspended: boolean;
  treeExpired: boolean;
  children: (space: FireworkSceneSpace) => ReactNode;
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
  const textSky = Math.min(...skyline.slice(2, -2).map((height, i) =>
    lowerSkyEdge((i + 2.5) * 100 / skyline.length, height)), Math.max(18, treeTop));
  const space = rendering && fireworkSceneSpace(rendering.frame, variant.treeBounds, Math.max(sky, 22), textSky);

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
      {/* Only the photograph is sized by Smart Cover. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {rendering && <img src={variant.image} alt="" fetchPriority="high" className="h-full w-full object-contain [will-change:transform]" style={{ filter: `url("#${filterId}")` }} />}
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg,#0816329c, #10274624 ${Math.max(24, sky)}%,transparent 58%,#070d1f34)` }} />
      {rendering && treeLayout[variant.image] && <CountdownTree key={locationId} locationId={locationId} variant={variant}
        anchors={treeLayout[variant.image]} frameWidth={rendering.frame.width} suspended={treeSuspended} expired={treeExpired} />}
    </div>
    {space && effectStart !== null && <SceneIllumination startedAt={effectStart} cues={cues} space={space} water={Boolean(water)} />}
    {space && children(space)}
  </div>;
});

function SceneIllumination({ startedAt, cues, space, water }: {
  startedAt: number; cues: readonly NewYearCue[]; space: FireworkSceneSpace; water: boolean;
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
        const { frame, sky } = space;
        const x = frame.x + flash.x * frame.width;
        const waterline = frame.y + frame.height * .79;
        light.current.style.background =
          `radial-gradient(ellipse ${frame.width * .51}px ${frame.height * .59}px at ${x}px ${frame.y + sky}px,${flash.color}70,transparent)`;
        if (reflection.current) reflection.current.style.background =
          `radial-gradient(ellipse ${frame.width * .22}px ${frame.height * .14}px at ${x}px ${waterline}px,${flash.color}58,transparent)`;
      }
      light.current.style.opacity = String(flash.intensity * .37);
      if (reflection.current) reflection.current.style.opacity = String(flash.intensity * .42);
    }

    paint();
    const timer = window.setInterval(paint, 50);
    return () => window.clearInterval(timer);
  }, [cues, space, startedAt, water]);

  return <>
    <div ref={light} className="absolute inset-0 opacity-0 [will-change:opacity]" />
    {water && <div ref={reflection} className="absolute inset-0 opacity-0 [will-change:opacity]"
      style={{ maskImage: `radial-gradient(ellipse ${space.frame.width * .46}px ${space.frame.height * .14}px at ${space.frame.x + space.frame.width / 2}px ${space.frame.y + space.frame.height * .79}px, black, transparent)` }} />}
  </>;
}
