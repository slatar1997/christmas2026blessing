const KEY = "festival.music.preferences.v1";

export const MUSIC_TRACKS = [
  { title: "Christmas Music", src: "/assets/music/christmas-music.mp3", category: "christmas", duration: 4358 },
  { title: "Jingle Bells", src: "/assets/music/jingle-bells.mp3", category: "christmas", duration: 152 },
  { title: "Upbeat", src: "/assets/music/upbeat.mp3", category: "new-year", duration: 75 },
  { title: "โจงกระเบน · Chong Kraben", src: "/assets/music/chong-kraben.mp3", category: "new-year", duration: 155 },
] as const;

export const MUSIC_CATEGORIES = {
  all: "ทุกเพลง · All tracks",
  christmas: "คริสต์มาส · Christmas",
  "new-year": "ปีใหม่ · New Year",
} as const;

export type MusicCategory = keyof typeof MUSIC_CATEGORIES;
export type RepeatMode = "off" | "all" | "one";

export const MUSIC_DEFAULTS = {
  track: 0, volume: 35, muted: false, shuffle: false,
  repeat: "all" as RepeatMode, category: "all" as MusicCategory, position: 0, effectsVolume: 60,
};

export type MusicPreferences = typeof MUSIC_DEFAULTS;

export function readMusicPreferences(): MusicPreferences {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    const track = Number.isInteger(saved?.track) && MUSIC_TRACKS[saved.track] ? Number(saved.track) : 0;
    return {
      track,
      volume: Number.isFinite(saved?.volume) ? Math.max(0, Math.min(100, saved.volume)) : MUSIC_DEFAULTS.volume,
      muted: saved?.muted === true,
      effectsVolume: Number.isFinite(saved?.effectsVolume) ? Math.max(0, Math.min(100, saved.effectsVolume)) : MUSIC_DEFAULTS.effectsVolume,
      shuffle: saved?.shuffle === true,
      repeat: saved?.repeat === "off" || saved?.repeat === "one" ? saved.repeat : "all",
      category: saved?.category === "christmas" || saved?.category === "new-year" ? saved.category : "all",
      position: Number.isFinite(saved?.position) ? Math.max(0, Math.min(MUSIC_TRACKS[track].duration, saved.position)) : 0,
    };
  } catch {
    return MUSIC_DEFAULTS;
  }
}

export function writeMusicPreferences(prefs: MusicPreferences) {
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); }
  catch { /* Playback does not require storage. */ }
}

export function musicQueue(category: MusicCategory, shuffle: boolean, current: number) {
  const tracks = MUSIC_TRACKS.flatMap((track, index) => category === "all" || track.category === category ? [index] : []);
  if (!shuffle) return tracks;
  for (let i = tracks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tracks[j], tracks[i]] = [tracks[i], tracks[j]];
  }
  const index = tracks.indexOf(current);
  return index <= 0 ? tracks : [...tracks.slice(index), ...tracks.slice(0, index)];
}

export function mediaTime(seconds: number) {
  const whole = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole % 3600 / 60);
  const rest = String(whole % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
