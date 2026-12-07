"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferAttribute, Color, DynamicDrawUsage, type BufferGeometry, type ShaderMaterial } from "three";
import { ActivityCanvas } from "@/features/graphics/ActivityCanvas";

import { FIREWORK_ASCENT_MS, FIREWORK_CUE_INTERVAL_MS } from "./fireworkTiming";
import { PremiumSparks } from "./PremiumSparks";
import type { NewYearCue } from "./newYearCues";
import { TextFirework } from "./TextFirework";
import type { FireworkTextCue } from "./fireworkTextCues";

import { FIREWORK_OVERSCAN, fireworkProjection, type FireworkSceneSpace } from "./fireworkSceneSpace";

const ASCENT = FIREWORK_ASCENT_MS / 1000;
const PARTICLES = 64;
const TRAIL = 5;
const SLOTS = 6;
const PERIOD = FIREWORK_CUE_INTERVAL_MS / 1000;
const PARTICLE_COUNTS = [26, 44, PARTICLES];
const TRAIL_COUNTS = [3, 4, TRAIL];
const SMOKE_COUNTS = [2, 4, 7];
const POINT_SIZES = [4.4, 5, 5.6];
const COLORS = ["#ffd27b", "#ff9bbc", "#fff0c3", "#9ce4cf", "#b7bbff"];
const SHOW_RENDERER = { antialias: false, powerPreference: "high-performance" } as const;

function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

type SceneShow = { cues: readonly NewYearCue[]; readClock: () => number; space: FireworkSceneSpace };

function Sparks({ startedAt, accent, overScene }: {
  startedAt: number; accent?: string; overScene?: boolean;
}) {
  const buffers = useMemo(() => {
    const count = PARTICLES * TRAIL * SLOTS;
    return {
      position: new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage),
      color: new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage),
      strength: new BufferAttribute(new Float32Array(count), 1).setUsage(DynamicDrawUsage),
      palette: [accent ?? COLORS[0], ...COLORS.slice(1)].map((value) => new Color(value)),
    };
  }, [accent]);

  const smokePositions = useMemo(() => new Float32Array(SLOTS * 7 * 3), []);
  const smokeStyles = useMemo(() => new Float32Array(SLOTS * 7 * 2), []);
  const mesh = useRef<BufferGeometry>(null);
  const smoke = useRef<BufferGeometry>(null);
  const appearance = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ pointSize: { value: 3 } }), []);
  const quality = useRef({ level: 1, average: 0.016, window: 0, cooldown: 0 });
  useFrame(({ viewport, size, gl }, dt) => {
    if (!size.width || !size.height) return;
    const { scale, visibleWidth, visibleHeight } = fireworkProjection(viewport, size);
    const width = visibleWidth * scale;
    const height = visibleHeight * scale;
    const q = quality.current;
    q.average += (Math.min(dt, 0.1) - q.average) * 0.05;
    q.window += dt;
    q.cooldown += dt;
    if (q.window >= 2.5 && q.cooldown >= 5) {
      const next = q.average > 0.03 ? Math.max(0, q.level - 1) : q.average < 0.019 ? Math.min(2, q.level + 1) : q.level;
      if (next !== q.level) q.cooldown = 0;
      q.level = next;
      q.window = 0;
    }
    const particles = PARTICLE_COUNTS[q.level];
    const trails = TRAIL_COUNTS[q.level];
    if (appearance.current) appearance.current.uniforms.pointSize.value = POINT_SIZES[q.level] * gl.getPixelRatio();
    const mist = smoke.current;
    const mistPositions = mist?.getAttribute("position");
    const mistStyles = mist?.getAttribute("style");
    let mistCount = 0;
    const geometry = mesh.current;
    if (!geometry) return;
    const position = geometry.getAttribute("position");
    const colors = geometry.getAttribute("color");
    const strengths = geometry.getAttribute("strength");
    const elapsed = Math.max(0, (Date.now() - startedAt) / 1000);
    const latest = Math.floor(elapsed / PERIOD);
    let offset = 0;
    for (let i = Math.max(0, latest - SLOTS + 1); i <= latest; i++) {
      const age = elapsed - i * PERIOD;
      const ring = i % 3 === 1;
      const peak = overScene ? 0.66 + noise(i + 11) * 0.16 : 0.21 + noise(i + 11) * 0.52;
      const center = (noise(i + 5) - 0.5) * width * 0.71;
      const smokeAge = age - ASCENT;
      if (mistPositions && mistStyles && smokeAge >= 0 && smokeAge < 2.7) {
        for (let j = 0; j < SMOKE_COUNTS[q.level]; j++) {
          const drift = noise(i * 11 + j) - 0.5;
          mistPositions.setXYZ(mistCount, center + drift * smokeAge * 0.46,
            height * (-0.51 + peak) + smokeAge * 0.16 + drift * 0.16, -0.65);
          mistStyles.setXY(mistCount++, gl.getPixelRatio() * (14 + smokeAge * 23 + j * 3),
            (1 - Math.exp(-smokeAge * 8)) * (1 - smokeAge / 2.7) ** 2 * 0.12);
        }
      }
      const color = buffers.palette[i % buffers.palette.length];
      for (let j = 0; j < (age < ASCENT ? 1 : particles); j++) {
        const heading = j * 2.399963;
        const polar = (j / (particles - 1)) * 2 - 1;
        const planar = ring ? 1 : Math.sqrt(1 - polar * polar);
        const speed = .62 + noise(i * PARTICLES + j) * .36;
        for (let k = 0; k < trails; k++) {
          const t = age - k * .035;
          if (t < 0 || (j > 0 && t < ASCENT) || t > 2.65) continue;
          const burstAge = Math.max(0, t - ASCENT);
          const fade = Math.max(0, 1 - burstAge / 2) * Math.min(1, (2.65 - t) / .18);
          const distance = height * (overScene ? .24 : .34) * (1 - Math.exp(-burstAge * 1.75)) * speed;
          const launch = Math.min(1, t / ASCENT);
          const x = center + Math.cos(heading) * planar * distance;
          const y = height * (-.51 + peak * (1 - (1 - launch) ** 2))
            + Math.sin(heading) * planar * distance * (ring ? .48 : 1)
            - height * burstAge ** 2 * .036;
          position.setXYZ(offset, x, y, (ring ? Math.sin(heading) * .55 : polar) * distance);
          const glow = fade ** .95 * (1 - k / trails) * (t < ASCENT ? 1 : 1.4);
          colors.setXYZ(offset, color.r, color.g, color.b);
          strengths.setX(offset++, Math.min(glow, 1));
        }
      }
    }
    if (mist && mistPositions && mistStyles) {
      mist.setDrawRange(0, mistCount);
      mistPositions.needsUpdate = true;
      mistStyles.needsUpdate = true;
    }
    geometry.setDrawRange(0, offset);
    position.needsUpdate = true;
    colors.needsUpdate = true;
    strengths.needsUpdate = true;
  });
  return (
    <>
    <points renderOrder={1} frustumCulled={false}>
      <bufferGeometry ref={mesh}>
        <primitive object={buffers.position} attach="attributes-position" />
        <primitive object={buffers.color} attach="attributes-color" />
        <primitive object={buffers.strength} attach="attributes-strength" />
      </bufferGeometry>
      <shaderMaterial ref={appearance} uniforms={uniforms} vertexColors transparent depthWrite={false} toneMapped={false}
        vertexShader={`uniform float pointSize; attribute float strength; varying float power; varying vec3 tint;
          void main() { power=strength; tint=color; gl_PointSize=pointSize*(.73+.47*strength);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`}
        fragmentShader={`varying float power; varying vec3 tint;
          void main() {
          float r=length(gl_PointCoord-.5);
          float ember=1.0-smoothstep(.12,.28,r);
          float halo=.36*(1.0-smoothstep(.17,.5,r));
          float alpha=power*max(ember,halo);
          if(alpha<.015) discard;
          float core=power*(1.0-smoothstep(.035,.18,r));
          gl_FragColor=vec4(mix(tint,vec3(1.0),core*.85),alpha);
          #include <colorspace_fragment>
          }`} />
    </points>
    <points renderOrder={0} frustumCulled={false}>
      <bufferGeometry ref={smoke}>
        <bufferAttribute attach="attributes-position" args={[smokePositions, 3]} />
        <bufferAttribute attach="attributes-style" args={[smokeStyles, 2]} />
      </bufferGeometry>
      <shaderMaterial transparent depthWrite={false}
        vertexShader={`attribute vec2 style; varying float opacity;
          void main(){opacity=style.y;gl_PointSize=style.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying float opacity;
          void main(){vec2 p=gl_PointCoord-.5;float edge=1.-smoothstep(.06,.5,length(p));gl_FragColor=vec4(.45,.47,.56,edge*opacity);}`} />
    </points>
    </>
  );
}

export default function FireworksStage({ startedAt, accent, overScene, textCues, sceneShow, stableText }: {
  startedAt: number;
  accent?: string;
  overScene?: boolean;
  textCues?: FireworkTextCue[];
  sceneShow?: SceneShow;
  stableText?: boolean;
}) {
  return (
    <div data-fireworks-surface className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <ActivityCanvas
        className="pointer-events-none"
        style={{
          position: "absolute", inset: -FIREWORK_OVERSCAN,
          width: "auto", height: "auto",
        }}
        camera={{ position: [0, 0, 6], fov: 44 }}
        dpr={sceneShow ? .9 : undefined}
        gl={sceneShow ? SHOW_RENDERER : undefined}
      >
        {!stableText && (sceneShow
          ? <PremiumSparks startedAt={startedAt} {...sceneShow} />
          : <Sparks startedAt={startedAt} accent={accent} overScene={overScene} />)}
        {textCues?.length ? <TextFirework cues={textCues} overScene={overScene} readClock={sceneShow?.readClock} space={sceneShow?.space} still={stableText} /> : null}
      </ActivityCanvas>
    </div>
  );
}
