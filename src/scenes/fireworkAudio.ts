export const FIREWORK_SHOW_AUDIO_CHANGE = "festival:firework-show-audio-change";

const activeShows = new Set<symbol>();
let context: AudioContext | undefined;
let output: GainNode | undefined;
let recordedBurst: AudioBuffer | undefined;
let generatedBurst: AudioBuffer | undefined;
let recording: Promise<void> | undefined;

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
    output.connect(context.destination);
    output.gain.value = 0.6;
  }
  if (context.state !== "running") void context.resume().catch(() => {});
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