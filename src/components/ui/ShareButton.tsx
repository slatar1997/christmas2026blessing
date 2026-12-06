"use client";

import { ToastNotification } from "@/components/ui/FestivalControls";
import { useEffect, useRef, useState } from "react";

export function ShareButton({ title = "Christmas & Happy New Year 2027", url, label = "แชร์ลิงก์", resolveUrl }: {
  title?: string;
  url?: string;
  label?: string;
  resolveUrl?: () => string;
}) {
  const [manual, setManual] = useState("");
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (manual) {
      input.current?.focus();
      input.current?.select();
    }
  }, [manual]);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 3000);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  async function share() {
    const link = new URL(resolveUrl?.() ?? url ?? window.location.href, window.location.href).href;
    setCopied(false);
    setManual("");
    if (navigator.share) {
      try {
        await navigator.share({ title, url: link });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setManual(link);
    }
  }

  return (
    <div className="min-w-0">
      <button type="button" onClick={share} className="festival-button festival-button-secondary px-3 text-sm">
        {label}
      </button>
      {copied && <ToastNotification>คัดลอกแล้ว</ToastNotification>}
      {manual && (
        <label className="mt-2 flex flex-col gap-1 text-sm">
          คัดลอกอัตโนมัติไม่ได้ กรุณาคัดลอกลิงก์จากช่องนี้
          <input ref={input} value={manual} readOnly className="min-h-11 w-full min-w-0 rounded border px-2" />
        </label>
      )}
    </div>
  );
}
