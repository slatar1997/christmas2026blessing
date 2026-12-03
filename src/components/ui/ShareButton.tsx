"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function ShareButton({ title = "Christmas & Happy New Year 2027" }: { title?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // user cancelled or unavailable; fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // ignore
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label="แชร์หน้านี้"
      title={copied ? "คัดลอกลิงก์แล้ว" : "แชร์ลิงก์"}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-2.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--action)] hover:text-[var(--action)]"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
          <span className="hidden sm:inline text-xs text-[var(--success)]">คัดลอกแล้ว</span>
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" aria-hidden="true" />
          <span className="hidden md:inline text-xs">แชร์</span>
        </>
      )}
    </button>
  );
}
