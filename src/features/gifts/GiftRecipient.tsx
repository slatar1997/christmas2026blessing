"use client";

import { enablePremiumAudio, preloadFireworkSounds } from "@/scenes/premiumFireworkAudio";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Gift, Lock, Sparkles } from "lucide-react";
import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { GiftBoxPreview } from "./GiftBoxPreview";
import { GiftCountdown } from "./GiftCountdown";
import { GiftFireworks } from "./GiftFireworks";
import { GIFT_OPEN_MS, type GiftAppearance } from "./giftAppearance";

export function GiftRecipient({ appearance, openable, openDay, token, nowMs, photoUrls, letter, globe, children }: {
  appearance: GiftAppearance;
  openable: boolean;
  openDay: string | null;
  token: string;
  nowMs: number;
  photoUrls: string[];
  letter?: ReactNode;
  globe?: ReactNode;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const [state, setState] = useState<"closed" | "opening" | "opened">("closed");
  const [fireworks, setFireworks] = useState(false);
  const timer = useRef<number>(undefined);
  const content = useRef<HTMLHeadingElement>(null);
  const dismissFireworks = useCallback(() => setFireworks(false), []);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { if (openable) preloadFireworkSounds(); }, [openable]);
  useEffect(() => {
    if (state === "opened" && !fireworks) content.current?.focus({ preventScroll: true });
  }, [state, fireworks]);

  function openGift() {
    if (!openable || state === "opening") return;
    enablePremiumAudio();
    setOpenedAt(Date.now());
    setState("opening");
    timer.current = window.setTimeout(() => {
      setState("opened");
      setFireworks(true);
    }, reduced ? 0 : GIFT_OPEN_MS);
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <GiftBoxPreview appearance={appearance} openedAt={openedAt} animating={state === "opening"}
        photoUrls={state === "opened" && !fireworks ? photoUrls : []}
        letter={state === "opened" && !fireworks && letter}
        globe={state === "opened" && !fireworks && globe} />
      {!openable ? (
        <div className="mt-7 space-y-2 text-center">
          <Lock className="mx-auto text-[var(--action)]" aria-hidden="true" />
          <h2 className="text-xl font-bold">ยังไม่ถึงวันเปิดของขวัญ · Gift is locked</h2>
          <p className="text-sm text-[var(--muted)]">เปิดวันที่ {openDay} เวลา 00:00 น. · Asia/Bangkok</p>
          {openDay && <GiftCountdown token={token} openDay={openDay} nowMs={nowMs} />}
        </div>
      ) : state !== "opened" ? (
        <div className="mt-7 text-center">
          <button type="button" disabled={state === "opening"} onClick={openGift}
            className="mx-auto inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--action)] px-6 font-bold text-[var(--action-ink)] disabled:opacity-75">
            <Gift size={19} aria-hidden="true" /> {state === "opening" ? "กำลังเปิดกล่อง… · Opening…" : "เปิดของขวัญ · Open gift"}
          </button>
          {state === "opening" && <button type="button" className="ml-2 min-h-11 px-3 text-sm text-[var(--action)]"
            onClick={() => {
              window.clearTimeout(timer.current);
              setOpenedAt(Date.now() - GIFT_OPEN_MS);
              setState("opened");
            }}>ข้ามการเปิด · Skip opening</button>}
        </div>
      ) : (
        <section className="mt-7 space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 sm:p-7" hidden={fireworks}>
          <h2 ref={content} tabIndex={-1} className="text-xl font-bold">ของข้างใน · Contents</h2>
          {!fireworks && children}
          <button type="button" onClick={openGift} className="mr-2 min-h-11 rounded-xl border border-[var(--border)] px-4 text-sm">
            เล่นการเปิดอีกครั้ง · Replay opening
          </button>
          <button type="button" onClick={() => { enablePremiumAudio(); setFireworks(true); }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm font-semibold">
            <Sparkles size={17} aria-hidden="true" /> เล่นพลุปีใหม่ซ้ำ · Replay fireworks
          </button>
        </section>
      )}
      {fireworks && <GiftFireworks onClose={dismissFireworks} />}
    </div>
  );
}
