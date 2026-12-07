"use client";

import { AttachedYouTubePlayer } from "./AttachedYouTubePlayer";
import { setAttachmentPlayback } from "@/lib/client/attachmentPlayback";
import { mediaTime } from "@/lib/client/musicPreferences";
import { readSongAttachment } from "@/lib/songAttachment";
import { useCallback, useId, useRef, useState } from "react";
import { Music2, Pause, Play, Volume2, VolumeX, X } from "lucide-react";

export function SongAttachment({ source, className = "" }: { source?: string | null; className?: string }) {
  const playerId = useId();
  const [visibleVideo, setVisibleVideo] = useState<string | null>(null);
  const song = readSongAttachment(source);
  if (!song) return null;

  const panelClass = "min-w-0 space-y-2 rounded-xl border border-current/20 p-3 " + className;
  if (song.type === "audio") return <DirectAttachment key={song.value} source={song.value} className={panelClass} />;

  const expanded = visibleVideo === song.value;
  return <div className={panelClass}>
    <button type="button" aria-expanded={expanded} aria-controls={expanded ? playerId : undefined}
      onClick={() => setVisibleVideo(expanded ? null : song.value)}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-current/20 px-4 text-sm font-bold">
      {expanded ? <X className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
      {expanded ? "ปิดตัวเล่น YouTube · Close player" : "เปิดตัวเล่น YouTube · Open player"}
    </button>
    {expanded && <div id={playerId} className="space-y-2">
      <AttachedYouTubePlayer key={song.value} videoId={song.value} />
      <a href={"https://www.youtube.com/watch?v=" + song.value} target="_blank" rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center text-sm font-semibold underline">เปิดใน YouTube · Watch on YouTube</a>
    </div>}
  </div>;
}

function DirectAttachment({ source, className }: { source: string; className: string }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failure, setFailure] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const connect = useCallback((player: HTMLAudioElement | null) => {
    if (audio.current) {
      setAttachmentPlayback(audio.current);
      audio.current.pause();
    }
    audio.current = player;
  }, []);

  async function toggle() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) { player.pause(); return; }
    if (player.error) player.load();
    setFailure(false);
    try { await player.play(); }
    catch { if (audio.current === player && player.paused) setFailure(true); }
  }

  return <div className={className}>
    <p className="flex items-center gap-2 text-sm font-bold">
      <Music2 className="size-4" aria-hidden="true" /> เพลงที่แนบมา · Attached audio
    </p>
    <audio ref={connect} preload="none" src={source} muted={muted}
      onPlay={({ currentTarget }) => {
        setPlaying(true);
        setFailure(false);
        setAttachmentPlayback(currentTarget, () => currentTarget.pause());
      }}
      onPause={({ currentTarget }) => { setPlaying(false); setAttachmentPlayback(currentTarget); }}
      onEnded={({ currentTarget }) => { setPlaying(false); setAttachmentPlayback(currentTarget); }}
      onError={({ currentTarget }) => { setFailure(true); setPlaying(false); setAttachmentPlayback(currentTarget); }}
      onDurationChange={({ currentTarget }) => setDuration(Number.isFinite(currentTarget.duration) ? currentTarget.duration : 0)}
      onTimeUpdate={({ currentTarget }) => setPosition(currentTarget.currentTime)} />
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => void toggle()} className="grid size-11 shrink-0 place-items-center rounded-lg bg-[var(--action)] text-[var(--action-ink)]"
        aria-label={playing ? "พักเพลงแนบ · Pause attachment" : failure ? "ลองเล่นเพลงใหม่ · Retry attachment" : "เล่นเพลงแนบ · Play attachment"}>
        {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
      </button>
      <label className="flex min-h-11 min-w-20 flex-1 items-center gap-2">
        <span className="sr-only">ตำแหน่งเพลงแนบ · Seek attachment</span>
        <input type="range" min={0} max={duration || 1} step={.1} value={Math.min(position, duration)}
          disabled={duration === 0} aria-valuetext={`${mediaTime(position)} / ${mediaTime(duration)}`}
          onChange={event => {
            if (audio.current) audio.current.currentTime = event.currentTarget.valueAsNumber;
            setPosition(event.currentTarget.valueAsNumber);
          }} className="w-full min-w-0 accent-[var(--action)]" />
      </label>
      <span className="text-xs tabular-nums">{mediaTime(position)} / {mediaTime(duration)}</span>
      <button type="button" aria-label="ปิดเสียงเพลงแนบ · Mute attachment" aria-pressed={muted}
        className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/10" onClick={() => setMuted(!muted)}>
        {muted ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
      </button>
    </div>
    {failure && <p role="status" className="text-sm">เปิดเพลงจากลิงก์นี้ไม่ได้ · Could not play this audio link</p>}
  </div>;
}
