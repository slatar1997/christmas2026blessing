import {
  CanvasTexture, CatmullRomCurve3, CylinderGeometry, SRGBColorSpace, TubeGeometry, Vector3, type Texture,
} from "three";
import { useEffect, useMemo } from "react";

type Point = [number, number, number];
const IVORY = "#f3dfbc";
const HAIR = "#4b2a20";
const SKIN = "#ffd0ac";
const LEATHER = "#694336";

let fabrics: { red: Texture; cream: Texture; sweater: Texture } | undefined;

function knit(base: string, light: string, patterned = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 384, 240);
    const snow = [
      "00010001000", "00001010000", "10010101001", "01001010010", "00101110100",
      "11111111111", "00101110100", "01001010010", "10010101001", "00001010000", "00010001000",
    ];
    for (let y = 0; y < 30; y++) {
      for (let x = 0; x < 48; x++) {
        const motifX = (x + 1) % 16 - 2;
        const motifY = y - 9;
        const zigzag = (x + (y > 19 ? 3 : 0)) % 8;
        const isPattern = patterned && (y === 4 + Math.min(zigzag, 8 - zigzag) || y === 22 + Math.min(zigzag, 8 - zigzag) ||
          (motifX >= 0 && snow[motifY]?.[motifX] === "1"));
        const ox = x * 8;
        const oy = y * 8;
        ctx.strokeStyle = "rgba(26, 11, 11, .22)";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(ox + .5, oy + 1); ctx.quadraticCurveTo(ox + 3.8, oy + 2, ox + 4, oy + 8);
        ctx.moveTo(ox + 7.3, oy + 1); ctx.quadraticCurveTo(ox + 5.2, oy + 2.5, ox + 4.4, oy + 8);
        ctx.stroke();
        ctx.strokeStyle = isPattern ? "#efdcb1" : light;
        ctx.lineWidth = isPattern ? 3.4 : 1.9;
        ctx.beginPath();
        ctx.moveTo(ox + 1.5, oy + .5); ctx.quadraticCurveTo(ox + 4.5, oy + 2.4, ox + 4.5, oy + 7.8);
        ctx.moveTo(ox + 7.5, oy + .5); ctx.quadraticCurveTo(ox + 6, oy + 2.4, ox + 4.5, oy + 7.8);
        ctx.stroke();
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function useFabrics() {
  return useMemo(() => fabrics ??= {
    red: knit("#a52930", "#c94a49"),
    cream: knit("#dbc6a4", "#f3e2c2"),
    sweater: knit("#a82931", "#c04848", true),
  }, []);
}

function Form({ at, size, color = "#ffffff", knitMap, roll = 0, yaw = 0, rough = .68 }: {
  at: Point; size: Point; color?: string; knitMap?: Texture; roll?: number; yaw?: number; rough?: number;
}) {
  return <mesh position={at} scale={size} rotation={[0, yaw, roll]}>
    <sphereGeometry args={[1, 32, 22]} />
    <meshStandardMaterial color={color} roughness={rough} map={knitMap} />
  </mesh>;
}

function Trim({ at, radius, tube, depth = 1, map, color = "#ffffff" }: {
  at: Point; radius: number; tube: number; depth?: number; map?: Texture; color?: string;
}) {
  return <mesh position={at} rotation-x={Math.PI / 2} scale={[1, depth, 1]}>
    <torusGeometry args={[radius, tube, 10, 36]} />
    <meshStandardMaterial color={color} map={map} roughness={.86} />
  </mesh>;
}

function sculptedCurve(points: Point[], radii: number[], segments: number, sides: number) {
  const curve = new CatmullRomCurve3(points.map(point => new Vector3(...point)));
  const geometry = new TubeGeometry(curve, segments, 1, sides, false);
  const vertices = geometry.getAttribute("position");
  const vertex = new Vector3();
  for (let ring = 0; ring <= segments; ring++) {
    const u = ring / segments;
    const center = curve.getPointAt(u);
    const offset = u * (radii.length - 1);
    const index = Math.min(Math.floor(offset), radii.length - 2);
    const radius = radii[index] + (radii[index + 1] - radii[index]) * (offset - index);
    for (let side = 0; side <= sides; side++) {
      const i = ring * (sides + 1) + side;
      vertex.fromBufferAttribute(vertices, i).lerp(center, 1 - radius);
      vertices.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

function KnitHat({ red, cream }: { red: Texture; cream: Texture }) {
  const shape = useMemo(() => sculptedCurve(
    [[0,.023,0],[-.012,.104,-.006],[-.065,.148,-.004],[-.131,.114,-.004],[-.183,.046,.018]],
    [.145,.132,.088,.060,.012], 28, 24,
  ), []);
  useEffect(() => () => shape.dispose(), [shape]);
  return <group rotation-z={.045} position={[-.004, .667, -.016]}>
    <mesh geometry={shape} scale={[1,1,.88]}>
      <meshStandardMaterial map={red} roughness={.94} />
    </mesh>
    <Trim at={[0, .032, .008]} radius={.141} tube={.025} depth={.9} map={cream} />
    <Form at={[-.187, .024, .020]} size={[.048, .049, .046]} knitMap={cream} />
  </group>;
}

function HairLock({ points, thickness, color }: { points: Point[]; thickness: number; color: string }) {
  const geometry = useMemo(() => sculptedCurve(points, [thickness * .55, thickness, thickness * .82, .001], 16, 12), [points, thickness]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry}>
    <meshStandardMaterial color={color} roughness={.47} />
  </mesh>;
}

function Hair({ girl }: { girl: boolean }) {
  return <>
    <Form at={[0, .565, -.054]} size={[.156, .14, .106]} color={HAIR} />
    {[-1, 1].map(side => <group key={side}>
      {girl ? <>
        <Form at={[side * .11, .447, -.061]} size={[.066, .131, .072]} color={HAIR} roll={side * .27} />
        <HairLock points={[[side * .112,.583,.037],[side * .136,.512,.075],[side * .128,.455,.062],[side * .161,.389,.024],[side * .117,.349,.008]]}
          thickness={.019} color="#664236" />
        <HairLock points={[[side * .085,.567,-.096],[side * .127,.452,-.132],[side * .123,.404,-.102],[side * .145,.353,-.065]]}
          thickness={.019} color="#533125" />
      </> : <Form at={[side * .128, .548, -.019]} size={[.028, .066, .048]} color={HAIR} roll={side * -.31} />}
    </group>)}
    {[-2,-1,0,1,2].map(index => {
      const x = index * .040;
      return <HairLock key={index} points={[
        [x - .035,.678,.078],[x - .016,.649,.106],[x + .007,.613,.126 - Math.abs(index)*.006],
        [x + .028,.604 + Math.abs(index)*.007,.111 - Math.abs(index)*.004],
      ]} thickness={.025} color={index % 2 === 0 ? "#5b3729" : "#674134"} />;
    })}
  </>;
}

const faceAtlases: Partial<Record<"girl" | "boy", Texture>> = {};

function faceAtlas(girl: boolean) {
  const variant = girl ? "girl" : "boy";
  if (faceAtlases[variant]) return faceAtlases[variant];
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = SKIN;
    ctx.fillRect(0, 0, 1024, 512);
    ctx.translate(256, 256);
    function oval(x: number, y: number, rx: number, ry: number) {
      ctx?.beginPath();
      ctx?.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx?.fill();
    }
    for (const side of [-1,1]) {
      const cheek = ctx.createRadialGradient(side * 109, 28, 1, side * 109, 28, 34);
      cheek.addColorStop(0, "#ee967e");
      cheek.addColorStop(1, "#ee967e00");
      ctx.fillStyle = cheek;
      oval(side * 109, 28, 34, 25);
      const eyeX = side * 70;
      ctx.fillStyle = "#3e2621";
      oval(eyeX,-16,36,42);
      const iris = ctx.createLinearGradient(0,-47,0,21);
      iris.addColorStop(0,"#35211d"); iris.addColorStop(.65,"#654234"); iris.addColorStop(1,"#ad7760");
      ctx.fillStyle = iris;
      oval(eyeX,-13,31,37);
      ctx.fillStyle = "#3a2622";
      oval(eyeX,-17,21,28);
      ctx.fillStyle = "#fff5e4";
      oval(eyeX-10,-32,9,10);
      ctx.fillStyle = "#ecc2a0";
      oval(eyeX+10,-2,3,3);
      ctx.strokeStyle = "#604033";
      ctx.lineWidth = girl ? 5 : 6;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(eyeX-21,-60); ctx.quadraticCurveTo(eyeX,-72,eyeX+20,-61); ctx.stroke();
      if (girl) {
        ctx.beginPath(); ctx.moveTo(eyeX+side*24,-33); ctx.lineTo(eyeX+side*31,-39); ctx.stroke();
      }
    }
    const nose = ctx.createRadialGradient(0,11,0,1,13,15);
    nose.addColorStop(0,"#ef9f80"); nose.addColorStop(1,"#ef9f8000");
    ctx.fillStyle = nose;
    oval(0,13,15,13);
    ctx.fillStyle = "#873a33";
    ctx.beginPath();
    ctx.moveTo(-33,37); ctx.quadraticCurveTo(1,42,33,36);
    ctx.bezierCurveTo(28,79,-26,79,-33,37); ctx.fill();
    ctx.fillStyle = "#e99183";
    oval(1,62,18,7);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  faceAtlases[variant] = texture;
  return texture;
}

function Face({ girl }: { girl: boolean }) {
  const face = useMemo(() => faceAtlas(girl), [girl]);
  return <>
    <mesh position={[0,.547,.014]} scale={[.148,.134,.127]}>
      <sphereGeometry args={[1, 44, 32]} />
      <meshPhysicalMaterial map={face} roughness={.68} clearcoat={.22} clearcoatRoughness={.56} />
    </mesh>
    {[-1,1].map(side => <Form key={side} at={[side*.133,.531,.021]} size={[.022,.029,.029]} color={SKIN} />)}
    <Form at={[0,.534,.139]} size={[.012,.009,.008]} color="#ffc8a3" rough={.63} />
  </>;
}

function Boots({ girl, cream }: { girl: boolean; cream: Texture }) {
  return [-1,1].map(side => <group key={side} position={[side * .060, 0, 0]} rotation-y={side * .13}>
    <Form at={[0,.127,0]} size={[.046,.093,.045]} color={girl ? "#503733" : "#d3b893"} />
    <Form at={[0,.025,.037]} size={[.049,.023,.068]} color="#3b291e" />
    <Form at={[0,.046,.037]} size={[.047,.036,.067]} color={LEATHER} rough={.5} />
    <Form at={[0,.08,.004]} size={[.043,.055,.051]} color={LEATHER} rough={.55} />
    <Trim at={[0,.109,.005]} radius={.039} tube={.01} depth={1.07} map={cream} />
    {[.053,.069,.085].map((y,index) => <Form key={y} at={[0,y,.056]} size={[.024,.0027,.0035]} color={IVORY} roll={(index%2 ? 1 : -1)*.17} />)}
  </group>);
}

function PleatedSkirt() {
  const geometry = useMemo(() => {
    const skirt = new CylinderGeometry(.091, .127, .085, 60, 2);
    const position = skirt.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const flare = (.043 - position.getY(i)) / .085;
      const pleat = 1 + Math.cos(Math.atan2(z, x) * 12) * .10 * flare;
      position.setXYZ(i, x * pleat, position.getY(i), z * pleat);
    }
    skirt.computeVertexNormals();
    return skirt;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh position={[0,.200,0]} scale={[1,1,.81]} geometry={geometry}>
    <meshStandardMaterial color={IVORY} roughness={.88} />
  </mesh>;
}

export function ChristmasDoll({ girl }: { girl: boolean }) {
  const { red, cream, sweater } = useFabrics();
  return <group rotation-y={girl ? .12 : -.12} scale={.96} name={girl ? "christmas-doll-girl" : "christmas-doll-boy"}>
    <Boots girl={girl} cream={cream} />
    {girl && <PleatedSkirt />}
    <Form at={[0,.282,0]} size={[.115,.112,.087]} knitMap={sweater} />
    <Trim at={[0,.225,0]} radius={.087} tube={.012} depth={.76} map={cream} />
    <group position={[-.101,.322,.002]} rotation-z={-.29}>
      <Form at={[0,-.041,0]} size={[.039,.077,.038]} knitMap={red} />
      <Trim at={[0,-.098,.001]} radius={.024} tube={.008} map={cream} />
      <Form at={[0,-.124,.008]} size={[.029,.036,.025]} knitMap={cream} />
    </group>
    <group position={[.096,.335,.019]} rotation-z={2.37} rotation-x={-.14}>
      <Form at={[0,-.051,0]} size={[.040,.077,.038]} knitMap={red} />
      <Trim at={[0,-.105,.003]} radius={.026} tube={.009} map={cream} />
      <Form at={[.004,-.147,.007]} size={[.033,.043,.026]} knitMap={cream} />
      <Form at={[-.019,-.133,.016]} size={[.012,.022,.016]} knitMap={cream} roll={-.45} />
    </group>
    <Hair girl={girl} />
    <Face girl={girl} />
    <KnitHat red={red} cream={cream} />
    <Trim at={[0,.406,.012]} radius={.092} tube={.025} depth={.88} map={cream} />
    <Trim at={[0,.423,.018]} radius={.089} tube={.015} depth={.87} map={cream} />
    <Form at={[.058,.337,.087]} size={[.024,.077,.016]} roll={.26} knitMap={cream} />
    {[-1,0,1].map(i => <Form key={i} at={[.073+i*.013,.273,.085]} size={[.0034,.018,.004]} roll={.26} knitMap={cream} />)}
  </group>;
}
