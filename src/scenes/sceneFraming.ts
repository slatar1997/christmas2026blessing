import type { FestivalLocation } from "@/config/locations";

export const SCENE_HEADER_HEIGHT = 56;
export const ANCHOR_TARGET_SIZE = 44;

type Viewport = { width: number; height: number };

function clamp(value: number, lower: number, upper: number) {
  return Math.min(upper, Math.max(lower, value));
}

function axisOffset(viewport: number, image: number, start: number, end: number, safeStart: number, safeEnd: number) {
  const imageMin = Math.min(0, viewport - image);
  const imageMax = Math.max(0, viewport - image);
  const min = Math.max(imageMin, safeStart - start * image);
  const max = Math.min(imageMax, safeEnd - end * image);

  return min <= max ? clamp((viewport - image) / 2, min, max) : null;
}

export function frameScene(
  viewport: Viewport,
  aspect: number,
  [left, top, width, height]: NonNullable<FestivalLocation["treeBounds"]>,
  decorate: boolean,
) {
  const { width: viewportWidth, height: viewportHeight } = viewport;
  const containWidth = Math.min(viewportWidth, viewportHeight * aspect);
  const coverWidth = Math.max(viewportWidth, viewportHeight * aspect);
  const sideInset = Math.min(24, viewportWidth * 0.06);
  const topInset = Math.min(SCENE_HEADER_HEIGHT + 56, viewportHeight * 0.32);
  const bottomInset = Math.min(24, viewportHeight * 0.06);

  function place(imageWidth: number) {
    const imageHeight = imageWidth / aspect;
    const x = axisOffset(viewportWidth, imageWidth, left / 100, (left + width) / 100, sideInset, viewportWidth - sideInset);
    const y = axisOffset(viewportHeight, imageHeight, top / 100, (top + height) / 100, topInset, viewportHeight - bottomInset);
    return x === null || y === null ? null : { width: imageWidth, height: imageHeight, x, y };
  }

  // Prefer a viewport-filling crop when the whole tree fits, including the header clearance.
  const cover = place(coverWidth);
  const fallbackWidth = Math.min(containWidth, viewportWidth - sideInset * 2, (viewportHeight - topInset - bottomInset) * aspect);
  const fallbackHeight = fallbackWidth / aspect;
  const base = cover ?? place(containWidth) ?? {
    width: fallbackWidth,
    height: fallbackHeight,
    x: (viewportWidth - fallbackWidth) / 2,
    y: topInset + (viewportHeight - topInset - bottomInset - fallbackHeight) / 2,
  };
  // Treat zoom as another image frame so all overlays inherit identical coordinates.
  const frame = (decorate ? place(base.width * 1.14) : null) ?? base;

  return {
    ...frame,
    treeLeft: frame.x + (left / 100) * frame.width,
    needsFill: frame.width < viewportWidth - 0.5 || frame.height < viewportHeight - 0.5,
  };
}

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
