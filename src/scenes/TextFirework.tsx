"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, Color, DynamicDrawUsage, Vector4, type BufferGeometry, type ShaderMaterial } from "three";
import { FINALE_TEXT, TEXT_FIREWORK_MS, textFireworkBurstProgress, type FireworkTextCue } from "./fireworkTextCues";

import { BASE_FONT_SIZE, MASK_LINE_WIDTH, layoutFireworkText } from "./fireworkTextLayout";

import { fireworkForeground, fireworkProjection, positionFireworkForeground, type FireworkSceneSpace } from "./fireworkSceneSpace";

const COUNT = 2200;
const TAILS = Math.ceil(COUNT / 3);
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function textMask(text: string, seed = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = 760;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  text = text.replace(/\r\n?/gu, "\n").split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 3).join("\n");
  const family = '"Noto Sans Thai", Arial, sans-serif';
  ctx.font = `800 ${BASE_FONT_SIZE}px ${family}`;
  const greeting = text === FINALE_TEXT || /^Happy New Year 2027$/iu.test(text);
  const layout = greeting ? layoutFireworkText("HAPPY NEW\nYEAR 2027", ctx) : layoutFireworkText(text, ctx);
  const lines = layout.lines;
  const fontSize = BASE_FONT_SIZE * Math.min(1, MASK_LINE_WIDTH / Math.max(1, layout.width));
  const font = `800 ${fontSize}px ${family}`;
  ctx.font = font;
  ctx.textBaseline = "alphabetic";
  const spacing = fontSize * (greeting ? 1.04 : 1.27);
  // Size the sampling raster from the actual ink, including Thai marks.
  // This raster only supplies destinations and never masks a visible particle.
  const rows = lines.map((line, index) => {
    const ink = ctx.measureText(line);
    const baseline = index * spacing;
    return { line, baseline, top: baseline - ink.actualBoundingBoxAscent, bottom: baseline + ink.actualBoundingBoxDescent };
  });
  const top = Math.min(...rows.map(row => row.top));
  const bottom = Math.max(...rows.map(row => row.bottom));
  const padding = 12;
  canvas.height = Math.max(1, Math.ceil(bottom - top + padding * 2));
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#fff";
  for (const row of rows) ctx.fillText(row.line, canvas.width / 2, row.baseline - top + padding);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const points: [number, number][] = [];
  let minX = canvas.width, maxX = 0, minY = canvas.height, maxY = 0;
  for (let y = 0; y < canvas.height; y += 3) for (let x = 0; x < canvas.width; x += 3) {
    if (pixels[(y * canvas.width + x) * 4 + 3] < 105) continue;
    points.push([x, y]);
    minX = Math.min(x, minX); maxX = Math.max(x, maxX);
    minY = Math.min(y, minY); maxY = Math.max(y, maxY);
  }
  if (!points.length) return;
  const width = Math.max(maxX - minX, 130);
  const centerX = (maxX + minX) / 2;
  const centerY = (maxY + minY) / 2;
  const stride = Math.max(1, points.length / COUNT);
  return {
    points: points.filter((_, index) => Math.floor(index / stride) > Math.floor((index - 1) / stride))
      .slice(0, COUNT).map(([x, y], i) => {
        const px = (x - centerX) / width;
        const lane = Math.round(px * 9) / 9;
        const direction = noise(i + 43 + seed) * Math.PI * 2;
        return { x: px, y: (centerY - y) / width, lane, vx: Math.cos(direction), vy: Math.sin(direction),
          burstTime: textFireworkBurstProgress(lane, noise(i + 19 + seed)) };
      }),
    ratio: (maxY - minY) / width,
  };
}

export function TextFirework({ cues, overScene, readClock = Date.now, space, still }: { cues: FireworkTextCue[]; overScene?: boolean; readClock?: () => number; space?: FireworkSceneSpace; still?: boolean }) {
  const geometry = useRef<BufferGeometry>(null);
  const material = useRef<ShaderMaterial>(null);
  const masks = useRef(new Map<FireworkTextCue, ReturnType<typeof textMask>>());
  const buffers = useMemo(() => ({
    position: new BufferAttribute(new Float32Array((COUNT + TAILS) * 3), 3).setUsage(DynamicDrawUsage),
    alpha: new BufferAttribute(new Float32Array(COUNT + TAILS), 1).setUsage(DynamicDrawUsage),
  }), []);
  const lastStill = useRef<{ cue: FireworkTextCue; width: number; height: number; space?: FireworkSceneSpace; dpr: number } | null>(null);
  const uniforms = useMemo(() => ({ tint: { value: new Color() }, scale: { value: 1 }, foreground: { value: new Vector4() } }), []);

  useEffect(() => {
    let cancelled = false;
    void document.fonts.load('800 120px "Noto Sans Thai"', cues.map(cue => cue.text).join(" "))
      .catch(() => []).then(() => {
        if (!cancelled) masks.current = new Map(cues.map(cue => [cue, textMask(cue.text, cue.seed)]));
      });
    return () => { cancelled = true; };
  }, [cues]);

  useFrame(({ viewport, size, gl }) => {
    const mesh = geometry.current;
    if (!mesh || !size.width || !size.height) return;
    const now = readClock();
    const cue = cues.find(({ startedAt, durationMs = TEXT_FIREWORK_MS }) => now >= startedAt && now < startedAt + durationMs);
    const mask = cue && masks.current.get(cue);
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
    const age = still ? .58 : (now - cue.startedAt) / (cue.durationMs ?? TEXT_FIREWORK_MS);
    const projection = fireworkProjection(viewport, size);
    const { visibleWidth, visibleHeight, scale } = projection;
    let widthLimit = visibleWidth * .82;
    let heightLimit = visibleHeight * .42;
    let centerX = 0;
    let centerY = visibleHeight * scale * (overScene ? .22 : .04);
    if (space) {
      const left = Math.max(0, space.frame.x);
      const right = Math.min(visibleWidth, space.frame.x + space.frame.width);
      const top = Math.max(0, space.frame.y);
      const bottom = Math.min(visibleHeight, space.frame.y + space.textSky);
      if (right > left && bottom > top) {
        widthLimit = Math.min(space.frame.width * .63, (right - left) * .9);
        heightLimit = (bottom - top) * .76;
        centerX = projection.x((left + right) / 2);
        centerY = projection.y(top + (bottom - top) * .46);
      }
    }
    const width = scale * Math.min(widthLimit, heightLimit / Math.max(mask.ratio, .12));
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
