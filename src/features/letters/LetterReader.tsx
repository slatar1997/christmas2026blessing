"use client";

import { useState, useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, MailOpen, RotateCcw } from "lucide-react";
import { ENVELOPE_STYLES, LETTER_STICKERS, PAPER_STYLES, stampArtwork, stickerArtwork } from "./letterAppearance";
import { SongAttachment } from "@/components/ui/SongAttachment";
import { PAPER_LAYOUT } from "./letterPages";
import { useLetterPaper } from "./useLetterPaper";
import { DecorationBand } from "./LetterDecorations";
import { LETTER_FONTS, LETTER_INKS, LETTER_SEALS, LETTER_STAMPS, SEAL_COLORS, readLetterCustomization } from "./letterCustomization";
import styles from "./letter.module.css";

export function LetterReader({
  paperStyle, envelopeStyle, senderName, recipientName, message, photoUrl, photoUrls,
  sticker, songUrl, customization, preview = false, live = false,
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
  customization?: unknown;
  preview?: boolean;
  live?: boolean;
}) {
  const [step, setStep] = useState<"sealed" | "open" | "read">(live ? "read" : "sealed");
  const open = useRef<HTMLButtonElement>(null);
  const replaying = useRef(false);
  const pull = useRef<HTMLButtonElement>(null);

  const [page, setPage] = useState(0);
  const [exportState, setExportState] = useState<"idle" | "busy" | "failed">("idle");
  const [badPhotos, setBadPhotos] = useState<string[]>([]);
  useEffect(() => {
    if (step === "sealed" && replaying.current) open.current?.focus();
    if (step === "open") pull.current?.focus();
  }, [step]);
  const envelope = ENVELOPE_STYLES.find((color) => color.id === envelopeStyle) ?? ENVELOPE_STYLES[0];
  const paper = PAPER_STYLES.find((color) => color.id === paperStyle) ?? PAPER_STYLES[0];
  const sealSticker = LETTER_STICKERS.find((item) => item.id === sticker);
  const appearance = readLetterCustomization(customization);
  const inkChoice = LETTER_INKS[appearance?.ink ?? "charcoal"];
  const ink = appearance ? (paper.id === "midnight" ? inkChoice.dark : inkChoice.light) : paper.ink;
  const fontFamily = LETTER_FONTS[appearance?.font ?? "sans"].family;
  const photos = photoUrls ?? (photoUrl ? [photoUrl] : []);

  const { paper: paperRef, layout } = useLetterPaper(step === "read", fontFamily, message, recipientName ?? "", senderName ?? "");
  const { pages } = layout;
  const currentPage = Math.min(page, pages.length - 1);
  const sheet = pages[currentPage];
  const decorations = appearance?.decorations ?? [];
  useEffect(() => {
    if (step === "read" && (!live || replaying.current)) paperRef.current?.focus();
  }, [step, live, paperRef]);
  async function download() {
    setExportState("busy");
    try {
      const { downloadLetterPage } = await import("./letterExport");
      await downloadLetterPage({ paper, layout, ink, decorations, photos, page: currentPage });
      setExportState("idle");
    } catch { setExportState("failed"); }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4">
      <div className={styles.stage} data-state={step}
        style={{ "--light": envelope.light, "--mid": envelope.mid, "--dark": envelope.dark } as CSSProperties}>
        <div aria-hidden="true" className={styles.back} />
        <div aria-hidden="true" className={styles.paperPeek} />
        <div aria-hidden="true" className={styles.fold} />
        <div aria-hidden="true" className={styles.pocket} />
        <div aria-hidden="true" className={styles.flap} />
        <span aria-hidden="true" className={styles.seal} style={appearance ? { "--wax": SEAL_COLORS[appearance.sealColor] } as CSSProperties : undefined}>{appearance ? LETTER_SEALS[appearance.seal] : "✦"}</span>
        {appearance && appearance.stamp !== "none" && <Image unoptimized src={stampArtwork(LETTER_STAMPS[appearance.stamp])} width={72} height={88} className={styles.postage} alt="" />}
        {sealSticker && <Image unoptimized src={stickerArtwork(sealSticker.id)} width={68} height={68} loading="eager" className={styles.envelopeSticker} alt={sealSticker.label} />}
        {step === "open" && <button ref={pull} type="button" className={styles.action + " " + styles.pull + " text-sm font-bold"} onClick={() => setStep("read")}>
          <ArrowUp className="mr-1 inline size-4" aria-hidden="true" /> ดึงจดหมายออกมา · Read letter
        </button>}
      </div>

      {step === "sealed" && <button ref={open} type="button" onClick={() => setStep("open")}
        className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--action)] px-5 font-bold text-[var(--action-ink)]">
        <MailOpen className="size-5" aria-hidden="true" /> เปิดซองจดหมาย · Open envelope
      </button>}

      {step === "read" && (
        <article ref={paperRef} tabIndex={-1} aria-label="จดหมาย · Letter" data-paper={paper.id} className={styles.sheet}
          style={{
            color: ink, fontFamily, "--paper": paper.paper, "--paper-edge": paper.edge, "--paper-frame": paper.frame,
            "--section-gap": PAPER_LAYOUT.sectionGap + "px", "--decoration-height": PAPER_LAYOUT.decorationHeight + "px",
          } as CSSProperties}>
          <DecorationBand items={decorations} />
          {sheet.first && layout.recipient.length > 0 && <h2 dir="auto" className={styles.recipient} style={{ lineHeight: PAPER_LAYOUT.headingLine }}>
            {layout.recipient.join("\n")}
          </h2>}
          {sheet.lines.length > 0 && <div className={styles.message} style={{ lineHeight: PAPER_LAYOUT.bodyLine }}>
            {sheet.lines.map((line, index) => <p dir="auto" key={index} style={{ marginBlockEnd: line.gapAfter }}>{line.text || "\n"}</p>)}
          </div>}
          {sheet.last && layout.sender.length > 0 && <p dir="auto" className={styles.signature} style={{ lineHeight: PAPER_LAYOUT.signatureLine }}>
            {layout.sender.join("\n")}
          </p>}
          {sheet.last && photos.length > 0 && (
            <div className={styles.photos} style={{ gridTemplateColumns: "repeat(" + layout.photoColumns + ", minmax(0, 1fr))", gap: PAPER_LAYOUT.photoGap }}>
              {photos.map((url, index) => (
                <figure key={url + index} className={styles.photo}>
                  {badPhotos.includes(url) ? <p role="status" className="p-2 text-sm">โหลดรูปแนบไม่ได้ · Photo unavailable</p> : <Image src={url} alt={"รูปแนบจดหมายที่ " + (index + 1)} width={0} height={0} unoptimized
                    onError={() => setBadPhotos(previous => [...previous, url])}
                    className="absolute inset-0 size-full object-contain" />}
                </figure>
              ))}
            </div>
          )}
          {sheet.last && songUrl && <SongAttachment source={songUrl} className={styles.paperAudio} />}
        </article>
      )}

      {step === "read" && <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
        {pages.length > 1 && <>
          <button type="button" className="festival-button festival-button-secondary min-h-11" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>ก่อนหน้า · Previous</button>
          <span role="status">{currentPage + 1} / {pages.length}</span>
          <button type="button" className="festival-button festival-button-secondary min-h-11" disabled={currentPage + 1 === pages.length} onClick={() => setPage(currentPage + 1)}>ถัดไป · Next</button>
        </>}
        <button type="button" className="festival-button festival-button-secondary min-h-11 px-4" disabled={exportState === "busy"} onClick={() => void download()}>
          {exportState === "busy" ? "กำลังเตรียม PNG… · Preparing PNG…" : "บันทึกหน้านี้ · Download page (PNG)"}
        </button>
        {exportState === "failed" && <p className="w-full text-center text-[var(--error)]" role="alert">บันทึกรูปไม่ได้ ลองอีกครั้ง · Could not export image. Try again.</p>}
      </div>}
      {step !== "read" && <button type="button" className="min-h-11 px-3 text-sm text-[var(--action)]" onClick={() => setStep("read")}>ข้ามไปอ่าน · Skip to letter</button>}
      {step !== "sealed" && <button type="button" onClick={() => { replaying.current = true; setStep("sealed"); setPage(0); }}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[var(--action)]">
        <RotateCcw className="size-4" aria-hidden="true" /> เก็บจดหมายเข้าซอง · Replay
      </button>}
      {!preview && <Link href="/letters/new" className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-5 text-sm font-semibold text-[var(--text)]">
        เขียนจดหมายส่งกลับ
      </Link>}
    </div>
  );
}
