export const FIREWORK_SHOW_AUDIO_CHANGE = "festival:firework-show-audio-change";

export const FIREWORK_DUCK = "festival:firework-duck";

const activeShows = new Set<symbol>();
let context: AudioContext | undefined;
let output: GainNode | undefined;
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

export function getFireworkAudioContext() {
  return context;
}

export function getFestivalEffectsOutput(audio: AudioContext) {
  if (output) return output;
  output = audio.createGain();
  output.gain.value = effectLevel;
  output.connect(getFestivalAudioOutput(audio));
  return output;
}

export function wakeFireworkAudio() {
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state !== "running") void context.resume().catch(() => {});
  return context;
}
