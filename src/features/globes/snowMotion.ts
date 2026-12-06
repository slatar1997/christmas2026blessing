const RADIUS = 1.045;
const FLOOR = -0.568;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const FALL_START = 4.75;
const SHAKE_DURATION = 10;

export const SNOW_COUNT = 840;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function ease(start: number, end: number, time: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function sample(index: number) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function createSnowMotion() {
  const positions = new Float32Array(SNOW_COUNT * 3);
  const origins = new Float32Array(positions.length);
  const peaks = new Float32Array(positions.length);
  const flakes = new Float32Array(positions.length);
  let age = Infinity;
  let elapsed = 0;
  let turnEnergy = 0;
  let turnPhase = 0;
  let turnSwirl = 0;

  for (let i = 0; i < SNOW_COUNT; i++) {
    const at = i * 3;
    const style = sample(i * 7 + 2);
    const y = i % 2 === 0 ? mix(FLOOR + 0.05, 0.98, sample(i * 7 + 3)) : FLOOR;
    const radius = Math.sqrt(RADIUS * RADIUS - y * y) * Math.sqrt(sample(i * 7 + 4)) * 0.96;
    const angle = i * GOLDEN_ANGLE;
    positions.set([Math.cos(angle) * radius, y, Math.sin(angle) * radius], at);
    flakes.set([2.75 + 4.9 * style ** 2.4, style, mix(0.65, 1, sample(i * 7 + 5))], at);
  }

  function shake(sequence: number) {
    age = 0;
    turnEnergy = 0;
    turnSwirl = 0;
    origins.set(positions);
    for (let i = 0; i < SNOW_COUNT; i++) {
      const at = i * 3;
      // Permute height bands so even the smaller mobile draw range fills the bowl and crown.
      const band = ((i * 271) % SNOW_COUNT + sample(i + sequence * 31)) / SNOW_COUNT;
      const y = mix(-0.46, 1.005, band);
      const radius = Math.sqrt(RADIUS * RADIUS - y * y) * Math.sqrt(sample(i * 11 + sequence)) * 0.96;
      const angle = i * GOLDEN_ANGLE + sequence * 1.62;
      peaks[at] = Math.cos(angle) * radius;
      peaks[at + 1] = y;
      peaks[at + 2] = Math.sin(angle) * radius;
    }
  }

  function stir(yaw: number, pitch: number) {
    if (age < SHAKE_DURATION) return;
    turnEnergy = Math.min(1, turnEnergy + Math.hypot(yaw, pitch * 1.25) * 0.075);
    turnSwirl = Math.max(-1, Math.min(1, turnSwirl - yaw * 0.1));
  }

  function advance(delta: number) {
    const step = Math.min(delta, 0.12);
    age += step;
    elapsed += step;
    const shaking = age < SHAKE_DURATION;
    const turnDecay = Math.exp(-step * 1.42);
    turnEnergy *= turnDecay;
    turnSwirl *= turnDecay;
    turnPhase += step * (0.9 * turnEnergy + 0.35 * turnSwirl);
    const circulating = ease(0.02, 0.72, turnEnergy);
    const settling = ease(FALL_START, FALL_START + 1.35, age);
    const swirl = shaking ? Math.exp(-Math.max(0, age - 3.2) * 0.72) : 0;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const at = i * 3;
      const style = flakes[at + 1];
      const phase = i * GOLDEN_ANGLE;
      const loftEnd = 0.95 + style * 0.62;
      const canRecycle = circulating < 0.16 && i % 2 === 0 && age >= SHAKE_DURATION + style * 1.4;
      let x = positions[at], y = positions[at + 1], z = positions[at + 2];
      if (age < loftEnd) {
        const lift = ease(0.035 + style * 0.2, loftEnd, age);
        const bend = Math.sin(lift * Math.PI) * (0.38 + style * 0.96);
        const bx = mix(origins[at], peaks[at], lift);
        const bz = mix(origins[at + 2], peaks[at + 2], lift);
        x = bx * Math.cos(bend) - bz * Math.sin(bend);
        z = bx * Math.sin(bend) + bz * Math.cos(bend);
        y = mix(origins[at + 1], peaks[at + 1], lift);
      } else if (y > FLOOR + 0.001 || canRecycle || circulating > 0) {
        const wind = step * (swirl * (0.4 + style * 0.65) + turnSwirl * (0.7 + style * 0.6));
        const nextX = x * Math.cos(wind) - z * Math.sin(wind);
        z = x * Math.sin(wind) + z * Math.cos(wind);
        x = nextX + Math.sin(elapsed + phase + y * 4) * step * 0.053;
        z += Math.cos(elapsed * 0.82 + phase - y * 3) * step * 0.049;
        const speed = shaking || i % 2 !== 0 ? 0.43 + style * 0.13 : 0.078 + style * 0.09;
        let vertical = -settling * speed;
        if (circulating > 0) {
          // Stagger the updraft and downdraft around the bowl so the snow cannot pool at the ceiling.
          const cycle = phase + turnPhase * (1 + style * 0.68);
          const targetY = 0.22 + 0.73 * Math.sin(cycle);
          vertical = mix(vertical, (targetY - y) * 2.8, circulating);
          const radius = Math.sqrt(Math.max(0, RADIUS * RADIUS - y * y)) * (0.26 + 0.68 * style);
          const azimuth = phase * 0.61 + turnPhase * 0.71 + y * 1.46;
          const pull = step * circulating * 1.55;
          x = mix(x, Math.cos(azimuth) * radius, pull);
          z = mix(z, Math.sin(azimuth) * radius, pull);
        }
        y += step * vertical;
        if (y < FLOOR + 0.001) {
          if (canRecycle) {
            y = mix(0.79, 1, style);
            const radius = Math.sqrt(RADIUS * RADIUS - y * y) * Math.sqrt(sample(i + Math.floor(elapsed)));
            x = Math.cos(phase + elapsed) * radius;
            z = Math.sin(phase + elapsed) * radius;
          } else y = FLOOR;
        }
      }
      const wall = Math.sqrt(Math.max(0, RADIUS * RADIUS - y * y));
      const distance = Math.hypot(x, z);
      const scale = distance > wall ? wall / distance : 1;
      positions[at] = x * scale;
      positions[at + 1] = y;
      positions[at + 2] = z * scale;
    }
  }

  return { positions, flakes, shake, stir, advance };
}
