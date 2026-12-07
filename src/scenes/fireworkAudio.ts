export const FIREWORK_SHOW_AUDIO_CHANGE = "festival:firework-show-audio-change";

export const FIREWORK_DUCK = "festival:firework-duck";

const activeShows = new Set<symbol>();
let context: AudioContext | undefined;
let output: GainNode | undefined;
let recordedBurst: AudioBuffer | undefined;
let generatedBurst: AudioBuffer | undefined;
let recording: Promise<void> | undefined;
let effectLevel = .6;
const mainOutputs = new WeakMap<BaseAudioContext, WaveShaperNode>();

export function getFestivalAudioOutput(audio: BaseAudioContext) {
  const existing = mainOutputs.get(audio);
  if (existing) return existing;
  const limiter = audio.createWaveShaper();
  limiter.curve = Float32Array.from({ length: 2049 }, (_, index) => {
    const sample = index / 1024 - 1;
    const level = Math.abs(sample);
    return level <= .82 ? sample : Math.sign(sample) * (.82 + .16 * Math.tanh((level - .82) / .16));
  });
  limiter.connect(audio.destination);
  mainOutputs.set(audio, limiter);
  return limiter;
}

export function setFestivalEffectsLevel(level: number) {
  effectLevel = Math.max(0, Math.min(1, level));
  if (context && output) {
    output.gain.cancelScheduledValues(context.currentTime);
    output.gain.setTargetAtTime(effectLevel, context.currentTime, .04);
  }
}

export function isFireworkShowActive() {
  return activeShows.size > 0;
}

export function beginFireworkShow() {
  const id = Symbol();
  activeShows.add(id);
  window.dispatchEvent(new Event(FIREWORK_SHOW_AUDIO_CHANGE));

  return () => {
    activeShows.delete(id);
    queueMicrotask(() => {
      if (!isFireworkShowActive()) window.dispatchEvent(new Event(FIREWORK_SHOW_AUDIO_CHANGE));
    });
  };
}

export function wakeFireworkAudio() {
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  if (!output) {
    output = context.createGain();
    output.connect(getFestivalAudioOutput(context));
    output.gain.value = effectLevel;
  }
  if (context.state !== "running") void context.resume().catch(() => {});
  return context;
}

export function preloadFireworkBurst() {
  if (!context || recording) return;
  const decodingContext = context;
  recording = fetch("/assets/audio/firework-burst.mp3")
    .then((response) => {
      if (!response.ok) throw new Error("Firework sound unavailable");
      return response.arrayBuffer();
    })
    .then((data) => decodingContext.decodeAudioData(data))
    .then((buffer) => { recordedBurst = buffer; })
    .catch(() => {});
}

export function playFireworkBurst() {
  if (!context || !output || context.state !== "running" || document.hidden) return;

  if (!recordedBurst && !generatedBurst) {
    generatedBurst = context.createBuffer(1, Math.round(context.sampleRate * 0.27), context.sampleRate);
    const data = generatedBurst.getChannelData(0);
    let rumble = 0;
    for (let i = 0; i < data.length; i++) {
      const noise = Math.random() * 2 - 1;
      const time = i / data.length;
      rumble = rumble * 0.82 + noise * 0.18;
      data[i] = (rumble * 0.7 + noise * 0.2) * (1 - time) ** 3;
    }
  }

  const burst = context.createBufferSource();
  burst.buffer = recordedBurst ?? generatedBurst ?? null;
  burst.connect(output);
  burst.start();
  return burst;
}
