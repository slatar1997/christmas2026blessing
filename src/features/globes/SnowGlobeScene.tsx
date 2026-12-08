"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { AdditiveBlending, type CanvasTexture, DoubleSide, Matrix4, PerspectiveCamera, Shape, SRGBColorSpace, type Group, type InstancedMesh } from "three";
import type { GraphicsQuality } from "@/features/graphics/GraphicsQuality";
import { globeEngravingFont } from "@/lib/client/festivalCanvasFont";
import { ActivityCanvas } from "@/features/graphics/ActivityCanvas";
import { SnowParticles } from "./SnowParticles";
import { createEvergreenGeometry } from "./evergreenGeometry";
import { ChristmasDoll } from "./ChristmasDoll";
import { Gingerbread, Heart, HolidayFigure, Reindeer, Snowman } from "./WinterFigurines";
import { BASE_PROFILE, GLASS_FRAGMENT, GLASS_UNIFORMS, GLASS_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX, WINDOW_GLOW_FRAGMENT, applyWoodGrain } from "./globeMaterials";
import { FIGURINE_SCALE, FIGURINE_Y, GLOBE_FLOOR_RADIUS, GLOBE_RADIUS, type GlobeObject, type GlobeObjectId } from "./globeLayout";

const BASE_COLORS = { bronze: "#55301e", wood: "#825032", gold: "#ba8740" };
const star = new Shape();
for (let point = 0; point < 10; point++) {
  const angle = Math.PI / 2 + point * Math.PI / 5;
  const radius = point % 2 ? 0.033 : 0.079;
  if (point === 0) star.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  else star.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
}
star.closePath();
const gable = new Shape();
gable.moveTo(-0.282, 0.423);
gable.lineTo(0.282, 0.423);
gable.lineTo(0, 0.628);
gable.closePath();

const evergreenPositions = Array.from({ length: 18 }, (_, i) => {
  const y = .18 + i / 18 * .7;
  const radius = .33 - y * .32;
  const theta = i * 2.399963;
  return [Math.cos(theta) * radius, y, Math.sin(theta) * radius] as const;
});
const baublePositions = evergreenPositions.filter((_, i) => i % 4 === 0);
const lightPositions = evergreenPositions.filter((_, i) => i % 4 !== 0);

function EvergreenLights({ ornaments }: { ornaments: boolean }) {
  const mesh = useRef<InstancedMesh>(null);
  const positions = ornaments ? baublePositions : lightPositions;
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    const instance = mesh.current;
    if (!instance) return;
    const transform = new Matrix4();
    positions.forEach(([x, y, z], index) => instance.setMatrixAt(index, transform.makeTranslation(x, y, z)));
    instance.instanceMatrix.needsUpdate = true;
    instance.computeBoundingSphere();
    invalidate();
  }, [positions, invalidate]);
  return <instancedMesh ref={mesh} args={[undefined, undefined, positions.length]}>
    <sphereGeometry args={[ornaments ? .028 : .018, 8, 6]} />
    <meshStandardMaterial color={ornaments ? "#ba324a" : "#ffd997"}
      emissive={ornaments ? "#391016" : "#ffae42"} emissiveIntensity={ornaments ? .12 : 1.5}
      metalness={ornaments ? .48 : .15} roughness={.29} />
  </instancedMesh>;
}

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
      <mesh position={[0, 1.02, 0]}>
        <extrudeGeometry args={[star, { depth: 0.018, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }]} />
        <meshStandardMaterial color="#ffdb80" emissive="#da8c35" emissiveIntensity={0.38} metalness={0.5} roughness={0.24} />
      </mesh>
      <EvergreenLights ornaments />
      <EvergreenLights ornaments={false} />
    </group>
  );
}

function Figurine({ id }: { id: GlobeObjectId }) {
  if (id === "tree") return <Evergreen />;
  if (id === "cabin") return (
    <group rotation-y={-0.23}>
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[0.54, 0.44, 0.47]} />
        <meshStandardMaterial color="#77492f" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0, -0.235]}>
        <extrudeGeometry args={[gable, { depth: 0.47, bevelEnabled: false }]} />
        <meshStandardMaterial color="#9a5430" roughness={0.83} />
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
          {[-0.29, 0.29].map((z) => (
            <mesh key={z} position={[0, 0.025, z]}>
              <boxGeometry args={[0.405, 0.026, 0.036]} />
              <meshStandardMaterial color="#f2ead5" />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[-0.14, 0.6, -0.11]}>
        <boxGeometry args={[0.077, 0.22, 0.084]} />
        <meshStandardMaterial color="#66514b" roughness={0.86} />
      </mesh>
      <mesh position={[-0.14, 0.716, -0.11]}>
        <boxGeometry args={[0.104, 0.035, 0.104]} />
        <meshStandardMaterial color="#dfefff" />
      </mesh>
      <mesh position={[0, 0.505, 0.241]}>
        <boxGeometry args={[0.079, 0.075, 0.014]} />
        <meshStandardMaterial color="#ffce79" emissive="#ff9f38" emissiveIntensity={0.78} />
      </mesh>
      {[-0.145, 0.145].map((x) => (
        <mesh key={x} position={[x, 0.269, 0.27]} renderOrder={1}>
          <planeGeometry args={[0.37, 0.35]} />
          <shaderMaterial vertexShader={SHADOW_VERTEX} fragmentShader={WINDOW_GLOW_FRAGMENT}
            transparent depthWrite={false} blending={AdditiveBlending} />
        </mesh>
      ))}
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
      <mesh position={[0, 0.155, 0.272]}>
        <torusGeometry args={[0.029, 0.009, 8, 20]} />
        <meshStandardMaterial color="#315542" roughness={0.83} />
      </mesh>
      <mesh position={[0, 0.135, 0.281]}>
        <sphereGeometry args={[0.011, 10, 8]} />
        <meshStandardMaterial color="#a3343a" />
      </mesh>
      <mesh position={[0, 0.026, 0.279]}>
        <boxGeometry args={[0.16, 0.045, 0.095]} />
        <meshStandardMaterial color="#a29c88" />
      </mesh>
      {[-0.28, 0.28].map((x) => (
        <group key={x} position={[x, 0.265, -0.025]} rotation-y={Math.sign(x) * Math.PI / 2}>
          <mesh><boxGeometry args={[0.136, 0.141, 0.016]} /><meshStandardMaterial color="#472c24" /></mesh>
          <mesh position={[0, 0, 0.01]}><boxGeometry args={[0.094, 0.104, 0.008]} /><meshStandardMaterial color="#ffd58d" emissive="#e88525" emissiveIntensity={0.52} /></mesh>
          <mesh position={[0, 0, 0.018]}><boxGeometry args={[0.012, 0.112, 0.02]} /><meshStandardMaterial color="#b78153" /></mesh>
        </group>
      ))}
    </group>
  );
  switch (id) {
    case "reindeer": return <Reindeer />;
    case "snowman": return <Snowman />;
    case "heart": return <Heart />;
    case "boy": return <ChristmasDoll girl={false} />;
    case "girl": return <ChristmasDoll girl />;
    case "gnome": return <HolidayFigure santa={false} />;
    case "santa": return <HolidayFigure santa />;
    case "gingerbread": return <Gingerbread />;
  }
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

function GlobeCamera({ pitch, zoom }: { pitch: number; zoom: number }) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const angle = pitch * Math.PI / 180;
    camera.position.set(0, 4.45 * Math.sin(angle), 4.45 * Math.cos(angle));
    camera.lookAt(0, 0.02, 0);
    if (camera instanceof PerspectiveCamera) {
      camera.setFocalLength(camera.getFilmHeight() * zoom / (2 * Math.tan(35 * Math.PI / 360)));
    }
    invalidate();
  }, [camera, invalidate, pitch, zoom]);
  return null;
}

function EngravedPlate({ text }: { text: string }) {
  const texture = useRef<CanvasTexture>(null);
  const canvas = useMemo(() => {
    const element = document.createElement("canvas");
    element.width = 768;
    element.height = 156;
    return element;
  }, []);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    let active = true;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const draw = (engraving: string) => {
      if (!active) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const gold = ctx.createLinearGradient(0, 0, 0, 156);
      gold.addColorStop(0, "#fff0c4"); gold.addColorStop(.48, "#d5ae72"); gold.addColorStop(1, "#a77743");
      ctx.fillStyle = gold;
      ctx.beginPath(); ctx.roundRect(3, 3, 762, 150, 21); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#795235"; ctx.strokeRect(17, 17, 734, 122);
      for (const x of [35, 733]) {
        ctx.fillStyle = "#6d4a30"; ctx.beginPath(); ctx.arc(x, 78, 5, 0, Math.PI * 2); ctx.fill();
      }
      if (engraving) {
        ctx.fillStyle = "#3b271b";
        ctx.font = globeEngravingFont(52);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (ctx.measureText(engraving).width <= 656) ctx.fillText(engraving, 384, 82);
        else {
          const glyphs = Array.from(new Intl.Segmenter("th", { granularity: "grapheme" }).segment(engraving), item => item.segment);
          const middle = Math.ceil(glyphs.length / 2);
          ctx.font = globeEngravingFont(43);
          ctx.fillText(glyphs.slice(0, middle).join("").trim(), 384, 59, 656);
          ctx.fillText(glyphs.slice(middle).join("").trim(), 384, 104, 656);
        }
      }
      if (texture.current) texture.current.needsUpdate = true;
      invalidate();
    };
    draw("");
    void document.fonts.load(globeEngravingFont(52), text).then(() => draw(text)).catch(() => {});
    return () => { active = false; };
  }, [canvas, invalidate, text]);
  return <mesh position={[0, -.9, 0]}>
    <cylinderGeometry args={[.93, .965, .154, 24, 1, true, -.4, .8]} />
    <meshBasicMaterial transparent depthWrite={false} toneMapped={false}>
      <canvasTexture ref={texture} attach="map" args={[canvas]} colorSpace={SRGBColorSpace} />
    </meshBasicMaterial>
  </mesh>;
}

export default function SnowGlobeScene({ objects, base, angleRef, dragAngle, spinning, pitch, zoom, shake, reduced, snowColor, selectedKey, engraving, inView, quality }: {
  objects: GlobeObject[];
  base: keyof typeof BASE_COLORS;
  angleRef: RefObject<number>;
  dragAngle: number | null;
  spinning: boolean;
  pitch: number;
  zoom: number;
  shake: number;
  reduced: boolean;
  snowColor: string;
  selectedKey: string | null;
  engraving: string;
  inView: boolean;
  quality: GraphicsQuality;
}) {
  return (
    <ActivityCanvas
      className="pointer-events-none"
      style={{ position: "absolute", inset: 0 }}
      camera={{ position: [0, 0.48, 4.42], fov: 35 }}
      gl={{ alpha: true, antialias: true }}
      quality={quality}
      frameloop={!inView ? "never" : reduced && !spinning ? "demand" : "always"}
    >
      <GlobeCamera pitch={pitch} zoom={zoom} />
      <hemisphereLight args={["#cfe7ff", "#3c2829", 1.75]} />
      <directionalLight position={[-4, 4, 4]} color="#ffe0bc" intensity={3.0} />
      <directionalLight position={[3, 2, -4]} color="#9ecbff" intensity={2.8} />
      <mesh position={[0, -0.91, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.65, 1.12, 1]}>
        <circleGeometry args={[1, 48]} />
        <shaderMaterial transparent depthWrite={false} vertexShader={SHADOW_VERTEX} fragmentShader={SHADOW_FRAGMENT} />
      </mesh>
      <group position={[0, 0.19, 0]}>
        <GlobeTurntable angleRef={angleRef} dragAngle={dragAngle} spinning={spinning} reduced={reduced}>
          <mesh position={[0, -0.66, 0]} scale={[GLOBE_FLOOR_RADIUS, 0.092, GLOBE_FLOOR_RADIUS]}>
            <sphereGeometry args={[1, 48, 18]} />
            <meshStandardMaterial color="#edf1f3" roughness={0.87} />
          </mesh>
          {([-1, 1] as const).map(side => <mesh key={side} position={[side * .49, -.605, -.38]} scale={[.32, .078, .22]}>
            <sphereGeometry args={[1, 18, 10]} />
            <meshStandardMaterial color="#edf5fc" roughness={.86} />
          </mesh>)}
          {objects.map(({ id, key, x, z, yaw, scale }) => (
            <group key={key} position={[x, -0.622, z]}>
              {selectedKey === key && <mesh position={[0, .06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[.14 * scale, .15 * scale, 32]} />
                <meshBasicMaterial color="#c09251" transparent opacity={.62} depthWrite={false} />
              </mesh>}
              <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.24, 24]} />
                <shaderMaterial transparent depthWrite={false} vertexShader={SHADOW_VERTEX} fragmentShader={SHADOW_FRAGMENT} />
              </mesh>
              <group position={[0, FIGURINE_Y + .622, 0]} rotation-y={yaw * Math.PI / 180} scale={scale * FIGURINE_SCALE}>
                <Figurine id={id} />
              </group>
            </group>
          ))}
        </GlobeTurntable>
        <SnowParticles shake={shake} reduced={reduced} color={snowColor} angleRef={angleRef} pitch={pitch} />
        <mesh renderOrder={2}>
          <sphereGeometry args={[GLOBE_RADIUS, 48, 32]} />
          <shaderMaterial
            transparent depthWrite={false}
            uniforms={GLASS_UNIFORMS}
            vertexShader={GLASS_VERTEX}
            fragmentShader={GLASS_FRAGMENT}
          />
        </mesh>
        <group scale={[1, 0.82, 1]} position={[0, -0.128, 0]}>
        <mesh>
          <latheGeometry args={[BASE_PROFILE, 64]} />
          <meshStandardMaterial color={BASE_COLORS[base]} metalness={base === "gold" ? 0.62 : 0.12}
            roughness={base === "gold" ? 0.25 : 0.45} onBeforeCompile={base === "wood" ? applyWoodGrain : undefined} />
        </mesh>
        {([[-1.083, 0.989, 0.021], [-1.032, 0.946, 0.009], [-0.792, 0.874, 0.012], [-0.713, 0.87, 0.018]] as const).map(([y, radius, thickness]) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[radius, thickness, 8, 64]} />
            <meshStandardMaterial color="#dabe89" metalness={0.69} roughness={0.31} />
          </mesh>
        ))}
        {engraving && <EngravedPlate text={engraving} />}
        </group>
      </group>
    </ActivityCanvas>
  );
}
