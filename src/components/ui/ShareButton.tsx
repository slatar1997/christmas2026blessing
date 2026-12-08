"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
const browserOrigin = () => window.location.origin;
const serverOrigin = () => "";

export function ShareButton({ title = "Christmas & Happy New Year 2027", url, label = "สร้างลิงก์ · Generate Link", showLink = false }: {
  title?: string;
  url: string;
  label?: string;
  showLink?: boolean;
}) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [generated, setGenerated] = useState(false);
  const [feedback, setFeedback] = useState("");
  const origin = useSyncExternalStore(subscribe, browserOrigin, serverOrigin);
  const link = (showLink || generated) && origin ? new URL(url, origin).href : "";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setFeedback("คัดลอกลิงก์แล้ว · Link copied");
    } catch {
      field.current?.focus();
      field.current?.select();
      setFeedback("คัดลอกลิงก์จากช่องด้านบน · Copy the selected link manually");
    }
  }

  async function shareLink() {
    setFeedback("");
    if (navigator.share) {
      try {
        await navigator.share({ title, url: link });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copyLink();
  }

  if (!link) return <button type="button" className="festival-button festival-button-secondary px-3 text-sm"
    onClick={() => setGenerated(true)}>{label}</button>;

  return <div className="grid min-w-0 w-full gap-2">
    <label htmlFor={id} className="text-sm">ลิงก์สำหรับแชร์ · Share link</label>
    <textarea id={id} ref={field} readOnly value={link} dir="ltr" rows={2}
      onFocus={event => event.currentTarget.select()}
      className="w-full min-w-0 resize-none break-all rounded-lg border border-[var(--border)] bg-[var(--night)] px-3 py-2 font-mono text-sm" />
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={copyLink} className="festival-button festival-button-secondary px-3 text-sm">
        คัดลอกลิงก์ · Copy Link
      </button>
      <button type="button" onClick={shareLink} className="festival-button festival-button-secondary px-3 text-sm">
        แชร์ลิงก์ · Share Link
      </button>
    </div>
    {feedback && <p role="status" className="text-sm text-[var(--action)]">{feedback}</p>}
  </div>;
}
