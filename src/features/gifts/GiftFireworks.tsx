"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { useFireworksAudio } from "@/scenes/useFireworksAudio";
import { TEXT_FIREWORK_MS } from "@/scenes/fireworkTextCues";

const FireworksStage = dynamic(() => import("@/scenes/FireworksStage"), { ssr: false });
const greeting = "Happy New Year";

export function GiftFireworks({ onClose }: { onClose: () => void }) {
  const reduced = useReducedMotion();
  const [startedAt] = useState(() => Date.now());
  const cues = useMemo(() => [{ text: greeting, startedAt, color: "#ffc775" }], [startedAt]);
  useFireworksAudio(startedAt, reduced ? 1100 : TEXT_FIREWORK_MS);

  useEffect(() => {
    const timer = window.setTimeout(onClose, reduced ? 1100 : TEXT_FIREWORK_MS);
    return () => window.clearTimeout(timer);
  }, [onClose, reduced]);

  return (
    <ModalDialog aria-label="พลุ Happy New Year" onDismiss={onClose}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-[#081512eb] p-6 text-center backdrop:bg-black/60 open:flex open:flex-col open:items-center open:justify-center">
      {!reduced && <FireworksStage startedAt={startedAt} accent="#ffc775" textCues={cues} />}
      <p className={reduced ? "relative font-display text-4xl font-bold text-[var(--action)] sm:text-6xl" : "sr-only"}>{greeting}</p>
      <button type="button" onClick={onClose}
        className={`${reduced ? "relative mt-8" : "absolute bottom-8"} min-h-11 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-5 text-xs font-bold text-[var(--text)]`}>
        ข้ามไปดูของข้างใน · Skip to contents
      </button>
    </ModalDialog>
  );
}
