"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { TreeAnchor } from "@/config/tree";
import { getOrnamentVariant, ORNAMENT_SPRITE } from "@/features/community/ornaments";
import type { CountdownTreeSnapshot } from "@/features/community/wishes";
import { FESTIVAL_DATA_END_MS } from "@/lib/festivalLifecycle";
import { FIREWORKS_END_MS, NEW_YEAR_2027_MS } from "@/lib/server/time";
import type { getSceneVariants } from "./sceneFraming";
import { readNewYearClock } from "./useNewYearClock";

export type CountdownTreeLayout = Record<string, readonly TreeAnchor[]>;
type SceneVariant = ReturnType<typeof getSceneVariants>[number];
const SPRITE_TILE_SIZE = 64;

export const CountdownTree = memo(function CountdownTree({ locationId, variant, anchors, frameWidth, suspended, expired }: {
  locationId: string;
  variant: SceneVariant;
  anchors: readonly TreeAnchor[];
  frameWidth: number;
  suspended: boolean;
  expired: boolean;
}) {
  const [snapshot, setSnapshot] = useState<CountdownTreeSnapshot | null>(null);
  const expiresAt = useRef(0);

  useEffect(() => {
    if (suspended || expired) return;
    const controller = new AbortController();
    let loading = false;
    const url = "/api/wishes?" + new URLSearchParams({ view: "countdown-tree", locationId });

    async function refresh() {
      const now = readNewYearClock();
      if (document.hidden || loading || controller.signal.aborted || now < expiresAt.current ||
        now >= FESTIVAL_DATA_END_MS || (now >= NEW_YEAR_2027_MS && now < FIREWORKS_END_MS)) return;
      loading = true;
      try {
        const response = await fetch(url, { credentials: "omit", priority: "low", signal: controller.signal });
        const data = response.ok && response.status !== 204 ? await response.json() as CountdownTreeSnapshot : null;
        if (controller.signal.aborted) return;
        expiresAt.current = data?.expiresAt ?? now + 30_000;
        setSnapshot(data);
      } catch {
        if (!controller.signal.aborted) {
          expiresAt.current = now + 30_000;
          setSnapshot(null);
        }
      } finally {
        loading = false;
      }
    }

    const idle = typeof window.requestIdleCallback === "function";
    const initial = idle
      ? window.requestIdleCallback(() => void refresh(), { timeout: 1500 })
      : window.setTimeout(() => void refresh(), 100);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      controller.abort();
      if (idle) window.cancelIdleCallback(initial);
      else window.clearTimeout(initial);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [locationId, suspended, expired]);

  return expired || !snapshot?.ornaments.length ? null :
    <TreeBitmap snapshot={snapshot} variant={variant} anchors={anchors} frameWidth={frameWidth} />;
});

function TreeBitmap({ snapshot, variant, anchors, frameWidth }: {
  snapshot: CountdownTreeSnapshot;
  variant: SceneVariant;
  anchors: readonly TreeAnchor[];
  frameWidth: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const assets = useRef(new Map<string, Promise<HTMLCanvasElement | null>>());
  const [left, top, width, height] = variant.treeBounds;
  const treeWidth = frameWidth * width / 100;
  const treeHeight = frameWidth / variant.aspect * height / 100;
  const diameter = Math.max(13, Math.min(39, treeWidth * (variant.kind === "portrait" ? .13 : .10)));
  const layout = useMemo(() => {
    const ornaments = snapshot.ornaments.flatMap(({ anchor, type }) => {
      const point = anchors[anchor];
      const art = getOrnamentVariant(type);
      if (!point || !art) return [];
      return [{ artwork: art.artwork, x: point[0] * treeWidth - art.attachment[0] * diameter / 100,
        y: point[1] * treeHeight - art.attachment[1] * diameter / 100 }];
    });
    if (!ornaments.length) return null;
    const x = Math.floor(Math.min(...ornaments.map(item => item.x))) - 1;
    const y = Math.floor(Math.min(...ornaments.map(item => item.y))) - 1;
    return { ornaments, x, y,
      width: Math.ceil(Math.max(...ornaments.map(item => item.x)) + diameter) + 1 - x,
      height: Math.ceil(Math.max(...ornaments.map(item => item.y)) + diameter) + 1 - y,
    };
  }, [anchors, diameter, snapshot, treeHeight, treeWidth]);

  useEffect(() => {
    const output = canvas.current;
    if (!output || !layout) return;
    const context = output.getContext("2d");
    if (!context) return;
    let cancelled = false;
    const images = assets.current;
    const compact = navigator.hardwareConcurrency <= 4 || window.matchMedia("(update: slow)").matches;
    const ratio = Math.min(window.devicePixelRatio, compact ? 1 : 1.5);
    const entries = layout.ornaments.map(ornament => {
      const url = "path" in ornament.artwork ? ornament.artwork.path : ORNAMENT_SPRITE;
      let loading = images.get(url);
      if (!loading) {
        const image = new Image();
        image.fetchPriority = "low";
        image.decoding = "async";
        image.src = url;
        loading = image.decode().then(() => {
          // Keep only display-sized textures in memory after decoding the original asset.
          const tile = document.createElement("canvas");
          tile.width = tile.height = url === ORNAMENT_SPRITE ? SPRITE_TILE_SIZE * 2 : SPRITE_TILE_SIZE;
          tile.getContext("2d")?.drawImage(image, 0, 0, tile.width, tile.height);
          return tile;
        }, () => {
          images.delete(url);
          return null;
        });
        images.set(url, loading);
      }
      return { ...ornament, loading };
    });

    void Promise.all(entries.map(async entry => ({ ...entry, image: await entry.loading }))).then(artwork => {
      if (cancelled) return;
      output.width = Math.ceil(layout.width * ratio);
      output.height = Math.ceil(layout.height * ratio);
      context.scale(ratio, ratio);
      if (!compact && snapshot.level > 1) {
        context.save();
        context.translate(layout.width / 2, layout.height / 2);
        context.scale(layout.width / 2, layout.height / 2);
        const glow = context.createRadialGradient(0, 0, 0, 0, 0, 1);
        glow.addColorStop(0, `rgb(255 207 130 / ${(snapshot.level - 1) * .025})`);
        glow.addColorStop(1, "transparent");
        context.fillStyle = glow;
        context.fillRect(-1, -1, 2, 2);
        context.restore();
      }
      context.globalAlpha = .9;
      for (const { artwork: ornament, x, y, image } of artwork) {
        if (!image) continue;
        const drawX = x - layout.x;
        const drawY = y - layout.y;
        if ("sprite" in ornament) {
          const size = SPRITE_TILE_SIZE;
          context.drawImage(image, ornament.sprite.startsWith("100%") ? size : 0, ornament.sprite.endsWith("100%") ? size : 0,
            size, size, drawX, drawY, diameter, diameter);
        } else {
          context.drawImage(image, drawX, drawY, diameter, diameter);
        }
      }
      output.dataset.ornamentCount = String(artwork.filter(item => item.image).length);
    });
    return () => { cancelled = true; };
  }, [diameter, layout, snapshot.level]);

  if (!layout) return null;
  return <canvas ref={canvas} data-countdown-tree data-tree-growth-level={snapshot.level} aria-hidden="true"
    className="pointer-events-none absolute [transform:translateZ(0)]"
    style={{ left: `calc(${left}% + ${layout.x}px)`, top: `calc(${top}% + ${layout.y}px)`, width: layout.width, height: layout.height }} />;
}
