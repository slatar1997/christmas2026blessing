const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"]);
const AUDIO_PATH = /\.(mp3|m4a|wav|ogg|opus|aac|flac)$/i;

export function readSongAttachment(value: unknown) {
  if (typeof value !== "string" || value.length > 2048) return null;
  const input = value.trim();
  if (VIDEO_ID.test(input)) return { type: "youtube" as const, value: input };

  try {
    const url = new URL(input);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const segments = url.pathname.split("/").filter(Boolean);
    let id: string | null | undefined;
    if (url.hostname === "youtu.be") {
      id = segments.length === 1 ? segments[0] : null;
    } else if (YOUTUBE_HOSTS.has(url.hostname)) {
      if (url.pathname === "/watch") id = url.searchParams.get("v");
      else if (segments.length === 2 && ["shorts", "embed", "live"].includes(segments[0])) id = segments[1];
    } else {
      return AUDIO_PATH.test(url.pathname) ? { type: "audio" as const, value: url.href } : null;
    }
    return id && VIDEO_ID.test(id) ? { type: "youtube" as const, value: id } : null;
  } catch {
    return null;
  }
}
