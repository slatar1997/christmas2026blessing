import type { FestivalLocation } from "@/config/locations";

type Bounds = NonNullable<FestivalLocation["treeBounds"]>;
type Variant = { image: string; aspect: number; treeBounds: Bounds; protectedTreeBounds?: Bounds; anchors?: FestivalLocation["ornamentAnchorPoints"]; kind: "portrait" | "landscape" | "original" };

const legacyLandscapeBounds: Record<string, Bounds> = {
  phuket: [65, 17, 22, 67], "united-kingdom": [68, 15, 24, 67], france: [66, 21, 24, 66],
  finland: [73, 12, 25, 69], italy: [65, 13, 29, 74], australia: [75, 14, 23, 62], singapore: [69, 15, 27, 67],
};

export function getSceneVariants(location: FestivalLocation): Variant[] {
  const variants: Variant[] = [];
  if (location.decorateLandscape) {
    const { image, aspect = 16 / 9, treeBounds, protectedTreeBounds, anchors } = location.decorateLandscape;
    variants.push({ image, aspect, treeBounds, protectedTreeBounds, anchors, kind: "landscape" });
  }
  if (location.portraitImage && location.portraitFraming) {
    variants.push({ image: location.portraitImage, ...location.portraitFraming, kind: "portrait" });
  }
  const original = location.treeBounds ?? legacyLandscapeBounds[location.id];
  if (location.sceneImage && original && !variants.some(variant => variant.image === location.sceneImage)) {
    variants.push({ image: location.sceneImage, aspect: location.treeBounds ? 1 : 16 / 9, treeBounds: original, kind: "original" });
  }
  if (location.extendedScene) {
    const { image, aspect = 16 / 9, treeBounds, protectedTreeBounds, anchors } = location.extendedScene;
    variants.push({ image, aspect, treeBounds, protectedTreeBounds, anchors, kind: "landscape" });
  }
  return variants;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function axisOffset(view: number, rendered: number, start: number, end: number, before: number, after: number) {
  const min = Math.min(0, view - rendered);
  const max = Math.max(0, view - rendered);
  const lower = Math.max(min, before - rendered * start);
  const upper = Math.min(max, view - after - rendered * end);
  const preferred = (view - rendered) * (start + end) / 2;
  return lower <= upper ? clamp(preferred, lower, upper) : clamp((lower + upper) / 2, min, max);
}

export function frameSmartCover(variants: Variant[], viewport: Viewport) {
  if (viewport.width <= 0 || viewport.height <= 0) return null;
  const portrait = viewport.height > viewport.width;
  const candidates = variants.map(variant => {
    const { aspect, treeBounds: [left, top, width, height] } = variant;
    // The original anchor bounds often describe branches. Keep a margin for the star and planter.
    const [safeLeft, safeTop, safeWidth, safeHeight] = variant.protectedTreeBounds ?? [left - 3, top - 6, width + 6, height + 14];
    const x0 = Math.max(0, safeLeft / 100);
    const x1 = Math.min(1, (safeLeft + safeWidth) / 100);
    const y0 = Math.max(0, safeTop / 100);
    const y1 = Math.min(1, (safeTop + safeHeight) / 100);
    const insetX = 8;
    const insetTop = Math.min(72, viewport.height * 0.15);
    const insetBottom = 10;
    const cover = Math.max(viewport.width, viewport.height * aspect);
    const maxTreeWidth = Math.min(
      (viewport.width - 2 * insetX) / (x1 - x0),
      (viewport.height - insetTop - insetBottom) * aspect / (y1 - y0),
    );
    const renderedWidth = Math.min(cover, maxTreeWidth);
    const renderedHeight = renderedWidth / aspect;
    const x = axisOffset(viewport.width, renderedWidth, x0, x1, insetX, insetX);
    const y = axisOffset(viewport.height, renderedHeight, y0, y1, insetTop, insetBottom);
    const coverage = Math.min(1, renderedWidth / viewport.width) * Math.min(1, renderedHeight / viewport.height);
    const preferred = portrait ? variant.kind === "portrait" : variant.kind === "landscape" || aspect > 1;
    const protectedTree = { x: x + renderedWidth * x0, y: y + renderedHeight * y0, right: x + renderedWidth * x1, bottom: y + renderedHeight * y1 };
    return { variant, frame: { width: renderedWidth, height: renderedHeight, x, y }, coverage, preferred, protectedTree };
  });
  candidates.sort((a, b) => b.coverage - a.coverage || Number(b.preferred) - Number(a.preferred));
  return candidates[0] ?? null;
}



export const ANCHOR_TARGET_SIZE = 44;

type Viewport = { width: number; height: number };

export function getAnchorHitAreas(anchors: number[][], frame: Viewport) {
  const half = ANCHOR_TARGET_SIZE / 2;
  const centers = anchors.map(([x, y]) => ({ x: x * frame.width / 100, y: y * frame.height / 100 }));

  return centers.map((center, index) => {
    let polygon = [{ x: -half, y: -half }, { x: half, y: -half }, { x: half, y: half }, { x: -half, y: half }];
    let clipped = false;
    for (const [otherIndex, other] of centers.entries()) {
      const dx = other.x - center.x;
      const dy = other.y - center.y;
      if (otherIndex === index || Math.abs(dx) >= ANCHOR_TARGET_SIZE || Math.abs(dy) >= ANCHOR_TARGET_SIZE) continue;
      // Split intersecting targets at the line where both branches are equally close.
      const distance = ({ x, y }: { x: number; y: number }) => dx * x + dy * y - (dx * dx + dy * dy) / 2;
      const points = [];
      for (const [i, start] of polygon.entries()) {
        const end = polygon[(i + 1) % polygon.length];
        const from = distance(start);
        const to = distance(end);
        if (from <= 0) points.push(start);
        if ((from < 0 && to > 0) || (from > 0 && to < 0)) {
          const fraction = from / (from - to);
          points.push({ x: start.x + fraction * (end.x - start.x), y: start.y + fraction * (end.y - start.y) });
        }
      }
      polygon = points;
      clipped = true;
    }
    return clipped ? `polygon(${polygon.map(({ x, y }) => `${x + half}px ${y + half}px`).join(", ")})` : undefined;
  });
}
