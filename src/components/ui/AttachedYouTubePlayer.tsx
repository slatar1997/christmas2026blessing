"use client";

import { setAttachmentPlayback } from "@/lib/client/attachmentPlayback";
import { useEffect, useRef, useState } from "react";

type YouTubePlayer = { destroy(): void; pauseVideo(): void };
type YouTubeApi = {
  Player: new (frame: HTMLIFrameElement, options: {
    events: { onReady(): void; onStateChange(event: { data: number }): void; onError(): void };
  }) => YouTubePlayer;
};

let loading: Promise<YouTubeApi> | undefined;

function loadYouTube() {
  const host = window as Window & { YT?: YouTubeApi; onYouTubeIframeAPIReady?: () => void };
  if (host.YT?.Player) return Promise.resolve(host.YT);
  return loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    const script = document.createElement("script");
    const previous = host.onYouTubeIframeAPIReady;
    function fail() {
      window.clearTimeout(timer);
      script.remove();
      if (host.onYouTubeIframeAPIReady === ready) host.onYouTubeIframeAPIReady = previous;
      reject(new Error("YouTube IFrame API unavailable"));
    }
    function ready() {
      if (!host.YT?.Player) { fail(); return; }
      window.clearTimeout(timer);
      host.onYouTubeIframeAPIReady = previous;
      resolve(host.YT);
      previous?.();
    }
    const timer = window.setTimeout(fail, 10_000);
    host.onYouTubeIframeAPIReady = ready;
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = fail;
    document.head.appendChild(script);
  }).catch(error => {
    loading = undefined;
    throw error;
  });
}

export function AttachedYouTubePlayer({ videoId }: { videoId: string }) {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const slot = container.current;
    if (!slot) return;
    let disposed = false;
    let timeout = 0;
    let frame: HTMLIFrameElement | undefined;
    let player: YouTubePlayer | undefined;

    function releaseFrame() {
      window.clearTimeout(timeout);
      if (frame) setAttachmentPlayback(frame);
      player?.destroy();
      frame?.remove();
      player = undefined;
      frame = undefined;
    }

    function fail() {
      if (disposed) return;
      releaseFrame();
      setStatus("failed");
    }

    void loadYouTube().then(api => {
      if (disposed) return;
      const element = document.createElement("iframe");
      frame = element;
      const url = new URL("https://www.youtube.com/embed/" + videoId);
      url.search = new URLSearchParams({ enablejsapi: "1", origin: location.origin, playsinline: "1" }).toString();
      element.src = url.href;
      element.title = "ตัวเล่น YouTube · YouTube player";
      element.className = "aspect-video min-h-[200px] min-w-[200px] w-full rounded-lg border-0 bg-black";
      element.referrerPolicy = "strict-origin-when-cross-origin";
      element.allow = "encrypted-media; picture-in-picture; fullscreen";
      element.allowFullscreen = true;
      slot.appendChild(element);

      timeout = window.setTimeout(fail, 12_000);
      player = new api.Player(element, {
        events: {
          onReady: () => {
            if (disposed || frame !== element) return;
            window.clearTimeout(timeout);
            setStatus("ready");
          },
          onStateChange: ({ data }) => {
            if (disposed || frame !== element) return;
            if (data === 1) setAttachmentPlayback(element, () => player?.pauseVideo());
            else if (data === 0 || data === 2 || data === 5 || data === -1) setAttachmentPlayback(element);
          },
          onError: fail,
        },
      });
    }).catch(fail);

    return () => { disposed = true; releaseFrame(); };
  }, [attempt, videoId]);

  return <>
    <div ref={container} />
    {status === "loading" && <p role="status" className="text-sm">กำลังโหลด YouTube · Loading YouTube…</p>}
    {status === "failed" && <div>
      <p role="status" className="text-sm">เปิดวิดีโอในหน้านี้ไม่ได้ · Video unavailable in this player</p>
      <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => {
        setStatus("loading"); setAttempt(value => value + 1);
      }}>ลองใหม่ · Retry</button>
    </div>}
  </>;
}
