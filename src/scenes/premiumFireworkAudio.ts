import { fireworkRandom, type NewYearCue } from "./newYearCues";
import { FIREWORK_DUCK, getFestivalAudioOutput, wakeFireworkAudio } from "./fireworkAudio";

const RATE = 24_000;
const VOICE_LIMIT = 14;
type SoundKind = "rocket" | "explosion" | "heavy" | "crackle" | "whistle";
const VARIANTS = { rocket: 3, explosion: 5, heavy: 3, crackle: 3, whistle: 1 } as const;
const DURATION = { rocket: 1.15, explosion: 1.1, heavy: 1.7, crackle: 1.12, whistle: 1.16 };
type SoundEvent = { time: number; cue: NewYearCue; kind: SoundKind; variant: number; gain: number; toward: number };

export function createSoundEvents(cues: readonly NewYearCue[], seed: number) {
  const events: SoundEvent[] = [];
  for (const cue of cues) {
    const distance = .12 + fireworkRandom(seed + cue.id * 43) * .56;
    const near = 1 - distance * .43;
    const delay = distance * 370;
    const add = (kind: SoundKind, time: number, gain: number) => events.push({
      time: time + delay, cue, kind, gain: gain * near,
      variant: (cue.id + seed) % VARIANTS[kind], toward: distance,
    });
    const heavy = cue.finale || cue.kind === "waterfall";
    add(cue.kind === "palm" || cue.kind === "ring" ? "whistle" : "rocket", cue.launch, .27);
    add(heavy ? "heavy" : "explosion", cue.burst, (heavy ? .94 : .85) * cue.size);
    if (cue.kind === "crackling" || cue.kind === "strobe" || cue.kind === "waterfall") add("crackle", cue.burst + 630, .47);
    if (cue.kind === "multi-stage") add("explosion", cue.burst + 410, .59);
  }
  return events.sort((a, b) => a.time - b.time);
}

function generator(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296 * 2 - 1;
  };
}

// Each buffer is an isolated single launch, shell report, crackle, or whistle.
export function makeFireworkBuffer(context: BaseAudioContext, kind: SoundKind, variant: number) {
  const length = Math.round(DURATION[kind] * RATE);
  const buffer = context.createBuffer(1, length, RATE);
  const data = buffer.getChannelData(0);
  const rand = generator(5719 + variant * 701 + kind.length * 527);
  const big = kind === "heavy";
  const launch = kind === "rocket" || kind === "whistle";
  let low = 0, mid = 0, bodyPhase = 0, pitchPhase = 0;
  let tick = 0, tickDecay = 0, peak = 0;
  for (let i = 0; i < length; i++) {
    const t = i / RATE;
    const noise = rand();
    low += (noise - low) * .025;
    mid += (noise - mid) * .19;
    const high = noise - mid;
    let value: number;
    if (launch) {
      pitchPhase += Math.PI * 2 * (380 + variant * 125 + 1500 * t ** 1.3) / RATE;
      const taper = Math.sin(Math.PI * Math.min(1, t / DURATION[kind])) ** .8;
      value = (kind === "whistle" ? .44 : .12) * Math.sin(pitchPhase) * taper +
        (mid * .43 + high * .21) * taper * (.44 + .56 * Math.exp(-t * 2.7));
    } else if (kind === "crackle") {
      if (noise > .996 - variant * .0005) {
        tick = .23 + Math.abs(low) * 2.5;
        tickDecay = .961 + Math.abs(mid) * .024;
      }
      tick *= tickDecay;
      value = (high * .72 + mid * .34) * tick * Math.exp(-t * 1.9);
    } else {
      bodyPhase += Math.PI * 2 * (34 + variant * 11 + (big ? 76 : 112) * Math.exp(-t * 20)) / RATE;
      const impact = Math.sin(bodyPhase) * Math.exp(-t * (big ? 8.2 : 13)) * (big ? .64 : .35);
      const audible = Math.sin(bodyPhase * (2.39 + variant * .12)) * Math.exp(-t * 27) * .24;
      value = impact + audible + high * Math.exp(-t * (82 + variant * 10)) * .89 +
        mid * Math.exp(-t * 33) * .47 + low * Math.exp(-t * (big ? 3.5 : 5.5)) * 1.07;
    }
    // Tiny edge ramps prevent clicks without dulling the initial report.
    data[i] = value * Math.min(1, i / 11, (length - i - 1) / 900);
    peak = Math.max(peak, Math.abs(data[i]));
  }
  const gain = (launch ? .78 : .93) / Math.max(peak, .01);
  for (let i = 0; i < length; i++) data[i] *= gain;
  return buffer;
}

export function createFireworkMixer(context: BaseAudioContext, destination: AudioNode) {
  const volume = context.createGain();
  const bus = context.createGain();
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 12;
  compressor.ratio.value = 5;
  compressor.attack.value = .002;
  compressor.release.value = .22;
  const limiter = context.createWaveShaper();
  limiter.curve = Float32Array.from({ length: 2049 }, (_, i) => .85 * Math.tanh((i / 1024 - 1) * 1.35));
  const reverb = context.createConvolver();
  const impulseRate = context.sampleRate;
  const impulse = context.createBuffer(2, impulseRate, impulseRate);
  const rand = generator(9591);
  for (let channel = 0; channel < 2; channel++) {
    const signal = impulse.getChannelData(channel);
    let filtered = 0;
    for (let i = Math.round(impulseRate * (.0375 + channel * .0117)); i < impulseRate; i++) {
      filtered += (rand() - filtered) * .17;
      signal[i] = filtered * Math.exp(-i / (impulseRate * .19));
    }
  }
  reverb.buffer = impulse;
  const roomLevel = context.createGain();
  roomLevel.gain.value = .28;
  reverb.connect(roomLevel).connect(bus);
  bus.connect(compressor).connect(limiter).connect(volume).connect(destination);
  const library = Object.fromEntries(Object.entries(VARIANTS).map(([kind, count]) =>
    [kind, Array.from({ length: count }, (_, variant) => makeFireworkBuffer(context, kind as SoundKind, variant))],
  )) as Record<SoundKind, AudioBuffer[]>;
  const voices = new Set<AudioBufferSourceNode>();

  function play(event: SoundEvent, when: number) {
    if (voices.size >= VOICE_LIMIT) return false;
    const sound = context.createBufferSource();
    sound.buffer = library[event.kind][event.variant];
    sound.playbackRate.value = .92 + fireworkRandom(event.cue.id * 37 + event.variant) * .19;
    const gain = context.createGain();
    gain.gain.value = event.gain;
    const pan = context.createStereoPanner();
    pan.pan.value = (event.cue.x - .5) * 1.62;
    const distance = context.createBiquadFilter();
    distance.type = "lowpass";
    distance.frequency.value = 5200 - event.toward * 2750;
    const echo = context.createDelay(.31);
    echo.delayTime.value = .14 + event.toward * .2;
    const echoGain = context.createGain();
    echoGain.gain.value = .24 + event.toward * .11;
    sound.connect(gain).connect(distance).connect(pan);
    pan.connect(bus);
    pan.connect(echo).connect(echoGain).connect(reverb);
    voices.add(sound);
    sound.onended = () => {
      voices.delete(sound);
      // Keep the short early reflection after the source itself has ended.
      const release = () => { sound.disconnect(); gain.disconnect(); distance.disconnect(); pan.disconnect(); echo.disconnect(); echoGain.disconnect(); };
      if (typeof window === "undefined") release();
      else window.setTimeout(release, 340);
    };
    sound.start(when);
    return true;
  }

  return {
    play,
    setVolume(level: number) { volume.gain.setTargetAtTime(level, context.currentTime, .025); },
    silence() {
      for (const voice of voices) voice.stop();
    },
  };
}

let context: AudioContext | undefined;
let mixer: ReturnType<typeof createFireworkMixer> | undefined;

export function enablePremiumAudio(volume: number) {
  context = wakeFireworkAudio();
  if (!context) return;
  mixer ??= createFireworkMixer(context, getFestivalAudioOutput(context));
  mixer.setVolume(volume);
}

export function setPremiumVolume(volume: number) {
  mixer?.setVolume(volume);
}

export function schedulePremiumAudio(events: readonly SoundEvent[], elapsed: () => number) {
  let cursor = events.findIndex(event => event.time >= elapsed());
  if (cursor === -1) return;
  function step() {
    if (document.hidden || context?.state !== "running" || !mixer || !context) return;
    const now = elapsed();
    while (cursor < events.length && events[cursor].time <= now + 56) {
      const event = events[cursor++];
      if (event.time < now - 55) continue;
      const wait = Math.max(0, event.time - now);
      const played = mixer.play(event, context.currentTime + wait / 1000);
      if (played && (event.kind === "heavy" || (event.kind === "explosion" && event.gain > .62))) {
        window.dispatchEvent(new CustomEvent(FIREWORK_DUCK, { detail: event.kind === "heavy" ? .34 : .58 }));
      }
    }
  }
  const timer = window.setInterval(step, 32);
  const hide = () => { if (document.hidden) mixer?.silence(); };
  document.addEventListener("visibilitychange", hide);
  step();
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", hide);
    mixer?.silence();
  };
}
