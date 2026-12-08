import {
  FIREWORK_DUCK, getFestivalAudioOutput, getFestivalEffectsOutput, getFireworkAudioContext, wakeFireworkAudio,
} from "./fireworkAudio";
import type { FireworkSample, SoundEvent } from "./fireworkSoundCues";

const samples: FireworkSample[] = ["launch", "whistle", "explosion", "deep-boom"];
const downloads = new Map<FireworkSample, Promise<ArrayBuffer>>();
const decoding = new Set<FireworkSample>();
const library = new Map<FireworkSample, AudioBuffer>();
const VOICE_LIMIT = 12;
const ACCENT_LIMIT = 4;
const LATE_MS = 50;
const LOOKAHEAD_MS = 95;

export function preloadFireworkSounds() {
  const context = getFireworkAudioContext();
  for (const sample of samples) {
    if (library.has(sample) || decoding.has(sample)) continue;
    let download = downloads.get(sample);
    if (!download) {
      download = fetch(`/assets/audio/firework-${sample}.mp3`).then(response => {
        if (!response.ok) throw new Error("Firework sound unavailable");
        return response.arrayBuffer();
      });
      downloads.set(sample, download);
      void download.catch(() => downloads.delete(sample));
    }
    if (context) {
      decoding.add(sample);
      void download.then(data => context.decodeAudioData(data))
        .then(buffer => { library.set(sample, buffer); })
        .catch(() => {})
        .finally(() => {
          decoding.delete(sample);
          downloads.delete(sample);
        });
    }
  }
}

type Voice = { owner: symbol; accent?: boolean; fade: () => void };

export function createFireworkMixer(context: BaseAudioContext, destination: AudioNode) {
  const volume = context.createGain();
  const bus = context.createGain();
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -15;
  compressor.knee.value = 12;
  compressor.ratio.value = 5;
  compressor.attack.value = .003;
  compressor.release.value = .18;
  bus.connect(compressor).connect(volume).connect(destination);

  // A few quiet reflections reuse the recordings and give the sound an outdoor tail.
  const room = context.createBiquadFilter();
  room.type = "lowpass";
  room.frequency.value = 2400;
  for (const [delayTime, position, level] of [[.083, -.58, .12], [.139, .68, .086], [.226, -.24, .04]]) {
    const delay = context.createDelay();
    delay.delayTime.value = delayTime;
    const pan = context.createStereoPanner();
    pan.pan.value = position;
    const gain = context.createGain();
    gain.gain.value = level;
    room.connect(delay).connect(pan).connect(gain).connect(bus);
  }
  const voices = new Set<Voice>();

  function play(event: SoundEvent, buffer: AudioBuffer, when: number, owner: symbol) {
    if (voices.size >= VOICE_LIMIT ||
        (event.accent && [...voices].filter(voice => voice.accent).length >= ACCENT_LIMIT)) return false;
    const sound = context.createBufferSource();
    sound.buffer = buffer;
    sound.playbackRate.value = event.rate;
    const length = Math.min(event.duration ?? Infinity, buffer.duration / event.rate);
    const end = when + length;
    const attackEnd = when + .004;
    const releaseStart = end - Math.min(.12, length * .34);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(event.gain, attackEnd);
    gain.gain.setValueAtTime(event.gain, releaseStart);
    gain.gain.linearRampToValueAtTime(0, end);
    const pan = context.createStereoPanner();
    pan.pan.value = event.pan;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = .55;
    filter.frequency.value = event.cutoff;
    sound.connect(filter).connect(gain).connect(pan);
    pan.connect(bus);
    pan.connect(room);

    let fading = false;
    const voice: Voice = {
      owner,
      accent: event.accent,
      fade() {
        if (fading) return;
        fading = true;
        const now = context.currentTime;
        if (now <= when || now >= end) {
          sound.stop(now);
          return;
        }
        const level = event.gain * Math.min(1, (now - when) / (attackEnd - when), (end - now) / (end - releaseStart));
        const fadeEnd = Math.min(end, now + .07);
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(level, now);
        gain.gain.linearRampToValueAtTime(0, fadeEnd);
        sound.stop(fadeEnd);
      },
    };
    voices.add(voice);
    sound.onended = () => {
      voices.delete(voice);
      sound.disconnect();
      filter.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
    sound.start(when);
    sound.stop(end);
    return true;
  }

  return {
    play,
    setVolume(level: number) {
      volume.gain.cancelScheduledValues(context.currentTime);
      volume.gain.setTargetAtTime(level, context.currentTime, .025);
    },
    silence(owner: symbol) {
      for (const voice of voices) if (voice.owner === owner) voice.fade();
    },
  };
}

let countdownMixer: ReturnType<typeof createFireworkMixer> | undefined;
let giftMixer: ReturnType<typeof createFireworkMixer> | undefined;
let countdownLevel = 0;

export function enablePremiumAudio() {
  wakeFireworkAudio();
  preloadFireworkSounds();
}

export function setPremiumVolume(volume: number) {
  countdownLevel = volume;
  countdownMixer?.setVolume(volume);
}

export function schedulePremiumAudio(events: readonly SoundEvent[], elapsed: () => number, gift = false) {
  const owner = Symbol();
  const pending = new Set<SoundEvent>();
  let cursor = events.findIndex(event => event.time >= elapsed() - LATE_MS);
  if (cursor === -1) return;
  let mixer: ReturnType<typeof createFireworkMixer> | undefined;

  function step() {
    const context = getFireworkAudioContext();
    if (!context || document.hidden || context.state !== "running") return;
    const now = elapsed();
    while (cursor < events.length && events[cursor].time <= now + LOOKAHEAD_MS) pending.add(events[cursor++]);
    for (const event of pending) {
      if (event.time < now - LATE_MS) {
        pending.delete(event);
        continue;
      }
      const buffer = library.get(event.sample);
      if (!buffer) continue;
      pending.delete(event);
      if (!mixer) {
        if (gift) {
          giftMixer ??= createFireworkMixer(context, getFestivalEffectsOutput(context));
          mixer = giftMixer;
        } else {
          if (!countdownMixer) {
            countdownMixer = createFireworkMixer(context, getFestivalAudioOutput(context));
            countdownMixer.setVolume(countdownLevel);
          }
          mixer = countdownMixer;
        }
      }
      const when = context.currentTime + Math.max(0, event.time - now) / 1000;
      const played = mixer.play(event, buffer, when, owner);
      if (!gift && played && (event.sample === "deep-boom" || (event.sample === "explosion" && event.gain > .62))) {
        window.dispatchEvent(new CustomEvent(FIREWORK_DUCK, { detail: event.sample === "deep-boom" ? .34 : .58 }));
      }
    }
    if (cursor === events.length && !pending.size) window.clearInterval(timer);
  }

  const timer = window.setInterval(step, 25);
  const hide = () => { if (document.hidden) mixer?.silence(owner); };
  document.addEventListener("visibilitychange", hide);
  step();
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", hide);
    mixer?.silence(owner);
  };
}
