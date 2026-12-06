"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, MailOpen, RotateCcw } from "lucide-react";
import { ENVELOPE_STYLES, LETTER_STICKERS, PAPER_STYLES } from "./letterAppearance";
import { SongAttachment } from "@/components/ui/SongAttachment";
import styles from "./letter.module.css";

export function LetterReader({
  paperStyle, envelopeStyle, senderName, recipientName, message, photoUrl, photoUrls,
  sticker, songUrl, preview = false,
}: {
  paperStyle: string;
  envelopeStyle: string;
  senderName: string | null;
  recipientName: string | null;
  message: string;
  photoUrl?: string | null;
  photoUrls?: string[];
  sticker?: string | null;
  songUrl?: string | null;
  preview?: boolean;
}) {
  const [step, setStep] = useState<"sealed" | "open" | "read">("sealed");
  const envelope = ENVELOPE_STYLES.find((color) => color.id === envelopeStyle) ?? ENVELOPE_STYLES[0];
  const paper = PAPER_STYLES.find((color) => color.id === paperStyle) ?? PAPER_STYLES[0];
  const sealSticker = LETTER_STICKERS.find((item) => item.id === sticker);
  const photos = photoUrls ?? (photoUrl ? [photoUrl] : []);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4">
      <div className={styles.stage} data-state={step}
        style={{ "--light": envelope.light, "--mid": envelope.mid, "--dark": envelope.dark } as CSSProperties}>
        <div aria-hidden="true" className={styles.back} />
        <div aria-hidden="true" className={styles.paperPeek} />
        <div aria-hidden="true" className={styles.fold} />
        <div aria-hidden="true" className={styles.pocket} />
        <div aria-hidden="true" className={styles.flap} />
        <span aria-hidden="true" className={styles.seal}>✦</span>
        {sealSticker && <span role="img" aria-label={sealSticker.label} className={styles.stamp}>{sealSticker.glyph}</span>}
        {step === "sealed" && <button className={styles.action} type="button" aria-label="เปิดซองจดหมาย" onClick={() => setStep("open")} />}
        {step === "open" && <button type="button" className={styles.action + " " + styles.pull + " text-sm font-bold"} onClick={() => setStep("read")}>
          <ArrowUp className="mr-1 inline size-4" aria-hidden="true" /> ดึงจดหมายออกมา
        </button>}
      </div>

      {step === "sealed" && <button type="button" onClick={() => setStep("open")}
        className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--action)] px-5 font-bold text-[var(--action-ink)]">
        <MailOpen className="size-5" aria-hidden="true" /> แกะตราประทับ
      </button>}

      {step === "read" && (
        <article className={styles.sheet + " w-full rounded-2xl border p-5 shadow-2xl sm:p-7 " + paper.bg}>
          <p className="font-display text-3xl font-bold text-[#942e47]">Dear {recipientName || "คนพิเศษ"},</p>
          <p className="mt-3 whitespace-pre-wrap break-words text-base leading-relaxed">{message}</p>
          {photos.length > 0 && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {photos.map((url, index) => (
                <figure key={url + index} className="overflow-hidden rounded-lg border border-black/10 bg-white/65 p-2 pb-4 shadow">
                  <Image src={url} alt={"รูปแนบจดหมายที่ " + (index + 1)} width={0} height={0} unoptimized
                    className="h-auto max-h-96 w-full object-contain" />
                </figure>
              ))}
            </div>
          )}
          <SongAttachment source={songUrl} className="mt-5 bg-white/45" />
          <p className="mt-5 break-words text-right text-sm font-bold">ด้วยรัก · {senderName || "จากเพื่อนคนหนึ่ง"}</p>
        </article>
      )}

      {step !== "sealed" && <button type="button" onClick={() => setStep("sealed")}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[var(--action)]">
        <RotateCcw className="size-4" aria-hidden="true" /> เก็บจดหมายเข้าซอง
      </button>}
      {!preview && <Link href="/letters/new" className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-5 text-sm font-semibold text-[var(--text)]">
        เขียนจดหมายส่งกลับ
      </Link>}
    </div>
  );
}
