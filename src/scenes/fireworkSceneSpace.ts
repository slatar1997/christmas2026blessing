import type { Vector4 } from "three";

// Smoke sprites can reach 107 CSS pixels in diameter. Keep their centres
// renderable even when they're just outside the visible scene.
export const FIREWORK_OVERSCAN = 56;

type Rect = { x: number; y: number; width: number; height: number };
type Size = Pick<Rect, "width" | "height">;

export type FireworkSceneSpace = {
  frame: Rect;
  sky: number;
  textSky: number;
  tree: Rect;
};

export function fireworkSceneSpace(frame: Rect, bounds: readonly [number, number, number, number], sky: number, textSky: number): FireworkSceneSpace {
  const [left, top, width, height] = bounds;
  return {
    frame, sky: frame.height * sky / 100, textSky: frame.height * textSky / 100,
    tree: {
      x: frame.x + frame.width * left / 100, y: frame.y + frame.height * top / 100,
      width: frame.width * width / 100, height: frame.height * height / 100,
    },
  };
}

export function fireworkProjection(viewport: Size, canvas: Size) {
  const scale = viewport.width / canvas.width;
  const visibleWidth = Math.max(1, canvas.width - 2 * FIREWORK_OVERSCAN);
  const visibleHeight = Math.max(1, canvas.height - 2 * FIREWORK_OVERSCAN);
  return {
    scale, visibleWidth, visibleHeight,
    x: (x: number) => (x - visibleWidth / 2) * scale,
    y: (y: number) => (visibleHeight / 2 - y) * scale,
  };
}

export function positionFireworkForeground(box: Vector4, scene: FireworkSceneSpace | undefined, canvasHeight: number, dpr: number) {
  if (!scene) {
    box.set(0, 0, 0, 0);
    return;
  }
  const { x, y, width, height } = scene.tree;
  box.set((x + width / 2 + FIREWORK_OVERSCAN) * dpr,
    (canvasHeight - y - height - FIREWORK_OVERSCAN) * dpr, width * dpr, height * dpr);
}

// A tapered, feathered fir silhouette in image space. No skyline or text mask
// participates in fragment visibility, so embers can descend below the sky.
export const fireworkForeground = `
  uniform vec4 foreground;
  float fireworkVisibility() {
    if (foreground.z <= 0.0 || foreground.w <= 0.0) return 1.0;
    vec2 local = (gl_FragCoord.xy - foreground.xy) / foreground.zw;
    if (local.y < -0.08 || local.y > 1.0 || abs(local.x) > 0.55) return 1.0;
    float taper = clamp(1.0 - local.y, 0.0, 1.0);
    float branches = 0.025 * sin(local.y * 49.0);
    float halfWidth = 0.025 + 0.40 * taper + branches * taper;
    float edge = max(0.020, 2.5 / foreground.z);
    float ground = smoothstep(-edge, 0.025, local.y);
    float tip = 1.0 - smoothstep(0.95, 1.0, local.y);
    return 1.0 - ground * tip * (1.0 - smoothstep(halfWidth - edge, halfWidth + edge, abs(local.x)));
  }
`;
