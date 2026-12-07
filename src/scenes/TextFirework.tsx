"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, Color, DynamicDrawUsage, type BufferGeometry, type ShaderMaterial } from "three";
import { TEXT_FIREWORK_MS, type FireworkTextCue } from "./fireworkTextCues";

import { BASE_FONT_SIZE, MASK_LINE_WIDTH, layoutFireworkText } from "./fireworkTextLayout";

const COUNT = 2000;
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function textMask(text: string, display: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 760;
  canvas.height = 480;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  text = text.replace(/\r\n?/gu, "\n").split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 3).join("\n");
  const family = display ? '"Mountains of Christmas", Georgia, serif' : '"Noto Sans Thai", sans-serif';
  ctx.font = `700 ${BASE_FONT_SIZE}px ${family}`;
  const fixedGreeting = text === "Happy New Year 2027" ? ["Happy New Year", "2027"]
    : text === "Happy New Year" ? [text] : null;
  const layout = fixedGreeting ? null : layoutFireworkText(text, ctx);
  const lines = fixedGreeting ?? layout?.lines ?? [text];
  const fontSize = layout
    ? BASE_FONT_SIZE * Math.min(1, MASK_LINE_WIDTH / Math.max(1, layout.width))
    : BASE_FONT_SIZE;
  ctx.font = `700 ${fontSize}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  const spacing = fontSize * (fixedGreeting ? 1.24 : 1.30);
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i].trim(), 380, 240 + (i - (lines.length - 1) / 2) * spacing, MASK_LINE_WIDTH);
  }
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const points: [number, number][] = [];
  let minX = 760, maxX = 0, minY = 480, maxY = 0;
  for (let y = 0; y < 480; y += 3) for (let x = 0; x < 760; x += 3) {
    if (pixels[(y * 760 + x) * 4 + 3] < 105) continue;
    points.push([x, y]);
    minX = Math.min(x, minX); maxX = Math.max(x, maxX);
    minY = Math.min(y, minY); maxY = Math.max(y, maxY);
  }
  const width = Math.max(maxX - minX, 200);
  const centerX = (maxX + minX) / 2;
  const centerY = (maxY + minY) / 2;
  const stride = Math.max(1, points.length / COUNT);
  return {
    points: points.filter((_, index) => Math.floor(index / stride) > Math.floor((index - 1) / stride))
      .slice(0, COUNT).map(([x, y]) => [(x - centerX) / width, (centerY - y) / width]),
    ratio: (maxY - minY) / width,
  };
}

export function TextFirework({ cues, overScene, readClock = Date.now, skyDepth }: { cues: FireworkTextCue[]; overScene?: boolean; readClock?: () => number; skyDepth?: number }) {
  const geometry = useRef<BufferGeometry>(null);
  const material = useRef<ShaderMaterial>(null);
  const masks = useRef(new Map<string, ReturnType<typeof textMask>>());
  const buffers = useMemo(() => ({
    position: new BufferAttribute(new Float32Array(COUNT * 3), 3).setUsage(DynamicDrawUsage),
    alpha: new BufferAttribute(new Float32Array(COUNT), 1).setUsage(DynamicDrawUsage),
  }), []);
  const uniforms = useMemo(() => ({ tint: { value: new Color() }, scale: { value: 1 } }), []);

  useEffect(() => {
    let cancelled = false;
    void Promise.allSettled([
      document.fonts.load('700 120px "Mountains of Christmas"'),
      document.fonts.load('700 120px "Noto Sans Thai"'),
    ]).then(() => {
      if (cancelled) return;
      masks.current = new Map(cues.map(({ text }) => [text, textMask(text, /^Happy New Year/i.test(text))]));
    });
    return () => { cancelled = true; };
  }, [cues]);

  useFrame(({ viewport, gl }) => {
    const mesh = geometry.current;
    if (!mesh) return;
    const now = readClock();
    const cue = cues.find(({ startedAt, durationMs = TEXT_FIREWORK_MS }) => now >= startedAt && now < startedAt + durationMs);
    const mask = cue && masks.current.get(cue.text);
    if (!cue || !mask) {
      mesh.setDrawRange(0, 0);
      return;
    }
    const age = (now - cue.startedAt) / (cue.durationMs ?? TEXT_FIREWORK_MS);
    const settle = 1 - (1 - Math.min(age / 0.3, 1)) ** 3;
    const drift = Math.max(0, (age - 0.75) / 0.25);
    const width = Math.min(viewport.width * 0.83, viewport.height * (skyDepth ? skyDepth * .62 : .29) / Math.max(mask.ratio, 0.12));
    const centerY = viewport.height * (skyDepth ? .5 - skyDepth * .49 : overScene ? 0.22 : 0.04);
    const position = mesh.getAttribute("position");
    const alpha = mesh.getAttribute("alpha");
    if (material.current) {
      material.current.uniforms.tint.value.set(cue.color);
      material.current.uniforms.scale.value = gl.getPixelRatio();
    }
    for (let i = 0; i < mask.points.length; i++) {
      const [x, y] = mask.points[i];
      const angle = noise(i + 43) * Math.PI * 2;
      const spread = (1 - settle) * (0.05 + noise(i + 13) * 0.31) + drift * 0.14;
      position.setXYZ(i,
        (x * settle + Math.cos(angle) * spread) * width,
        centerY + (y * settle + Math.sin(angle) * spread - (1 - settle) * 0.29 - drift * drift * 0.13) * width,
        0.1 + (noise(i + 79) - 0.5) * spread * width);
      const shimmer = 0.92 + 0.08 * Math.sin(age * 29 + i * 13.7);
      alpha.setX(i, Math.min(age * 12, 1) * shimmer * (1 - drift ** 1.25));
    }
    mesh.setDrawRange(0, mask.points.length);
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
          void main() { strength=alpha;gl_PointSize=(4.5+alpha*3.5)*scale;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`}
        fragmentShader={`uniform vec3 tint; varying float strength;
          void main(){float r=length(gl_PointCoord-.5);
          float ember=1.0-smoothstep(.17,.29,r);
          float halo=.34*(1.0-smoothstep(.19,.5,r));
          float a=strength*max(ember,halo);
          if(a<.015) discard;
          float core=1.0-smoothstep(.045,.17,r);
          gl_FragColor=vec4(mix(tint,vec3(1.0),core*.9),a);
          #include <colorspace_fragment>
          }`} />
    </points>
  );
}
