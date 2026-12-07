"use client";

import { setAttachmentPlayback } from "@/lib/client/attachmentPlayback";
import { useEffect, useRef, useState } from "react";

type YouTubePlayer = { destroy(): void; pauseVideo(): void };
type YouTubeApi = {
  Player: new (frame: HTMLIFrameElement, options: {
    events: { onStateChange(event: { data: number }): void; onError(): void };
  }) => YouTubePlayer;
};

let loading: Promise<YouTubeApi> | undefined;

function loadYouTube() {
  const host = window as Window & { YT?: YouTubeApi; onYouTubeIframeAPIReady?: () => void };
  if (host.YT?.Player) return Promise.resolve(host.YT);
  return loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    host.onYouTubeIframeAPIReady = () => {
      if (host.YT?.Player) resolve(host.YT);
    };

    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      script.remove();
      loading = undefined;
      reject(new Error("YouTube IFrame API unavailable"));
    };
    document.head.appendChild(script);
  });
}

export function AttachedYouTubePlayer({ videoId }: { videoId: string }) {
  const [failedVideo, setFailedVideo] = useState<string | null>(null);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const slot = container.current;
    if (!slot) return;

    const frame = document.createElement("iframe");
    const url = new URL("https://www.youtube.com/embed/" + videoId);
    url.search = new URLSearchParams({ enablejsapi: "1", origin: location.origin, playsinline: "1" }).toString();
    frame.src = url.href;
    frame.title = "ตัวเล่น YouTube สำหรับเพลงที่แนบมา";
    frame.className = "aspect-video min-h-[200px] min-w-[200px] w-full rounded-lg border-0 bg-black";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allow = "encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    slot.appendChild(frame);

    let disposed = false;
    let player: YouTubePlayer | undefined;

    function setPlaying(playing: boolean) {
      setAttachmentPlayback(frame, playing ? () => player?.pauseVideo() : undefined);
    }

    void loadYouTube().then((api) => {
      if (disposed) return;
      player = new api.Player(frame, {
        events: {
          onStateChange: ({ data }) => {
            if (!disposed && data !== 3) setPlaying(data === 1);
          },
          onError: () => { if (!disposed) { setPlaying(false); setFailedVideo(videoId); } },
        },
      });
    }).catch(() => {
      if (!disposed) setFailedVideo(videoId);
    });

    return () => {
      disposed = true;
      setPlaying(false);
      player?.destroy();
      frame.remove();
    };
  }, [videoId]);

  return <><div ref={container} />{failedVideo === videoId &&
    <p role="status" className="text-sm">วิดีโออาจเล่นไม่ได้ ลองเปิดใน YouTube · Try opening in YouTube</p>}</>;
}