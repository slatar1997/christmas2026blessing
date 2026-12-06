"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import { BufferAttribute, Color, DynamicDrawUsage, PerspectiveCamera, type BufferGeometry, type ShaderMaterial } from "three";
import { createSnowMotion, SNOW_COUNT } from "./snowMotion";

const vertexShader = `
  uniform float pixelScale;
  attribute vec3 flake;
  varying vec3 style;
  varying float front;
  varying float visibility;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    style = flake;
    front = smoothstep(-5.5, -3.7, viewPosition.z);
    visibility = smoothstep(-0.572, -0.49, position.y);
    gl_PointSize = clamp(flake.x * pixelScale * mix(0.84, 1.22, front), 1.0, 18.0);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const fragmentShader = `
  uniform vec3 tint;
  varying vec3 style;
  varying float front;
  varying float visibility;

  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    p.x *= 1.0 + 0.18 * style.y;
    float angle = atan(p.y, p.x + 0.0001) + style.y * 3.14159;
    float r = length(p);
    float edge = 0.72 + 0.11 * cos(angle * 6.0);
    float crystal = 1.0 - smoothstep(edge - 0.33, edge + 0.1, r);
    float alpha = crystal * style.z * visibility * mix(0.54, 0.95, front);
    if (alpha < 0.022) discard;
    vec3 color = mix(vec3(0.42, 0.68, 0.85), vec3(0.91, 0.96, 1.0), front);
    color = color * mix(tint, vec3(1.0), 0.27);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

export function SnowParticles({ shake, reduced, color, angleRef, pitch }: {
  shake: number;
  reduced: boolean;
  color: string;
  angleRef: RefObject<number>;
  pitch: number;
}) {
  const material = useRef<ShaderMaterial>(null);
  const geometry = useRef<BufferGeometry>(null);
  const lastShake = useRef(shake);
  const lastView = useRef({ yaw: 0, pitch });
  const width = useThree((state) => state.size.width);
  const uniforms = useMemo(() => ({ pixelScale: { value: 1 }, tint: { value: new Color(color) } }), [color]);
  const { motion, positions, flakes } = useMemo(() => {
    const motion = createSnowMotion();
    return {
      motion,
      positions: new BufferAttribute(motion.positions, 3).setUsage(DynamicDrawUsage),
      flakes: new BufferAttribute(motion.flakes, 3),
    };
  }, []);

  useFrame((state, delta) => {
    if (material.current) {
      const zoom = state.camera instanceof PerspectiveCamera
        ? Math.tan(35 * Math.PI / 360) / Math.tan(state.camera.fov * Math.PI / 360)
        : 1;
      material.current.uniforms.pixelScale.value = state.size.height / 495 * state.gl.getPixelRatio() * zoom;
    }
    const shouldShake = lastShake.current !== shake;
    lastShake.current = shake;
    const previous = lastView.current;
    const yaw = angleRef.current;
    const yawDelta = ((yaw - previous.yaw + 540) % 360) - 180;
    const pitchDelta = pitch - previous.pitch;
    previous.yaw = yaw;
    previous.pitch = pitch;
    if (reduced) return;
    if (shouldShake) motion.shake(shake);
    else motion.stir(yawDelta, pitchDelta);
    motion.advance(delta);
    const attribute = geometry.current?.getAttribute("position");
    if (attribute) attribute.needsUpdate = true;
  });

  return (
    <points frustumCulled={false} renderOrder={1}>
      <bufferGeometry ref={geometry} drawRange={{ start: 0, count: reduced ? 180 : width < 480 ? 620 : SNOW_COUNT }}>
        <primitive object={positions} attach="attributes-position" />
        <primitive object={flakes} attach="attributes-flake" />
      </bufferGeometry>
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertexShader}
        fragmentShader={fragmentShader} transparent depthWrite={false} />
    </points>
  );
}
