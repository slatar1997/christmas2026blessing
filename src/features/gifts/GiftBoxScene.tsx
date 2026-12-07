"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, MathUtils, Color, type Group, type MeshStandardMaterial } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { GraphicsQuality } from "@/features/graphics/GraphicsQuality";
import { ActivityCanvas } from "@/features/graphics/ActivityCanvas";
import { GIFT_OPEN_MS, PAPER_PALETTE, RIBBON_PALETTE, type GiftAppearance } from "./giftAppearance";

const paperFinish: MeshStandardMaterial["onBeforeCompile"] = (shader) => {
  shader.vertexShader = "varying vec3 paperPosition;\n" + shader.vertexShader.replace(
    "#include <begin_vertex>", "#include <begin_vertex>\npaperPosition = position;",
  );
  shader.fragmentShader = "varying vec3 paperPosition;\n" + shader.fragmentShader.replace(
    "#include <color_fragment>", `#include <color_fragment>
      vec3 p = paperPosition * 190.0;
      float grain = sin(p.x + p.z) * sin(p.y - p.z * 1.1);
      float threads = sin(p.y * 0.46 - p.x * 0.35 + p.z * 0.57);
      float diagonal = sin((paperPosition.y + paperPosition.x * .46 + paperPosition.z * .39) * 28.0);
      diffuseColor.rgb *= 0.97 + grain * 0.026 + threads * 0.019 + diagonal * 0.022;
    `,
  );
};

function PaperPiece({ size, position, color, bevel = 0.019 }: {
  size: [number, number, number];
  position: [number, number, number];
  color: string;
  bevel?: number;
}) {
  const [width, height, depth] = size;
  const geometry = useMemo(() => new RoundedBoxGeometry(width, height, depth, 2, bevel), [width, height, depth, bevel]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh position={position} geometry={geometry}>
      <meshStandardMaterial color={color} roughness={0.74} onBeforeCompile={paperFinish} />
    </mesh>
  );
}

function Satin({ size, position, color }: {
  size: [number, number, number];
  position: [number, number, number];
  color: string;
}) {
  return <mesh position={position}>
    <boxGeometry args={size} />
    <meshPhysicalMaterial color={color} metalness={0.19} roughness={0.29} clearcoat={0.32} sheen={0.86} anisotropy={0.58} />
  </mesh>;
}

function BowWing({ side, color }: { side: number; color: string }) {
  const geometry = useMemo(() => {
    const coords: number[] = [];
    const faces: number[] = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const arch = Math.sin(Math.PI * t);
      const spread = 0.025 + 0.46 * arch;
      const height = 0.035 + arch * (0.235 + 0.15 * Math.sin(2 * Math.PI * t + 0.45));
      const depth = 0.16 * Math.sin(Math.PI * 2 * t) + 0.062 * arch;
      const halfWidth = 0.03 + 0.087 * arch;
      coords.push(side * spread, height - halfWidth * 0.46, depth - halfWidth,
        side * spread, height + halfWidth * 0.46, depth + halfWidth);
      if (i > 0) {
        const end = i * 2;
        faces.push(end - 2, end - 1, end, end - 1, end + 1, end);
      }
    }
    const mesh = new BufferGeometry();
    mesh.setAttribute("position", new Float32BufferAttribute(coords, 3));
    mesh.setIndex(faces);
    mesh.computeVertexNormals();
    return mesh;
  }, [side]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry}>
    <meshPhysicalMaterial side={DoubleSide} color={color} roughness={0.31} metalness={0.35} sheen={0.75} />
  </mesh>;
}

function RibbonTail({ side, color }: { side: number; color: string }) {
  const geometry = useMemo(() => {
    const vertices: number[] = [], faces: number[] = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const x = side * (.045 + t * .40);
      const y = .035 + Math.sin(t * Math.PI) * .15 - t * .10;
      const z = .045 + t * .56;
      for (let column = 0; column < 3; column++) {
        const edge = column - 1;
        const width = .055 + t * .065;
        const notch = column === 1 ? .071 * Math.pow(t,10) : 0;
        vertices.push(x + edge * width,y + edge*Math.sin(t*4+.3)*.056 - (column === 1 ? .012 : 0),z - edge*width*.54 - notch);
      }
      if (i) for (let edge = 0; edge < 2; edge++) {
        const j = i*3+edge;
        faces.push(j-3,j,j-2,j-2,j,j+1);
      }
    }
    const mesh = new BufferGeometry();
    mesh.setAttribute("position",new Float32BufferAttribute(vertices,3));
    mesh.setIndex(faces);
    mesh.computeVertexNormals();
    return mesh;
  },[side]);
  useEffect(() => () => geometry.dispose(),[geometry]);
  return <mesh geometry={geometry}>
    <meshPhysicalMaterial color={color} side={DoubleSide} roughness={.28} sheen={.86} anisotropy={.62} metalness={.18} />
  </mesh>;
}

function Fold({ width, height, color, side }: { width: number; height: number; color: string; side: number }) {
  const geometry = useMemo(() => {
    const vertices: number[] = [], faces: number[] = [];
    for (let row = 0; row <= 10; row++) {
      const y = row / 10;
      for (let col = 0; col <= 16; col++) {
        const x = col / 16;
        const crease = Math.max(0, 1 - Math.abs(x - (y*.25+.09))*16);
        const rolled = Math.pow(y, 5)*Math.sin(x*5 + side)*.007;
        vertices.push((x-.5)*width,y*height,rolled + crease*.005);
        if (row && col) {
          const i=row*17+col;
          faces.push(i-18,i-1,i-17,i-17,i-1,i);
        }
      }
    }
    const mesh = new BufferGeometry();
    mesh.setAttribute("position",new Float32BufferAttribute(vertices,3));
    mesh.setIndex(faces);
    mesh.computeVertexNormals();
    return mesh;
  },[width,height,side]);
  useEffect(() => () => geometry.dispose(),[geometry]);
  return <mesh geometry={geometry}>
    <meshStandardMaterial side={DoubleSide} color={color} roughness={.73} onBeforeCompile={paperFinish} />
  </mesh>;
}

const ease = (from: number, to: number, progress: number) => MathUtils.smoothstep(progress, from, to);

type SceneProps = GiftAppearance & {
  angle: number;
  openedAt: number | null;
  reduced: boolean;
  animating: boolean;
  quality: GraphicsQuality;
};

function GiftModel({ shape, paper, ribbon, angle, openedAt, reduced, animating }: SceneProps) {
  const lid = useRef<Group>(null);
  const lidStraps = useRef<Group>(null);
  const bow = useRef<Group>(null);
  const straps = useRef<Group>(null);
  const folds = useRef<Group>(null);
  const width = shape === "wide" ? 2.14 : 1.69;
  const depth = 1.49;
  const height = shape === "wide" ? 0.9 : 1.18;
  const cap = 0.15;
  const wall = 0.08;
  const paperColor = PAPER_PALETTE[paper].dot;
  const boxColor = useMemo(() => new Color(paperColor).multiplyScalar(.67).getStyle(), [paperColor]);
  const ribbonColor = RIBBON_PALETTE[ribbon].dot;
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => { invalidate(); }, [openedAt, reduced, animating, invalidate]);

  useFrame(() => {
    const progress = openedAt === null ? 0 : reduced ? 1 : Math.min((Date.now() - openedAt) / GIFT_OPEN_MS, 1);
    const untie = ease(0, .24, progress);
    const loosen = ease(.16, .41, progress);
    const unwrap = ease(.36, .71, progress);
    const lift = ease(.64, .85, progress);
    const swing = ease(.75, 1, progress);
    if (bow.current) {
      bow.current.position.y = height + cap + untie * .19;
      bow.current.rotation.y = untie * 1.23;
      bow.current.position.z = untie * .33;
      bow.current.scale.setScalar(Math.max(0.001, 1 - untie));
    }
    if (straps.current) {
      straps.current.position.y = height / 2 - 0.49 * loosen;
      straps.current.scale.set(1 + 0.21 * loosen, Math.max(0.001, 1 - loosen), 1 + 0.24 * loosen);
      straps.current.visible = loosen < 0.995;
    }
    if (folds.current) {
      folds.current.children.forEach(panel => {
        const paper = panel.children[0];
        paper.rotation.x = unwrap * 1.52;
        paper.scale.y = 1 - unwrap * .38;
      });
    }
    if (lidStraps.current) lidStraps.current.visible = loosen < 0.995;
    if (lid.current) {
      const elevated = height + cap * 0.5 + 0.76 * lift;
      lid.current.position.set(-swing * 1.07, MathUtils.lerp(elevated, 0.58, swing), -swing * 1.16);
      lid.current.rotation.set(-0.48 * swing, -0.38 * swing, 0.17 * swing);
    }
  });

  return (
    <group position={[0, -0.75, 0]} rotation-y={angle}>
      <PaperPiece size={[width, wall, depth]} position={[0, wall / 2, 0]} color={boxColor} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <PaperPiece size={[width, height, wall]} position={[0, height / 2, side * (depth - wall) * 0.5]} color={boxColor} />
          <PaperPiece size={[wall, height, depth - 2 * wall]} position={[side * (width - wall) * 0.5, height / 2, 0]} color={boxColor} />
        </group>
      ))}
      <group ref={folds}>
        {[0,1,2,3].map(side => {
          const narrow = side % 2 === 1;
          const angle = side * Math.PI / 2;
          const offset = (narrow ? width : depth) / 2 + .009;
          return <group key={side} rotation-y={angle} position={[Math.sin(angle)*offset,.018,Math.cos(angle)*offset]}>
            <group><Fold width={(narrow ? depth : width)-.019} height={height-.023} color={paperColor} side={side} /></group>
          </group>;
        })}
      </group>
      <group ref={straps} position={[0, height / 2, 0]}>
        {[-1, 1].map((side) => (
          <group key={side}>
            <Satin size={[0.22, height, 0.022]} position={[0, 0, side * (depth / 2 + 0.015)]} color={ribbonColor} />
            <Satin size={[0.022, height, 0.22]} position={[side * (width / 2 + 0.015), 0, 0]} color={ribbonColor} />
          </group>
        ))}
      </group>
      <group ref={lid} position={[0, height + cap / 2, 0]}>
        <PaperPiece size={[width + 0.09, cap, depth + 0.09]} position={[0, 0, 0]} color={paperColor} bevel={0.029} />
        <group ref={lidStraps}>
        <Satin size={[0.227, 0.018, depth + 0.087]} position={[0, cap / 2 + 0.006, 0]} color={ribbonColor} />
        <Satin size={[width + 0.087, 0.017, 0.226]} position={[0, cap / 2 + 0.009, 0]} color={ribbonColor} />
        {[-1, 1].map((side) => (
          <group key={side}>
            <Satin size={[0.227, cap, 0.012]} position={[0, 0, side * (depth + 0.09) / 2]} color={ribbonColor} />
            <Satin size={[0.012, cap, 0.227]} position={[side * (width + 0.09) / 2, 0, 0]} color={ribbonColor} />
          </group>
        ))}
        </group>
      </group>
      <group ref={bow} position={[0, height + cap, 0]}>
        <BowWing side={-1} color={ribbonColor} />
        <BowWing side={1} color={ribbonColor} />
        <RibbonTail side={-1} color={ribbonColor} />
        <RibbonTail side={1} color={ribbonColor} />
        <mesh position={[0, 0.073, 0.018]} scale={[0.105, 0.071, 0.117]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshPhysicalMaterial color={ribbonColor} metalness={0.39} roughness={0.32} />
        </mesh>
      </group>
    </group>
  );
}

export default function GiftBoxScene(props: SceneProps) {
  return (
    <ActivityCanvas quality={props.quality} className="pointer-events-none" style={{ position: "absolute", inset: 0 }}
      frameloop={props.animating && !props.reduced ? "always" : "demand"}
      gl={{ antialias: true, alpha: true }} camera={{ position: [0, 2.45, 5.1], fov: 36 }}>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#f0eafb", "#64413d", 1.05]} />
      <directionalLight position={[-3.6, 5, 4]} color="#ffe8cb" intensity={2.55} />
      <directionalLight position={[2.1, 3, -3]} color="#b1d2ff" intensity={1.65} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.775, 0.05]} scale={[2.13, 1.51, 1]}>
        <circleGeometry args={[1, 48]} />
        <shaderMaterial transparent depthWrite={false}
          vertexShader="varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}"
          fragmentShader="varying vec2 v; void main(){float a=1.0-smoothstep(0.08,0.5,length(v-.5)); gl_FragColor=vec4(.012,.019,.017,a*.69);}" />
      </mesh>
      <GiftModel {...props} />
    </ActivityCanvas>
  );
}
