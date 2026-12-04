"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferAttribute, DynamicDrawUsage, type BufferGeometry, type ShaderMaterial } from "three";

const COUNT = 186;
const RADIUS = 1.038;
const FLOOR = -0.565;
const HEIGHT = 0.98;

function seed(index: number) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const vertexShader = `
  uniform float pixelScale;
  attribute vec3 flake;
  varying vec3 detail;
  varying float light;
  varying float visibility;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    detail = flake;
    light = clamp(0.54 + 0.30 * position.y + 0.19 * position.z - 0.12 * position.x, 0.25, 1.0);
    visibility = smoothstep(-0.565, -0.43, position.y) * (1.0 - smoothstep(0.83, 1.0, position.y));
    gl_PointSize = clamp(flake.x * pixelScale * (4.4 / -viewPosition.z), 1.0, 16.0);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const fragmentShader = `
  varying vec3 detail;
  varying float light;
  varying float visibility;

  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float angle = atan(p.y, p.x + 0.0001) + detail.y;
    float radius = length(p);
    float outline = 0.59 + 0.12 * cos(angle * 6.0) + 0.07 * sin(angle * 3.0);
    float crystal = 1.0 - smoothstep(outline - 0.14, outline + 0.16, radius);
    float core = 1.0 - smoothstep(0.12, 0.65, radius);
    float halo = exp(-radius * radius * 5.0);
    float alpha = (crystal * 0.65 + core * 0.27 + halo * 0.08) * detail.z * visibility;
    if (alpha < 0.026) discard;
    vec3 color = mix(vec3(0.37, 0.65, 0.83), vec3(1.0, 0.94, 0.86), light);
    gl_FragColor = vec4(color, alpha * (0.64 + light * 0.36));
    #include <colorspace_fragment>
  }
`;

export function SnowParticles({ shake, reduced }: { shake: number; reduced: boolean }) {
  const geometry = useRef<BufferGeometry>(null);
  const material = useRef<ShaderMaterial>(null);
  const motion = useRef({ shake, age: 10, time: 0, velocity: new Float32Array(COUNT) });
  const uniforms = useMemo(() => ({ pixelScale: { value: 1 } }), []);

  const { positions, flakes } = useMemo(() => {
    const points = new Float32Array(COUNT * 3);
    const styles = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const phase = i * 7;
      const y = FLOOR + 0.04 + seed(phase + 1) * 1.42;
      const wall = Math.sqrt(RADIUS ** 2 - y ** 2);
      const radius = Math.sqrt(seed(phase + 2)) * wall * 0.94;
      const angle = seed(phase + 3) * Math.PI * 2;
      points.set([Math.cos(angle) * radius, y, Math.sin(angle) * radius], i * 3);
      const size = 1.5 + seed(phase + 4) ** 2.6 * 4.6;
      styles.set([size, seed(phase + 5) * Math.PI, 0.53 + seed(phase + 6) * 0.44], i * 3);
    }
    return {
      positions: new BufferAttribute(points, 3).setUsage(DynamicDrawUsage),
      flakes: new BufferAttribute(styles, 3),
    };
  }, []);

  useFrame((state, dt) => {
    if (material.current) {
      material.current.uniforms.pixelScale.value = state.size.height / 340 * state.gl.getPixelRatio();
    }
    const current = motion.current;
    const boost = current.shake !== shake;
    current.shake = shake;
    if (reduced) return;

    const attribute = geometry.current?.getAttribute("position");
    if (!attribute) return;
    const step = Math.min(dt, 0.04);
    current.age = boost ? 0 : current.age + step;
    current.time += step;
    const turbulence = Math.exp(-current.age * 0.77);
    const wind = step * (0.075 + 1.55 * turbulence);
    const cos = Math.cos(wind);
    const sin = Math.sin(wind);
    const data = attribute.array;
    for (let i = 0; i < COUNT; i++) {
      const index = i * 3;
      const x = data[index];
      const z = data[index + 2];
      const phase = i * 2.399963;
      const fallSpeed = 0.078 + (i % 17) * 0.008;
      let velocity = current.velocity[i];
      if (boost) velocity = Math.max(velocity, 1.28 + (i % 19) * 0.085);
      velocity += (-fallSpeed - velocity) * Math.min(1, step * (1.35 + (i % 8) * 0.11));
      let y = data[index + 1] + step * velocity;
      let nextX = x * cos - z * sin + Math.sin(phase + current.time * 1.22) * step * (0.05 + turbulence * 0.28);
      let nextZ = x * sin + z * cos + Math.cos(phase + current.time * 1.08) * step * (0.05 + turbulence * 0.28);
      if (y > HEIGHT) {
        y = HEIGHT - 0.013;
        velocity *= -0.23;
      } else if (y < FLOOR) {
        if (current.age < 4) {
          y = FLOOR;
        } else {
          y = 0.75 + seed(i + 900) * 0.22;
          nextX = Math.cos(phase) * 0.55;
          nextZ = Math.sin(phase) * 0.55;
        }
        velocity = -fallSpeed;
      }
      const limit = Math.sqrt(Math.max(0, RADIUS ** 2 - y ** 2));
      const radius = Math.hypot(nextX, nextZ);
      const scale = radius > limit ? limit / radius : 1;
      current.velocity[i] = velocity;
      data[index] = nextX * scale;
      data[index + 1] = y;
      data[index + 2] = nextZ * scale;
    }
    attribute.needsUpdate = true;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geometry}>
        <primitive object={positions} attach="attributes-position" />
        <primitive object={flakes} attach="attributes-flake" />
      </bufferGeometry>
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertexShader}
        fragmentShader={fragmentShader} transparent depthWrite={false} />
    </points>
  );
}
