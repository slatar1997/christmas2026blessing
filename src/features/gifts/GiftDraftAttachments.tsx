"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { readGlobeAppearance } from "@/features/globes/globeLayout";
import { readGiftAttachmentToken, type GiftDraftAttachmentsData } from "./giftDraftData";

const LetterReader = dynamic(() => import("@/features/letters/LetterReader").then((mod) => mod.LetterReader));
const SnowGlobeWorkshop = dynamic(() => import("@/features/globes/SnowGlobeWorkshop").then((mod) => mod.SnowGlobeWorkshop), { ssr: false });

export function GiftDraftAttachments({ letter, globe }: { letter: string; globe: string }) {
  const [data, setData] = useState<GiftDraftAttachmentsData | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!letter.trim() && !globe.trim()) return;
    const abort = new AbortController();
    async function load() {
      try {
        const origin = window.location.origin;
        const response = await fetch("/api/gifts/preview", {
          method: "POST", headers: { "Content-Type": "application/json" }, signal: abort.signal,
          body: JSON.stringify({
            letterToken: readGiftAttachmentToken(letter, "letters", origin),
            globeToken: readGiftAttachmentToken(globe, "globes", origin),
          }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "โหลดของแนบไม่สำเร็จ · Attachment failed to load");
        if (!abort.signal.aborted) setData(result);
      } catch (reason) {
        if (!abort.signal.aborted) setError(reason instanceof Error ? reason.message : "โหลดของแนบไม่สำเร็จ · Attachment failed to load");
      }
    }
    void load();
    return () => abort.abort();
  }, [letter, globe, attempt]);

  function renderStatus(label: string) {
    if (data) return <p className="text-sm text-[var(--muted)]">ไม่พบ{label}ที่แนบ · Attachment unavailable</p>;
    if (!error) return <p role="status" className="text-sm text-[var(--muted)]">กำลังโหลด{label}… · Loading…</p>;
    return (
      <>
        <p role="status" className="text-sm text-[var(--muted)]">{error}</p>
        <button type="button" onClick={() => { setError(""); setAttempt((count) => count + 1); }}
          className="min-h-11 px-2 text-sm font-semibold text-[var(--action)]">ลองโหลดอีกครั้ง · Retry</button>
      </>
    );
  }

  if (letter.trim()) {
    return data?.letter ? <LetterReader {...data.letter} preview /> : renderStatus("จดหมาย");
  }
  return data?.globe ? <SnowGlobeWorkshop initialBase={data.globe.baseStyle} {...readGlobeAppearance(data.globe.objects)}
    initialMessage={data.globe.message ?? ""} readOnly /> : renderStatus("ลูกแก้วหิมะ");
}
