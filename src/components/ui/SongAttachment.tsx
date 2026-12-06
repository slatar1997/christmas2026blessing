"use client";

import { AttachedYouTubePlayer } from "./AttachedYouTubePlayer";
import { setAttachmentPlayback } from "@/lib/client/attachmentPlayback";
import { useCallback, useId, useRef, useState } from "react";
import { Music2, Play, X } from "lucide-react";
import { readSongAttachment } from "@/lib/songAttachment";

export function SongAttachment({ source, className = "" }: { source?: string | null; className?: string }) {
  const playerId = useId();
  const audio = useRef<HTMLAudioElement>(null);
  const connectAudio = useCallback((element: HTMLAudioElement | null) => {
    if (audio.current) setAttachmentPlayback(audio.current);
    audio.current = element;
  }, []);
  const [visibleVideo, setVisibleVideo] = useState<string | null>(null);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const song = readSongAttachment(source);
  if (!song) return null;

  const panelClass = "min-w-0 space-y-2 rounded-xl border border-current/20 p-3 " + className;

  if (song.type === "youtube") {
    const expanded = visibleVideo === song.value;

    return (
      <div className={panelClass}>
        <button type="button" aria-expanded={expanded} aria-controls={expanded ? playerId : undefined}
          onClick={() => setVisibleVideo(expanded ? null : song.value)}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-current/20 px-4 text-sm font-bold">
          {expanded ? <X className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
          {expanded ? "ปิดตัวเล่น YouTube" : "เล่นเพลง"}
        </button>
        {expanded && (
          <div id={playerId} className="space-y-2">
            <AttachedYouTubePlayer videoId={song.value} />
            <a href={"https://www.youtube.com/watch?v=" + song.value} target="_blank" rel="noopener"
              className="inline-flex min-h-11 items-center text-sm font-semibold underline">เปิดใน YouTube</a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={panelClass}>
      <p className="flex items-center gap-2 text-sm font-bold">
        <Music2 className="size-4" aria-hidden="true" /> เพลงที่แนบมา
      </p>
      <audio key={song.value} ref={connectAudio} controls preload="none" src={song.value} aria-label="เพลงที่แนบมา"
        onPlay={({ currentTarget }) => setAttachmentPlayback(currentTarget, () => currentTarget.pause())}
        onPause={({ currentTarget }) => setAttachmentPlayback(currentTarget)}
        onEnded={({ currentTarget }) => setAttachmentPlayback(currentTarget)}
        onError={({ currentTarget }) => {
          setAttachmentPlayback(currentTarget);
          setFailedSource(song.value);
        }} className="w-full" />
      {failedSource === song.value && <p role="status" className="text-sm">เปิดเพลงจากลิงก์นี้ไม่ได้</p>}
    </div>
  );
}
