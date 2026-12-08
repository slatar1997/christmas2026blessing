"use client";

import { useMemo, useSyncExternalStore } from "react";

const key = "festival.new-year.audio.v1";
const change = "festival:firework-preferences";
let memory = "";
const defaults = { sound: true, volume: 75 };
const serverDefaults = { ...defaults, sound: false };

function subscribe(listener: () => void) {
  function storage(event: StorageEvent) {
    if (event.key === key || event.key === null) listener();
  }
  window.addEventListener(change, listener);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(change, listener);
    window.removeEventListener("storage", storage);
  };
}

function read() {
  try { return localStorage.getItem(key) ?? memory; }
  catch { return memory; }
}

export function useFireworkAudioPreferences() {
  const snapshot = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => {
    if (snapshot === null) return serverDefaults;
    try {
      const parsed = JSON.parse(snapshot);
      return {
        sound: typeof parsed.sound === "boolean" ? parsed.sound : defaults.sound,
        volume: Number.isFinite(parsed.volume) ? Math.max(0, Math.min(100, parsed.volume)) : defaults.volume,
      };
    } catch { return defaults; }
  }, [snapshot]);
}

export function saveFireworkAudioPreferences(prefs: typeof defaults) {
  memory = JSON.stringify(prefs);
  try { localStorage.setItem(key, memory); } catch { /* Playback also works without storage. */ }
  window.dispatchEvent(new Event(change));
}
