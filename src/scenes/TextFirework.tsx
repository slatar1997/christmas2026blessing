"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, Color, DynamicDrawUsage, Vector4, type BufferGeometry, type ShaderMaterial } from "three";
import { FINALE_TEXT, TEXT_FIREWORK_MS, textFireworkAge, textFireworkBurstProgress, type FireworkTextCue } from "./fireworkTextCues";

import { fireworkTypography, layoutFireworkText, loadFireworkFonts } from "./fireworkTextLayout";

import { FIREWORK_OVERSCAN, fireworkForeground, fireworkProjection, positionFireworkForeground, type FireworkSceneSpace } from "./fireworkSceneSpace";

const COUNT = 3200;
const TAILS = Math.ceil(COUNT / 3);
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function textFrame(visibleWidth: number, visibleHeight: number, space: FireworkSceneSpace | undefined, overScene: boolean | undefined) {
  if (space) {
    const left = Math.max(0, space.frame.x);
    const right = Math.min(visibleWidth, space.frame.x + space.frame.width);
    const top = Math.max(0, space.frame.y);
    const bottom = Math.min(visibleHeight, space.frame.y + space.textSky);
    if (right > left && bottom > top) return {
      width: Math.min(space.frame.width * .82, (right - left) * .92),
      height: (bottom - top) * .76,
      x: (left + right) / 2,
      y: top + (bottom - top) * .55,
    };
  }
  return {
    width: visibleWidth * .82, height: visibleHeight * .42,
    x: visibleWidth / 2, y: visibleHeight * (overScene ? .33 : .46),
  };
}

function textMask(text: string, seed: number, lineRatio: number) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const greeting = /^Happy New Year 2027$/iu.test(text);
  const { inkHeight, measure } = fireworkTypography(text, ctx);
  const lines = greeting ? FINALE_TEXT.replace("NEW ", "NEW\n").split("\n")
    : layoutFireworkText(text, line => measure(line).width, inkHeight * lineRatio);
  const rows = lines.map(measure);
  const width = Math.max(...rows.map(row => row.width));
  const spacing = inkHeight * .22;
  const height = rows.reduce((sum, row) => sum + row.height, 0) + spacing * (rows.length - 1);
  if (!width || !height) return;
  const padding = 12;
  const rasterScale = Math.min(1, 1120 / (width + padding * 2));
  canvas.width = Math.ceil((width + padding * 2) * rasterScale);
  canvas.height = Math.ceil((height + padding * 2) * rasterScale);
  ctx.scale(rasterScale, rasterScale);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#fff";
  let rowTop = padding;
  for (const row of rows) {
    const x = padding + (width - row.width) / 2 - row.left;
    for (const run of row.runs) {
      ctx.font = run.font;
      ctx.fillText(run.text, x + run.x, rowTop - row.top + run.baseline);
    }
    rowTop += row.height + spacing;
  }
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const points: [number, number][] = [];
  let minX = canvas.width, maxX = 0, minY = canvas.height, maxY = 0;
  for (let y = 0; y < canvas.height; y += 2) for (let x = 0; x < canvas.width; x += 2) {
    if (pixels[(y * canvas.width + x) * 4 + 3] < 105) continue;
    points.push([x, y]);
    minX = Math.min(x, minX); maxX = Math.max(x, maxX);
    minY = Math.min(y, minY); maxY = Math.max(y, maxY);
  }
  if (!points.length) return;
  const inkWidth = Math.max(maxX - minX, 1);
  const centerX = (maxX + minX) / 2;
  const centerY = (maxY + minY) / 2;
  // Sample by ink area while reserving enough points for narrow strokes and marks.
  const budget = Math.min(points.length, COUNT, Math.max(640, Math.ceil(points.length * .76)));
  const stride = points.length / budget;
  return {
    points: Array.from({ length: budget }, (_, i) => {
      const [x, y] = points[Math.floor((i + noise(i + 207 + seed)) * stride)];
      const px = (x - centerX) / inkWidth;
      const lane = Math.round(px * 9) / 9;
      const direction = noise(i + 43 + seed) * Math.PI * 2;
      return { x: px, y: (centerY - y) / inkWidth, lane, vx: Math.cos(direction), vy: Math.sin(direction),
        burstTime: textFireworkBurstProgress(lane, noise(i + 19 + seed)) };
    }),
    ratio: (maxY - minY) / inkWidth,
    lineHeight: Math.max(...rows.map(row => row.height)) * rasterScale / inkWidth,
  };
}

export function TextFirework({ cues, overScene, readClock = Date.now, space, still }: { cues: FireworkTextCue[]; overScene?: boolean; readClock?: () => number; space?: FireworkSceneSpace; still?: boolean }) {
  const geometry = useRef<BufferGeometry>(null);
  const material = useRef<ShaderMaterial>(null);
  const masks = useRef(new Map<string, ReturnType<typeof textMask>>());
  const size = useThree(state => state.size);
  const frame = textFrame(Math.max(1, size.width - 2 * FIREWORK_OVERSCAN),
    Math.max(1, size.height - 2 * FIREWORK_OVERSCAN), space, overScene);
  // Fit roughly two full-height lines before reducing the glyph scale. Quantize
  // this input so small viewport changes don't rebuild the particle masks.
  const lineRatio = Math.max(4.5, Math.min(7, Math.round(frame.width / frame.height * 4.6) / 2));
  const entries = useMemo(() => cues.map(cue => ({ cue, key: JSON.stringify([cue.text, cue.seed, lineRatio]) })), [cues, lineRatio]);
  const buffers = useMemo(() => ({
    position: new BufferAttribute(new Float32Array((COUNT + TAILS) * 3), 3).setUsage(DynamicDrawUsage),
    alpha: new BufferAttribute(new Float32Array(COUNT + TAILS), 1).setUsage(DynamicDrawUsage),
  }), []);
  const lastStill = useRef<{ cue: FireworkTextCue; width: number; height: number; space?: FireworkSceneSpace; dpr: number } | null>(null);
  const uniforms = useMemo(() => ({ tint: { value: new Color() }, scale: { value: 1 }, foreground: { value: new Vector4() } }), []);

  useEffect(() => {
    let cancelled = false;
    void loadFireworkFonts(cues.map(cue => cue.text).join(" ")).then(() => {
      if (cancelled) return;
      const previous = masks.current;
      masks.current = new Map(entries.map(({ cue, key }) =>
        [key, previous.get(key) ?? textMask(cue.text, cue.seed ?? 0, lineRatio)]));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [cues, entries, lineRatio]);

  useFrame(({ viewport, size, gl }) => {
    const mesh = geometry.current;
    if (!mesh || !size.width || !size.height) return;
    const now = readClock();
    const entry = entries.find(({ cue: { startedAt, durationMs = TEXT_FIREWORK_MS } }) =>
      now >= startedAt && now < startedAt + durationMs);
    const cue = entry?.cue;
    const mask = entry && masks.current.get(entry.key);
    if (!cue || !mask) {
      mesh.setDrawRange(0, 0);
      return;
    }
    const dpr = gl.getPixelRatio();
    if (still) {
      const last = lastStill.current;
      if (last?.cue === cue && last.width === size.width && last.height === size.height && last.space === space && last.dpr === dpr) return;
      lastStill.current = { cue, width: size.width, height: size.height, space, dpr };
    }
    const age = still ? .58 : textFireworkAge(cue, now);
    const projection = fireworkProjection(viewport, size);
    const centerX = projection.x(frame.x);
    const centerY = projection.y(frame.y);
    // Match the scale of a greeting line even when a short message fits on one row.
    const width = projection.scale * Math.min(frame.width, frame.height / Math.max(mask.ratio, .12),
      frame.height * .55 / mask.lineHeight);
    const position = mesh.getAttribute("position");
    const alpha = mesh.getAttribute("alpha");
    uniforms.tint.value.set(cue.color);
    if (material.current) material.current.uniforms.scale.value = dpr;
    positionFireworkForeground(uniforms.foreground.value, space, size.height, dpr);
    function place(index: number, time: number, intensity: number, i: number, point: NonNullable<ReturnType<typeof textMask>>["points"][number]) {
      const { x, y, lane, vx, vy, burstTime } = point;
      const launch = Math.max(0, Math.min(1, time / burstTime));
      const burst = Math.max(0, Math.min(1, (time - burstTime) / .21));
      const settle = 1 - (1 - burst) ** 2.6;
      const fall = Math.max(0, (time - .74) / .26);
      const fan = Math.sin(Math.PI * burst) * .055 + fall * .14;
      position.setXYZ(index,
        centerX + width * (lane * (.84 + .16 * launch) + (x - lane) * settle + vx * fan),
        centerY + width * (y * settle - (1 - launch) ** 1.35 * .37 + vy * fan - fall ** 2 * .16),
        0.1);
      const lift = time < burstTime ? (i % 17 === 0 ? .76 : 0) : Math.min(1, (time - burstTime) * 15 + .24);
      const spark = still ? 1 : .79 + .21 * Math.sin(time * 73 + i * 13.7);
      alpha.setX(index, intensity * Math.min(Math.max(0, time * 16), 1) * lift * spark * (1 - fall ** 1.15));
    }
    let tailIndex = mask.points.length;
    for (let i = 0; i < mask.points.length; i++) {
      const point = mask.points[i];
      place(i, age, 1, i, point);
      if (!still && i % 3 === 0) place(tailIndex++, age - .037, .35, i, point);
    }
    mesh.setDrawRange(0, tailIndex);
    position.needsUpdate = true;
    alpha.needsUpdate = true;
  });

  return (
    <points frustumCulled={false} renderOrder={3}>
      <bufferGeometry ref={geometry}>
        <primitive object={buffers.position} attach="attributes-position" />
        <primitive object={buffers.alpha} attach="attributes-alpha" />
      </bufferGeometry>
      <shaderMaterial ref={material} transparent depthWrite={false} toneMapped={false} uniforms={uniforms}
        vertexShader={`attribute float alpha; uniform float scale; varying float strength;
          void main() { strength=alpha;gl_PointSize=(2.8+alpha*2.7)*scale;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`}
        fragmentShader={`
          ${fireworkForeground}
          uniform vec3 tint; varying float strength;
          void main(){float r=length(gl_PointCoord-.5);
          float ember=1.0-smoothstep(.17,.29,r);
          float halo=.34*(1.0-smoothstep(.19,.5,r));
          float a=fireworkVisibility()*strength*max(ember,halo);
          if(a<.015) discard;
          float core=1.0-smoothstep(.045,.17,r);
          gl_FragColor=vec4(mix(tint,vec3(1.0),core*.9),a);
          #include <colorspace_fragment>
          }`} />
    </points>
  );
}
