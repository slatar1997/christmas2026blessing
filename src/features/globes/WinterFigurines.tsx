import { Quaternion, Shape, Vector3 } from "three";

type Vec3 = [number, number, number];

function Taper({ from, to, start, end, color }: {
  from: Vec3;
  to: Vec3;
  start: number;
  end: number;
  color: string;
}) {
  const axis = new Vector3(...to).sub(new Vector3(...from));
  const orientation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.clone().normalize());
  return (
    <mesh quaternion={orientation} position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]}>
      <cylinderGeometry args={[end, start, axis.length(), 10]} />
      <meshStandardMaterial color={color} roughness={0.77} />
    </mesh>
  );
}

function Oval({ point, scale, color, tilt = 0 }: { point: Vec3; scale: Vec3; color: string; tilt?: number }) {
  return (
    <mesh position={point} scale={scale} rotation-z={tilt}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color={color} roughness={0.69} />
    </mesh>
  );
}

export function Reindeer() {
  return (
    <group rotation-y={-0.42} scale={0.86}>
      <Oval point={[-0.085, 0.4, 0]} scale={[0.284, 0.134, 0.12]} color="#ad704a" tilt={0.08} />
      <Oval point={[-0.085, 0.365, 0]} scale={[0.214, 0.08, 0.109]} color="#e0ab78" />
      <Oval point={[-0.34, 0.458, 0]} scale={[0.078, 0.034, 0.044]} color="#75432b" tilt={-0.38} />
      <Oval point={[0.105, 0.475, 0]} scale={[0.096, 0.171, 0.09]} color="#b67b53" tilt={-0.43} />
      <Oval point={[0.161, 0.46, 0]} scale={[0.058, 0.105, 0.075]} color="#eac49e" tilt={-0.48} />
      <Oval point={[0.217, 0.599, 0]} scale={[0.113, 0.081, 0.077]} color="#b67b53" tilt={-0.28} />
      <Oval point={[0.292, 0.563, 0]} scale={[0.079, 0.047, 0.057]} color="#e3b38b" tilt={-0.2} />
      <Oval point={[0.36, 0.562, 0]} scale={[0.033, 0.039, 0.042]} color="#a2252e" />
      {[-1, 1].map((side) => {
        const z = side * 0.065;
        const color = "#e6c49d";
        return (
          <group key={side}>
            <Oval point={[0.218, 0.612, z]} scale={[0.024, 0.024, 0.012]} color="#2c1716" />
            <Oval point={[0.225, 0.620, z + side * 0.01]} scale={[0.006, 0.006, 0.004]} color="#fff8dc" />
            <group position={[0.15, 0.643, side * 0.068]} rotation-x={side * 0.88} rotation-z={0.45}>
              <Oval point={[0, 0, 0]} scale={[0.036, 0.079, 0.025]} color="#985d3c" />
              <Oval point={[0, 0.013, side * 0.015]} scale={[0.022, 0.049, 0.012]} color="#e0a48d" />
            </group>
            <Taper from={[0.16, 0.655, side * 0.044]} to={[0.092, 0.805, side * 0.112]} start={0.017} end={0.012} color={color} />
            <Taper from={[0.092, 0.805, side * 0.112]} to={[0.04, 0.921, side * 0.135]} start={0.012} end={0.004} color={color} />
            <Taper from={[0.119, 0.749, side * 0.087]} to={[0.184, 0.849, side * 0.136]} start={0.011} end={0.003} color={color} />
            <Taper from={[0.068, 0.854, side * 0.121]} to={[-0.023, 0.913, side * 0.155]} start={0.009} end={0.003} color={color} />
            {[-0.23, 0.076].map((x, index) => {
              const foot = x + side * 0.038 + (index ? 0.025 : -0.022);
              return (
                <group key={x}>
                  <Taper from={[x, 0.349, z]} to={[foot + 0.026, 0.163, z]} start={0.047} end={0.026} color="#a76a45" />
                  <Taper from={[foot + 0.026, 0.163, z]} to={[foot, 0.055, z]} start={0.025} end={0.016} color="#794633" />
                  <Oval point={[foot + 0.009, 0.028, z]} scale={[0.038, 0.031, 0.027]} color="#40302c" />
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}

export function Snowman() {
  const snow = "#eaf5fb";
  const coal = "#322a2c";
  return (
    <group rotation-y={0.23}>
      <Oval point={[0, 0.177, 0]} scale={[0.188, 0.177, 0.175]} color={snow} />
      <Oval point={[0.013, 0.399, 0]} scale={[0.144, 0.136, 0.133]} color={snow} />
      <Oval point={[-0.011, 0.578, 0]} scale={[0.108, 0.106, 0.105]} color={snow} />
      <Taper from={[-0.015, 0.572, 0.09]} to={[-0.011, 0.562, 0.186]} start={0.032} end={0.004} color="#e98b36" />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Oval point={[-0.01 + side * 0.038, 0.611, 0.09]} scale={[0.014, 0.014, 0.015]} color={coal} />
          <Taper from={[side * 0.09, 0.402, 0]} to={[side * 0.277, 0.511, -0.022]} start={0.015} end={0.008} color="#75503b" />
          <Taper from={[side * 0.223, 0.478, -0.015]} to={[side * 0.218, 0.562, -0.009]} start={0.009} end={0.004} color="#75503b" />
        </group>
      ))}
      {[0.545, 0.527].map((y, i) => (
        <Oval key={y} point={[-0.049 + i * 0.021, y, 0.09]} scale={[0.009, 0.009, 0.009]} color={coal} />
      ))}
      {[0.395, 0.341, 0.285].map((y) => (
        <Oval key={y} point={[0.008, y, y > 0.3 ? 0.13 : 0.149]} scale={[0.016, 0.016, 0.012]} color={coal} />
      ))}
      <group rotation-z={-0.14} position={[-0.016, 0.664, 0]}>
        <Taper from={[0, -0.009, 0]} to={[0, 0.014, 0]} start={0.134} end={0.134} color="#252735" />
        <Taper from={[0, 0.014, 0]} to={[0, 0.128, 0]} start={0.083} end={0.076} color="#252735" />
        <Taper from={[0, 0.021, 0]} to={[0, 0.046, 0]} start={0.085} end={0.083} color="#a82f3e" />
      </group>
      <mesh position={[0.002, 0.481, 0]} rotation={[Math.PI / 2, 0, 0.15]}>
        <torusGeometry args={[0.111, 0.023, 10, 40]} />
        <meshStandardMaterial color="#ac334c" roughness={0.9} />
      </mesh>
      <Oval point={[0.072, 0.404, 0.114]} scale={[0.028, 0.092, 0.016]} tilt={0.27} color="#ac334c" />
    </group>
  );
}

const heartShape = new Shape();
heartShape.moveTo(0, 0.1);
heartShape.bezierCurveTo(-0.04, 0.16, -0.22, 0.24, -0.22, 0.36);
heartShape.bezierCurveTo(-0.22, 0.49, -0.073, 0.52, 0, 0.414);
heartShape.bezierCurveTo(0.073, 0.52, 0.22, 0.49, 0.22, 0.36);
heartShape.bezierCurveTo(0.22, 0.24, 0.04, 0.16, 0, 0.1);

export function Heart() {
  return (
    <group rotation-y={0.16} scale={0.76}>
      <Oval point={[0, 0.036, 0]} scale={[0.117, 0.04, 0.082]} color="#b77b46" />
      <mesh position={[0, -0.014, -0.032]} rotation-z={-0.11}>
        <extrudeGeometry args={[heartShape, { depth: 0.063, bevelThickness: 0.017, bevelSize: 0.017, bevelSegments: 3, curveSegments: 16 }]} />
        <meshStandardMaterial color="#c2264d" metalness={0.27} roughness={0.24} />
      </mesh>
    </group>
  );
}

const SKIN = "#eeb98c";
const FUR = "#fff0e1";
const EYE = "#2b2125";

function Eyes({ height, depth, gap = 0.037 }: { height: number; depth: number; gap?: number }) {
  return ([-gap, gap].map((x) =>
    <Oval key={x} point={[x, height, depth]} scale={[0.009, 0.013, 0.01]} color={EYE} />
  ));
}

export function Doll({ girl }: { girl: boolean }) {
  const coat = girl ? "#a35479" : "#315b7a";
  const hair = girl ? "#653522" : "#483026";
  return (
    <group rotation-y={girl ? 0.24 : -0.16} scale={0.86}>
      {[-1, 1].map((side) => (
        <group key={side}>
          <Oval point={[side * 0.049, 0.041, 0.024]} scale={[0.043, 0.041, 0.067]} color="#3e2830" />
          <Oval point={[side * 0.049, 0.135, 0]} scale={[0.037, 0.096, 0.039]} color={girl ? "#76506f" : "#414862"} />
          <Taper from={[side * 0.085, 0.346, 0]} to={[side * 0.134, 0.23, 0.022]} start={0.037} end={0.026} color={coat} />
          <Oval point={[side * 0.134, 0.225, 0.023]} scale={[0.028, 0.028, 0.027]} color={SKIN} />
          {girl && <Oval point={[side * 0.084, 0.423, -0.019]} scale={[0.036, 0.094, 0.032]} color={hair} />}
        </group>
      ))}
      <Taper from={[0, 0.177, 0]} to={[0, 0.373, 0]} start={girl ? 0.128 : 0.087} end={0.068} color={coat} />
      <Oval point={[0, 0.457, 0]} scale={[0.102, 0.105, 0.091]} color={SKIN} />
      <Oval point={[girl ? -0.021 : 0.003, 0.518, -0.018]} scale={[0.104, 0.062, 0.091]} tilt={girl ? -0.27 : 0.19} color={hair} />
      <Eyes height={0.46} depth={0.086} />
      <Oval point={[0, 0.428, 0.084]} scale={[0.021, 0.006, 0.009]} color="#b15554" />
      <Oval point={[0, 0.371, 0.008]} scale={[0.078, 0.03, 0.073]} color={girl ? "#d3a66d" : "#b13b4d"} />
      {[0.285, 0.32].map((y) => <Oval key={y} point={[0, y, 0.079]} scale={[0.011, 0.011, 0.009]} color="#eacc91" />)}
    </group>
  );
}

export function HolidayFigure({ santa }: { santa: boolean }) {
  const coat = santa ? "#b82f36" : "#467666";
  const hat = santa ? coat : "#ae455d";
  return (
    <group rotation-y={santa ? -0.24 : 0.25} scale={0.9}>
      {[-1, 1].map((side) => (
        <group key={side}>
          <Oval point={[side * 0.068, 0.046, 0.026]} scale={[0.049, 0.046, 0.074]} color="#392832" />
          <Oval point={[side * 0.131, 0.221, 0.014]} scale={[0.05, 0.09, 0.046]} tilt={side * 0.45} color={coat} />
          <Oval point={[side * 0.16, 0.175, 0.026]} scale={[0.039, 0.037, 0.038]} color={santa ? FUR : SKIN} />
        </group>
      ))}
      <Oval point={[0, 0.209, 0]} scale={[0.142, 0.155, 0.119]} color={coat} />
      {santa && <>
        <Taper from={[0, 0.173, 0]} to={[0, 0.21, 0]} start={0.143} end={0.143} color="#382630" />
        <mesh position={[0, 0.192, 0.138]}><boxGeometry args={[0.059, 0.046, 0.014]} /><meshStandardMaterial color="#e5b866" metalness={0.42} /></mesh>
      </>}
      <Oval point={[0, 0.36, 0.006]} scale={[0.1, 0.105, 0.089]} color={SKIN} />
      <Oval point={[0, 0.298, 0.065]} scale={[0.095, santa ? 0.076 : 0.108, 0.059]} color="#f4eadb" />
      {santa && <Eyes height={0.391} depth={0.084} />}
      <Oval point={[0, 0.357, 0.1]} scale={[0.033, 0.027, 0.026]} color="#e5a17d" />
      <Taper from={[0, santa ? 0.424 : 0.392, 0]} to={[-0.082, santa ? 0.571 : 0.674, -0.014]} start={0.115} end={0.015} color={hat} />
      <Oval point={[0, santa ? 0.426 : 0.399, 0]} scale={[0.117, 0.024, 0.105]} color={santa ? FUR : "#92344a"} />
      <Oval point={[-0.085, santa ? 0.57 : 0.675, -0.014]} scale={[0.027, 0.028, 0.027]} color={santa ? FUR : "#db987c"} />
    </group>
  );
}

export function Gingerbread() {
  const cookie = "#ac6135";
  return (
    <group rotation-y={0.14} scale={0.86}>
      <Oval point={[0, 0.238, 0]} scale={[0.093, 0.134, 0.047]} color={cookie} />
      <Oval point={[0, 0.427, 0]} scale={[0.12, 0.116, 0.049]} color={cookie} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Oval point={[side * 0.056, 0.084, 0]} scale={[0.039, 0.087, 0.042]} tilt={side * 0.22} color={cookie} />
          <Oval point={[side * 0.107, 0.264, 0]} scale={[0.092, 0.038, 0.043]} tilt={side * 0.48} color={cookie} />
          <Oval point={[side * 0.059, 0.067, 0.035]} scale={[0.029, 0.01, 0.01]} color={FUR} />
          <Oval point={[side * 0.146, 0.283, 0.036]} scale={[0.016, 0.027, 0.01]} tilt={side * 0.44} color={FUR} />
          <Oval point={[side * 0.03, 0.346, 0.045]} scale={[0.028, 0.019, 0.013]} tilt={side * 0.3} color="#ae3241" />
        </group>
      ))}
      <Eyes height={0.445} depth={0.046} gap={0.041} />
      {[-1, 0, 1].map((index) =>
        <Oval key={index} point={[index * 0.019, 0.397 + Math.abs(index) * 0.008, 0.048]} scale={[0.011, 0.008, 0.008]} color={FUR} />
      )}
      {[0.193, 0.246].map((y) => <Oval key={y} point={[0, y, 0.047]} scale={[0.013, 0.013, 0.01]} color="#77aa6f" />)}
    </group>
  );
}
