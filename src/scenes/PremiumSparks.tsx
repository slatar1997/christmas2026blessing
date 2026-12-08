"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferAttribute, Color, DynamicDrawUsage, Vector4, type BufferGeometry, type ShaderMaterial } from "three";
import { fireworkRandom, type NewYearCue } from "./newYearCues";

import { fireworkForeground, fireworkProjection, positionFireworkForeground, type FireworkSceneSpace } from "./fireworkSceneSpace";

const MAX_PARTICLES = 96;
const MAX_HEADS = 1500;
const LEVELS = [30, 58, MAX_PARTICLES];
const SEGMENTS = [1, 2, 3];
const TAU = Math.PI * 2;

function createBuffer(count: number, stride: number) {
  return new BufferAttribute(new Float32Array(count * stride), stride).setUsage(DynamicDrawUsage);
}

function paint(position: BufferAttribute, color: BufferAttribute, index: number, x: number, y: number, tint: Color, gain: number) {
  position.setXYZ(index, x, y, 0);
  color.setXYZ(index, tint.r * gain, tint.g * gain, tint.b * gain);
}

function geometryUpdate(mesh: BufferGeometry | null, count: number) {
  if (!mesh) return;
  mesh.setDrawRange(0, count);
  if (count === 0) return;
  for (const attribute of Object.values(mesh.attributes)) {
    if (attribute instanceof BufferAttribute) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, count * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }
}

export function PremiumSparks({ cues, startedAt, readClock, space }: {
  cues: readonly NewYearCue[];
  startedAt: number;
  readClock: () => number;
  space: FireworkSceneSpace;
}) {
  const headMesh = useRef<BufferGeometry>(null);
  const trailMesh = useRef<BufferGeometry>(null);
  const fogMesh = useRef<BufferGeometry>(null);
  const headMaterial = useRef<ShaderMaterial>(null);
  const quality = useRef({ level: 1, elapsed: 0, frame: .016 });
  const buffers = useMemo(() => ({
    heads: createBuffer(MAX_HEADS, 3), colors: createBuffer(MAX_HEADS, 3), sizes: createBuffer(MAX_HEADS, 1),
    trails: createBuffer(MAX_HEADS * 6, 3), trailColors: createBuffer(MAX_HEADS * 6, 3),
    fog: createBuffer(72, 3), haze: createBuffer(72, 2),
    uniforms: { dpr: { value: 1 }, foreground: { value: new Vector4() } },
  }), []);
  const shells = useMemo(() => cues.map(cue => {
    const particles = Array.from({ length: MAX_PARTICLES }, (_, index) => {
      const phase = index / MAX_PARTICLES;
      const id = cue.id * MAX_PARTICLES + index;
      const jitter = fireworkRandom(id + 31);
      const angle = cue.kind === "ring" ? phase * TAU
        : cue.kind === "palm" ? (index % 8) * TAU / 8 + (jitter - .5) * .19
        : index * 2.399963;
      const projection = cue.kind === "ring" || cue.kind === "waterfall" ? 1 : Math.sqrt(1 - (phase * 2 - 1) ** 2);
      return { x: Math.cos(angle) * projection, y: Math.sin(angle) * projection, jitter,
        speed: .64 + fireworkRandom(id + 67) * .53, phase: fireworkRandom(id + 111) };
    });
    return { cue, particles, hot: new Color(cue.color), cold: new Color(cue.secondColor) };
  }), [cues]);
  const tint = useMemo(() => new Color(), []);
  const white = useMemo(() => new Color("#fff8e9"), []);

  useFrame(({ viewport, size, gl, setDpr }, dt) => {
    if (!size.width || !size.height) return;
    const q = quality.current;
    q.frame += (Math.min(dt, .1) - q.frame) * .09;
    q.elapsed += dt;
    if (q.elapsed > (q.frame > .029 ? 1.1 : 5)) {
      const level = q.frame > .029 ? Math.max(0, q.level - 1) : q.frame < .0175 ? Math.min(2, q.level + 1) : q.level;
      const target = level === 0 && q.frame > .048 ? .52 : [.66, .85, 1.12][level];
      if (gl.getPixelRatio() !== target) setDpr(target);
      q.level = level;
      q.elapsed = 0;
    }
    const dpr = gl.getPixelRatio();
    if (headMaterial.current) headMaterial.current.uniforms.dpr.value = dpr;
    positionFireworkForeground(buffers.uniforms.foreground.value, space, size.height, dpr);
    let head = 0, line = 0, fog = 0;
    const time = readClock() - startedAt;
    const projection = fireworkProjection(viewport, size);
    const width = space.frame.width * projection.scale;
    const sky = space.sky * projection.scale;
    const count = LEVELS[q.level];
    const segments = SEGMENTS[q.level];

    for (const shell of shells) {
      const { cue, particles, hot, cold } = shell;
      if (cue.launch > time + 400) break;
      if (cue.launch > time || time - cue.burst > 3550) continue;
      const age = (time - cue.burst) / 1000;
      const centerX = projection.x(space.frame.x + cue.x * space.frame.width);
      const centerY = projection.y(space.frame.y + space.sky * cue.height);
      const launchDuration = cue.burst - cue.launch;

      if (age < 0) {
        let previousX = 0, previousY = 0;
        for (let segment = 0; segment <= segments + 1; segment++) {
          const t = Math.max(0, (time - cue.launch - segment * 45) / launchDuration);
          const x = centerX + cue.drift * width * (1 - t * t);
          const y = centerY - sky * 1.55 * (1 - t) ** 1.4;
          if (!segment) {
            paint(buffers.heads, buffers.colors, head, x, y, white, 1);
            buffers.sizes.setX(head++, 7);
          } else {
            paint(buffers.trails, buffers.trailColors, line++, previousX, previousY, hot, .95 / segment);
            paint(buffers.trails, buffers.trailColors, line++, x, y, hot, .26 / segment);
          }
          previousX = x; previousY = y;
        }
        continue;
      }

      if (age < .48 && head < MAX_HEADS) {
        paint(buffers.heads, buffers.colors, head, centerX, centerY, white, Math.exp(-age * 5) * 1.55);
        buffers.sizes.setX(head++, 14 + age * 52);
      }
      if (age < 3 && fog + 3 < 72) {
        for (let j = 0; j < 3; j++) {
          buffers.fog.setXYZ(fog, centerX + (j - 1) * age * width * .032, centerY + age * sky * .065, -.1);
          buffers.haze.setXY(fog++, (18 + age * 25 + j * 7) * dpr,
            .16 * Math.min(age * 7, 1) * (1 - age / 3) ** 2);
        }
      }

      const willow = cue.kind === "willow";
      const waterfall = cue.kind === "waterfall";
      const ring = cue.kind === "ring";
      const palm = cue.kind === "palm";
      const peony = cue.kind === "peony";
      const crackling = cue.kind === "crackling";
      const strobe = cue.kind === "strobe";
      const radius = Math.min(sky * 1.16, width * .29) * cue.size;
      const life = willow || waterfall ? 3.35 : 2.25;
      const trailStep = willow || waterfall || palm ? .092 : peony ? .034 : .061;

      for (let i = 0; i < count && head < MAX_HEADS && line < MAX_HEADS * 6 - 6; i++) {
        const p = particles[Math.floor(i * MAX_PARTICLES / count)];
        const secondary = cue.kind === "multi-stage" && i % 2 === 1;
        const t = age - (secondary ? .410 : 0);
        if (t < 0 || t > life) continue;
        const flicker = strobe ? .15 + .85 * Math.max(0, Math.sin(t * 23 + p.phase * TAU)) ** 3
          : crackling && t > .63 ? .18 + Math.max(0, Math.sin(t * 43 + p.phase * TAU)) ** 6 : 1;
        const opacity = Math.min(1, t * 28 + .3) * (1 - t / life) ** (peony ? 2 : 1.25) * flicker;
        tint.copy(secondary ? cold : hot).lerp(secondary ? hot : cold, Math.min(.82, t * .27 + p.jitter * .28));
        let previousX = 0, previousY = 0;
        for (let k = 0; k <= segments; k++) {
          const trailAge = Math.max(0, t - k * trailStep);
          const distance = radius * -Math.expm1(-trailAge * (peony ? 3.8 : willow ? 1.75 : 2.45)) *
            (ring ? 1 : p.speed) * (secondary ? .65 : 1);
          const snap = crackling && trailAge > .63 ? radius * .033 * Math.sin(trailAge * 29 + p.phase * TAU) : 0;
          const x = centerX + (waterfall ? (p.phase - .5) * 1.85 : p.x) * distance + snap;
          const y = centerY + p.y * distance * (waterfall ? .095 : ring ? .65 : 1)
            - sky * trailAge ** 2 * (waterfall ? .28 + p.jitter * .16 : willow ? .17 : .082);
          if (!k) {
            paint(buffers.heads, buffers.colors, head, x, y, tint, opacity * 1.27);
            buffers.sizes.setX(head++, (peony ? 5.1 : 6.45) + p.jitter * 2.2);
          } else {
            paint(buffers.trails, buffers.trailColors, line++, previousX, previousY, tint, opacity * (.82 - k * .15));
            paint(buffers.trails, buffers.trailColors, line++, x, y, tint, opacity * (.64 - k * .16));
          }
          previousX = x; previousY = y;
        }
      }
    }

    geometryUpdate(headMesh.current, head);
    geometryUpdate(trailMesh.current, line);
    geometryUpdate(fogMesh.current, fog);
  });

  return <>
    <points renderOrder={1} frustumCulled={false}>
      <bufferGeometry ref={fogMesh}>
        <primitive object={buffers.fog} attach="attributes-position" />
        <primitive object={buffers.haze} attach="attributes-haze" />
      </bufferGeometry>
      <shaderMaterial uniforms={buffers.uniforms} transparent depthWrite={false}
        vertexShader={`attribute vec2 haze; varying float opacity;
          void main(){ opacity=haze.y; gl_PointSize=haze.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
        fragmentShader={`
          ${fireworkForeground}
          varying float opacity;
          void main(){ gl_FragColor=vec4(.51,.49,.58,fireworkVisibility()*opacity*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5)))); }`} />
    </points>
    <lineSegments renderOrder={2} frustumCulled={false}>
      <bufferGeometry ref={trailMesh}>
        <primitive object={buffers.trails} attach="attributes-position" />
        <primitive object={buffers.trailColors} attach="attributes-color" />
      </bufferGeometry>
      <shaderMaterial uniforms={buffers.uniforms} vertexColors transparent depthWrite={false} toneMapped={false}
        vertexShader={`varying vec3 light;
          void main(){ light=color; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
        fragmentShader={`
          ${fireworkForeground}
          varying vec3 light;
          void main(){ float energy=max(light.r,max(light.g,light.b));
            if(energy<.012) discard;
            gl_FragColor=vec4(light/energy,fireworkVisibility()*clamp(pow(energy,.72)*1.2,0.,1.));
            #include <colorspace_fragment>
          }`} />
    </lineSegments>
    <points renderOrder={3} frustumCulled={false}>
      <bufferGeometry ref={headMesh}>
        <primitive object={buffers.heads} attach="attributes-position" />
        <primitive object={buffers.colors} attach="attributes-color" />
        <primitive object={buffers.sizes} attach="attributes-size" />
      </bufferGeometry>
      <shaderMaterial ref={headMaterial} uniforms={buffers.uniforms} vertexColors transparent depthWrite={false} toneMapped={false}
        vertexShader={`uniform float dpr; attribute float size; varying vec3 light;
          void main(){ light=color; gl_PointSize=size*dpr; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
        fragmentShader={`
          ${fireworkForeground}
          varying vec3 light;
          void main(){ float r=length(gl_PointCoord-.5); float core=1.-smoothstep(.04,.20,r);
            float glow=.39*(1.-smoothstep(.08,.5,r));
            float energy=max(light.r,max(light.g,light.b));
            float alpha=fireworkVisibility()*clamp((core+glow)*pow(energy,.72)*1.22,0.,1.);
            if(alpha<.012) discard;
            gl_FragColor=vec4(mix(light/max(energy,.012),vec3(1.),core*.64),alpha);
            #include <colorspace_fragment>
          }`} />
    </points>
  </>;
}
