
"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Camera, Download, ExternalLink, X } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/FestivalControls";

export function ScenePhotoTools({ scene, locationId, exitRef, onExit }: {
  scene: RefObject<HTMLDivElement | null>;
  locationId: string;
  exitRef: RefObject<HTMLButtonElement | null>;
  onExit: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState(false);
  const capture = useRef<AbortController | null>(null);
  const download = useRef<HTMLAnchorElement>(null);
  useEffect(() => () => capture.current?.abort(), []);
  useEffect(() => {
    if (!url) return;
    download.current?.focus({ preventScroll: true });
    return () => URL.revokeObjectURL(url);
  }, [url]);
  const fileName = "christmas-" + locationId + ".png";

  async function save() {
    if (capture.current || !scene.current) return;
    const task = new AbortController();
    capture.current = task;
    setSaving(true);
    setError(false);
    setUrl("");
    try {
      const viewport = scene.current.querySelector<HTMLElement>("[data-scene-viewport]");
      if (!viewport) throw new Error();
      const { exportScenePhoto } = await import("./scenePhotoExport");
      if (task.signal.aborted) return;
      const blob = await exportScenePhoto(viewport);
      if (!task.signal.aborted) setUrl(URL.createObjectURL(blob));
    } catch {
      if (!task.signal.aborted) setError(true);
    } finally {
      capture.current = null;
      if (!task.signal.aborted) setSaving(false);
    }
  }

  return <div data-photo-tools className="absolute right-3 top-[max(.75rem,env(safe-area-inset-top))] z-50 flex max-w-[calc(100%-1.5rem)] flex-col items-end gap-2">
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {url ? <>
        <a ref={download} href={url} download={fileName} className="festival-button festival-button-primary gap-1.5 px-3 text-xs">
          <Download aria-hidden="true" size={16} /> ดาวน์โหลด PNG · Download
        </a>
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label="เปิดรูป · Open image"
          title="เปิดรูป · Open image" className="festival-icon-button bg-[var(--night)]/95">
          <ExternalLink size={16} aria-hidden="true" />
        </a>
        <button type="button" onClick={() => setUrl("")} className="festival-icon-button bg-[var(--night)]/95"
          aria-label="ถ่ายใหม่ · Capture again" title="ถ่ายใหม่ · Capture again">
          <Camera size={16} aria-hidden="true" />
        </button>
      </> : <button type="button" disabled={saving} onClick={() => void save()}
        className="festival-button festival-button-secondary gap-1.5 bg-[var(--night)]/95 px-3 text-xs">
        {saving ? <LoadingSpinner /> : <Camera aria-hidden="true" size={16} />}
        {saving ? "กำลังสร้างรูป · Preparing image" : "บันทึกรูป · Save photo"}
      </button>}
      <button ref={exitRef} type="button" onClick={onExit}
        aria-label="ออกจากโหมดถ่ายภาพ · Exit photo mode" title="ออกจากโหมดถ่ายภาพ · Exit photo mode"
        className="festival-icon-button bg-[var(--night)]/95">
        <X aria-hidden="true" size={19} />
      </button>
    </div>
    {error && <p role="alert" className="max-w-64 rounded-lg border border-[var(--border)] bg-[var(--night)]/95 p-2 text-xs text-[var(--text)]">
      ส่งออกรูปไม่ได้ ลองจับภาพหน้าจอจากอุปกรณ์ · Export unavailable. Use your device screenshot.
    </p>}
  </div>;
}

