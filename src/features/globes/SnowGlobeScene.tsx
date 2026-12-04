"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { DoubleSide, type Group } from "three";
import { ActivityCanvas } from "@/features/graphics/ActivityCanvas";
import { SnowParticles } from "./SnowParticles";
import { createEvergreenGeometry } from "./evergreenGeometry";
import { BASE_PROFILE, GLASS_FRAGMENT, GLASS_UNIFORMS, GLASS_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX } from "./globeMaterials";
import type { GlobeObject, GlobeObjectId } from "./globeLayout";

const BASE_COLORS = { bronze: "#806144", wood: "#815035", gold: "#ba8740" };

function Evergreen() {
  const geometry = useMemo(() => createEvergreenGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <group>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.032, 0.052, 0.25, 10]} />
        <meshStandardMaterial color="#593a27" roughness={0.86} />
      </mesh>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.82} side={DoubleSide} />
      </mesh>
      <mesh position={[0, 1.04, 0]} scale={[1, 1.22, 0.52]}>
        <octahedronGeometry args={[0.079]} />
        <meshStandardMaterial color="#ffdb80" emissive="#da8c35" emissiveIntensity={0.38} metalness={0.5} roughness={0.24} />
      </mesh>
      {Array.from({ length: 18 }, (_, i) => {
        const height = 0.18 + (i / 18) * 0.7;
        const radius = 0.33 - height * 0.32;
        const theta = i * 2.399963;
        const ornament = i % 4 === 0;
        return <mesh key={i} position={[Math.cos(theta) * radius, height, Math.sin(theta) * radius]}>
          <sphereGeometry args={[ornament ? 0.028 : 0.018, 8, 6]} />
          <meshStandardMaterial color={ornament ? "#ba324a" : "#ffd997"}
            emissive={ornament ? "#391016" : "#ffae42"} emissiveIntensity={ornament ? 0.12 : 1.5}
            metalness={ornament ? 0.48 : 0.15} roughness={0.29} />
        </mesh>;
      })}
    </group>
  );
}

function Figurine({ id }: { id: GlobeObjectId }) {
  if (id === "tree") return <Evergreen />;
  if (id === "cabin") return (
    <group>
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[0.54, 0.44, 0.47]} />
        <meshStandardMaterial color="#77492f" roughness={0.82} />
      </mesh>
      {[0.08, 0.15, 0.22, 0.29, 0.36, 0.43].map((y, i) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[0.554, 0.051, 0.484]} />
          <meshStandardMaterial color={i % 2 ? "#865537" : "#9b6846"} roughness={0.82} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[0.169 * side, 0.52, 0]} rotation={[0, 0, -side * 0.54]}>
          <mesh>
            <boxGeometry args={[0.397, 0.049, 0.61]} />
            <meshStandardMaterial color="#392e2a" roughness={0.89} />
          </mesh>
          <mesh position={[0, 0.034, 0]}>
            <boxGeometry args={[0.402, 0.027, 0.6]} />
            <meshStandardMaterial color="#e6edf2" roughness={0.79} />
          </mesh>
        </group>
      ))}
      <mesh position={[-0.14, 0.6, -0.11]}>
        <boxGeometry args={[0.077, 0.22, 0.084]} />
        <meshStandardMaterial color="#66514b" roughness={0.86} />
      </mesh>
      {[0.24, -0.24].map((z) => (
        <group key={z} position={[0, 0.274, z]}>
          {[-0.145, 0.145].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <mesh>
                <boxGeometry args={[0.119, 0.133, 0.024]} />
                <meshStandardMaterial color="#482a20" roughness={0.65} />
              </mesh>
              {[-1, 1].flatMap((a) => [-1, 1].map((b) => (
                <mesh key={`${a}:${b}`} position={[a * 0.024, b * 0.027, Math.sign(z) * 0.016]}>
                  <boxGeometry args={[0.038, 0.043, 0.008]} />
                  <meshStandardMaterial color="#ffc576" emissive="#ff9f38" emissiveIntensity={0.84} />
                </mesh>
              )))}
            </group>
          ))}
        </group>
      ))}
      <mesh position={[0, 0.108, 0.253]}>
        <boxGeometry args={[0.094, 0.208, 0.025]} />
        <meshStandardMaterial color="#472c24" roughness={0.85} />
      </mesh>
    </group>
  );
  if (id === "reindeer") return (
    <group>
      <mesh position={[0, 0.39, 0]} scale={[0.31, 0.17, 0.15]}>
        <sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#9d6444" />
      </mesh>
      <mesh position={[0.24, 0.56, 0]} scale={[0.15, 0.2, 0.12]}>
        <sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#b77c52" />
      </mesh>
      <mesh position={[0.37, 0.55, 0]}>
        <sphereGeometry args={[0.05, 10, 8]} /><meshStandardMaterial color="#e76072" />
      </mesh>
      {[-0.17, 0.17].flatMap((x) => [-0.09, 0.09].map((z) =>
        <mesh key={`${x}:${z}`} position={[x, 0.16, z]}>
          <cylinderGeometry args={[0.032, 0.022, 0.31, 8]} /><meshStandardMaterial color="#694330" />
        </mesh>
      ))}
      {[-0.08, 0.08].map((z) => (
        <group key={z} position={[0.24, 0.78, z]}>
          <mesh rotation={[z * 5, 0, 0.2]}>
            <cylinderGeometry args={[0.018, 0.025, 0.24, 6]} /><meshStandardMaterial color="#ecd1a4" />
          </mesh>
          <mesh position={[-0.045, 0.02, 0]} rotation={[0, 0, 0.67]}>
            <cylinderGeometry args={[0.012, 0.018, 0.135, 6]} /><meshStandardMaterial color="#ecd1a4" />
          </mesh>
        </group>
      ))}
    </group>
  );
  return (
    <group>
      {[[-0.23, 0.62], [0, 1], [0.23, 0.62]].map(([x, height]) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.085, 0]}>
            <boxGeometry args={[0.23, 0.17, 0.23]} /><meshStandardMaterial color="#e4cb9a" />
          </mesh>
          <mesh position={[0, height * 0.55, 0]}>
            <cylinderGeometry args={[0.018, 0.135, height * 0.88, 8]} />
            <meshStandardMaterial color="#efdab4" roughness={0.67} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function GlobeTurntable({ children, angleRef, dragAngle, spinning, reduced }: {
  children: ReactNode;
  dragAngle: number | null;
  angleRef: RefObject<number>;
  spinning: boolean;
  reduced: boolean;
}) {
  const group = useRef<Group>(null);
  useFrame((_, dt) => {
    if (spinning) angleRef.current = (angleRef.current + Math.min(dt, 0.05) * (reduced ? 12 : 29)) % 360;
    if (group.current) group.current.rotation.y = angleRef.current * Math.PI / 180;
  });
  return <group ref={group} rotation-y={dragAngle === null ? undefined : dragAngle * Math.PI / 180}>{children}</group>;
}

export default function SnowGlobeScene({ objects, base, angleRef, dragAngle, spinning, shake, reduced }: {
  objects: GlobeObject[];
  base: keyof typeof BASE_COLORS;
  angleRef: RefObject<number>;
  dragAngle: number | null;
  spinning: boolean;
  shake: number;
  reduced: boolean;
}) {
  return (
    <ActivityCanvas
      className="pointer-events-none"
      style={{ position: "absolute", inset: 0 }}
      camera={{ position: [0, 0.35, 4.6], fov: 37 }}
      gl={{ alpha: false, antialias: true }}
      frameloop={reduced && !spinning ? "demand" : "always"}
    >
      <color attach="background" args={["#10282b"]} />
      <hemisphereLight args={["#c6e5fb", "#463128", 1.5]} />
      <directionalLight position={[-4, 3, 4]} color="#ffdfb7" intensity={2.75} />
      <directionalLight position={[3, 2, -4]} color="#a8ddff" intensity={2.2} />
      <mesh position={[0, -0.976, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.65, 1.12, 1]}>
        <circleGeometry args={[1, 48]} />
        <shaderMaterial transparent depthWrite={false} vertexShader={SHADOW_VERTEX} fragmentShader={SHADOW_FRAGMENT} />
      </mesh>
      <group position={[0, 0.19, 0]}>
        <GlobeTurntable angleRef={angleRef} dragAngle={dragAngle} spinning={spinning} reduced={reduced}>
          <mesh position={[0, -0.66, 0]} scale={[0.847, 0.092, 0.847]}>
            <sphereGeometry args={[1, 48, 18]} />
            <meshStandardMaterial color="#edf1f3" roughness={0.87} />
          </mesh>
          {objects.map(({ id, x, z }) => (
            <group key={id} position={[x, -0.622, z]}>
              <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.24, 24]} />
                <shaderMaterial transparent depthWrite={false} vertexShader={SHADOW_VERTEX} fragmentShader={SHADOW_FRAGMENT} />
              </mesh>
              <group position={[0, 0.035, 0]} scale={objects.length > 1 ? 0.76 : 1}>
                <Figurine id={id} />
              </group>
            </group>
          ))}
        </GlobeTurntable>
        <SnowParticles shake={shake} reduced={reduced} />
        <mesh renderOrder={2}>
          <sphereGeometry args={[1.1, 48, 32]} />
          <shaderMaterial
            transparent depthWrite={false}
            uniforms={GLASS_UNIFORMS}
            vertexShader={GLASS_VERTEX}
            fragmentShader={GLASS_FRAGMENT}
          />
        </mesh>
        <mesh>
          <latheGeometry args={[BASE_PROFILE, 64]} />
          <meshStandardMaterial color={BASE_COLORS[base]} metalness={base === "wood" ? 0.06 : 0.64} roughness={base === "wood" ? 0.58 : 0.31} />
        </mesh>
        {([[-1.083, 0.989, 0.021], [-1.032, 0.946, 0.009], [-0.792, 0.874, 0.012], [-0.713, 0.87, 0.018]] as const).map(([y, radius, thickness]) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[radius, thickness, 8, 64]} />
            <meshStandardMaterial color="#dabe89" metalness={0.69} roughness={0.31} />
          </mesh>
        ))}
      </group>
    </ActivityCanvas>
  );
}
