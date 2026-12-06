"use client";

import { captureWorkshopDraft, useDraftField } from "@/lib/client/workshopDraft";
import { useUnsavedDraft } from "@/lib/client/useUnsavedDraft";

import { Feedback, LoadingSpinner } from "@/components/ui/FestivalControls";
import { ShareButton } from "@/components/ui/ShareButton";

import { useEffect, useRef, useState } from "react";
import { Paperclip, Send, X } from "lucide-react";
import { compressImageForUpload } from "@/lib/client/compressImage";
import { rememberGiftItem } from "@/features/gifts/giftLibrary";

import { LetterReader } from "./LetterReader";
import { ENVELOPE_STYLES, LETTER_PHOTO_BYTES, LETTER_STICKERS, PAPER_STYLES } from "./letterAppearance";

import { readSongAttachment } from "@/lib/songAttachment";

type Photo = { url?: string; path?: string; error?: string; busy?: boolean };

export function LetterWorkshop() {
  const [mobileView, setMobileView] = useState<"write" | "preview">("write");
  const [paper, setPaper] = useState<(typeof PAPER_STYLES)[number]["id"]>("cream");
  const [envelope, setEnvelope] = useState<(typeof ENVELOPE_STYLES)[number]["id"]>("cranberry");
  const [sender, setSender] = useDraftField("letter", "sender", "");
  const [recipient, setRecipient] = useDraftField("letter", "recipient", "");
  const [message, setMessage] = useDraftField("letter", "message", "ขอให้คริสต์มาสปีนี้อบอุ่น และขอให้ปี 2027 มีเรื่องดี ๆ ให้ยิ้มได้ทุกวันนะ");
  const [visibility, setVisibility] = useState<"link" | "public" | "gift_only">("link");
  const [photos, setPhotos] = useState<Photo[]>([{}, {}]);
  const [sticker, setSticker] = useState<string | null>(null);
  const [songUrl, setSongUrl] = useDraftField("letter", "songUrl", "");
  const objectUrls = useRef(new Map<number, string>());

  const saveLock = useRef(false);
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  const draft = JSON.stringify([paper, envelope, sender, recipient, message, visibility, photos.map(({path, busy}) => [path, busy]), sticker, songUrl]);
  const markDraftSaved = useUnsavedDraft(draft);

  const uploading = photos.some((photo) => photo.busy);
  const hasPhotoError = photos.some((photo) => photo.error);
  const song = readSongAttachment(songUrl);

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  function setPhoto(index: number, value: Photo) {
    setPhotos((current) => current.map((photo, slot) => slot === index ? value : photo));
  }

  function removePhoto(index: number) {
    const previous = objectUrls.current.get(index);
    if (previous) URL.revokeObjectURL(previous);
    objectUrls.current.delete(index);
    setPhoto(index, {});
  }

  async function handlePhoto(index: number, file?: File) {
    if (!file) return;
    removePhoto(index);
    setPhoto(index, { busy: true });
    try {
      const { file: compressed } = await compressImageForUpload(file);
      if (!["image/jpeg", "image/png", "image/webp"].includes(compressed.type)) {
        throw new Error("เลือกรูป JPEG, PNG หรือ WebP");
      }
      if (compressed.size > LETTER_PHOTO_BYTES) throw new Error("รูปต้องไม่เกิน 1 MB หลังย่อขนาด");
      const form = new FormData();
      form.append("file", compressed);
      form.append("purpose", "letter");
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok || !result.path) throw new Error(result.error || "อัปโหลดรูปไม่สำเร็จ");
      const url = URL.createObjectURL(compressed);
      objectUrls.current.set(index, url);
      setPhoto(index, { url, path: result.path });
    } catch (error) {
      setPhoto(index, { error: error instanceof Error ? error.message : "อัปโหลดรูปไม่สำเร็จ" });
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || saveLock.current || uploading || hasPhotoError || (songUrl.trim() && !song)) return;
    saveLock.current = true;
    const clearSavedDraft = captureWorkshopDraft("letter");
    setSaving(true);
    setSavedNotice("");
    try {
      const res = await fetch("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paperStyle: paper,
          envelopeStyle: envelope,
          senderName: sender,
          recipientName: recipient,
          message,
          photoPath: photos[0].path,
          secondPhotoPath: photos[1].path,
          sticker,
          songUrl: song?.value,
          visibility,
        }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        rememberGiftItem("letters", data.token, recipient.trim() ? `ถึง ${recipient.trim()}` : message);
        const url = `${window.location.origin}/letters/${data.token}`;
        setShareUrl(url);
        markDraftSaved(draft);
        clearSavedDraft();
        setSavedNotice("สร้างลิงก์จดหมายซานต้าเรียบร้อย! ส่งให้เพื่อนเปิดอ่านได้เลย");
      } else {
        setSavedNotice(data.error || "บันทึกจดหมายไม่สำเร็จ");
      }
    } catch {
      setSavedNotice("ออฟไลน์อยู่ — สามารถดูตัวอย่างจดหมายบนเครื่องได้");
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)] lg:px-8">
      {/* Live Envelope & Paper Stage */}
      <div role="group" aria-label="มุมมองจดหมาย" className="flex gap-2 lg:hidden">
        <button type="button" aria-pressed={mobileView === "write"} onClick={() => setMobileView("write")} className="festival-tab px-4">เขียน</button>
        <button type="button" aria-pressed={mobileView === "preview"} onClick={() => setMobileView("preview")} className="festival-tab px-4">ดูตัวอย่าง</button>
      </div>
      <section className={`${mobileView === "preview" ? "flex" : "hidden lg:flex"} min-w-0 flex-col items-center justify-center gap-6 rounded-2xl border border-[var(--border)] bg-[radial-gradient(ellipse_at_top,#1f3f31,#10251f_75%)] p-6 shadow-2xl`}>
        <LetterReader preview paperStyle={paper} envelopeStyle={envelope}
          senderName={sender.trim()} recipientName={recipient.trim()}
          message={message.trim() || "เขียนข้อความอวยพรของคุณที่นี่…"}
          photoUrls={photos.flatMap((photo) => photo.url ? [photo.url] : [])}
          sticker={sticker} songUrl={song?.value} />
      </section>

      {/* Form Workshop */}
      <form
        onSubmit={handleSave}
        className={`${mobileView === "write" ? "flex" : "hidden lg:flex"} min-w-0 flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-xl`}
      >
        <h2 className="text-xl font-bold text-[var(--text)]">เขียนจดหมายซานต้า</h2>

        <fieldset>
          <legend className="mb-2 text-xs font-bold text-[var(--muted)]">กระดาษจดหมาย</legend>
          <div className="grid grid-cols-3 gap-2">
            {PAPER_STYLES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPaper(p.id)}
                aria-pressed={paper === p.id}
                className={`min-h-11 rounded-xl border px-2 text-xs font-semibold transition ${
                  paper === p.id
                    ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                    : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-xs font-bold text-[var(--muted)]">สีซองจดหมาย</legend>
          <div className="grid grid-cols-3 gap-2">
            {ENVELOPE_STYLES.map((env) => (
              <button
                key={env.id}
                type="button"
                onClick={() => setEnvelope(env.id)}
                aria-pressed={envelope === env.id}
                className={`min-h-11 rounded-xl border px-2 text-xs font-semibold transition ${
                  envelope === env.id
                    ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                    : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                }`}
              >
                <span className="mr-1 inline-block size-3 rounded-full border border-white/35 align-middle" style={{ backgroundColor: env.light }} />
                {env.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-xs font-bold text-[var(--muted)]">สติกเกอร์บนซอง</legend>
          <div className="flex flex-wrap gap-2">
            {LETTER_STICKERS.map((item) => (
              <button key={item.id} type="button" aria-label={"สติกเกอร์" + item.label} aria-pressed={sticker === item.id}
                onClick={() => setSticker((current) => current === item.id ? null : item.id)}
                className="min-h-11 min-w-11 rounded-lg border border-[var(--border)] bg-[var(--night)] px-2 text-xl aria-pressed:border-[var(--action)]">
                {item.glyph}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>ถึง (ผู้รับ)</span>
            <input
              type="text"
              maxLength={40}
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="ชื่อผู้รับ"
              className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal text-[var(--text)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>จาก (ผู้ส่ง)</span>
            <input
              type="text"
              maxLength={40}
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder="ชื่อผู้ส่ง"
              className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal text-[var(--text)]"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span className="flex justify-between">
            <span>ข้อความจดหมาย</span>
            <span className="font-normal text-[var(--muted)]">{message.length}/1200</span>
          </span>
          <textarea
            rows={4}
            maxLength={1200}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--night)] p-3 text-sm font-normal text-[var(--text)]"
          />
        </label>

        <fieldset>
          <legend className="mb-2 flex items-center gap-1.5 text-xs font-bold">
            <Paperclip className="size-4 text-[var(--action)]" aria-hidden="true" /> แนบได้สองรูป รูปละไม่เกิน 1 MB หลังย่อ
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {photos.map((photo, index) => (
              <div key={index} className="min-w-0 rounded-lg border border-[var(--border)] p-2">
                <label className="flex flex-col gap-1 text-xs font-bold">
                  รูปที่ {index + 1}
                  <input type="file" accept="image/jpeg,image/png,image/webp" disabled={saving || photo.busy}
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      void handlePhoto(index, file);
                    }}
                    className="min-h-11 min-w-0 text-xs text-[var(--muted)]" />
                </label>
                {photo.busy && <p role="status" className="text-xs">กำลังอัปโหลดรูป…</p>}
                {photo.error && <p role="alert" className="text-xs text-[var(--error)]">{photo.error}</p>}
                {(photo.url || photo.error) && <button type="button" onClick={() => removePhoto(index)} disabled={saving}
                  className="inline-flex min-h-11 items-center gap-1 text-xs"><X className="size-4" aria-hidden="true" /> เอารูปที่ {index + 1} ออก</button>}
              </div>
            ))}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1 text-xs font-bold">
          ลิงก์เพลง (ไม่บังคับ)
          <input type="url" value={songUrl} onChange={(event) => setSongUrl(event.currentTarget.value)} maxLength={2048}
            placeholder="https://www.youtube.com/watch?v=…"
            className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal" />
          <span className="font-normal text-[var(--muted)]">วางลิงก์ YouTube หรือลิงก์ไฟล์เสียง HTTPS</span>
          {songUrl.trim() && !song && <span className="text-[var(--error)]">กรุณาใช้ลิงก์วิดีโอ YouTube หรือลิงก์ไฟล์เสียง HTTPS</span>}
        </label>

        <fieldset>
          <legend className="mb-2 text-xs font-bold text-[var(--muted)]">การเผยแพร่</legend>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "link", label: "แชร์ผ่านลิงก์" },
              { id: "public", label: "เผยแพร่สาธารณะ" },
              { id: "gift_only", label: "ใส่ในของขวัญ" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setVisibility(opt.id as typeof visibility)}
                aria-pressed={visibility === opt.id}
                className={`min-h-11 rounded-xl border px-2 text-xs font-semibold transition ${
                  visibility === opt.id
                    ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                    : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--muted)]">
            {visibility === "public"
              ? "ทุกคนที่เข้าหน้าชุมชนสามารถเปิดอ่านจดหมายนี้ได้"
              : visibility === "gift_only"
                ? "จดหมายจะเปิดได้เมื่อผู้รับเปิดกล่องของขวัญเท่านั้น"
                : "เปิดอ่านได้เฉพาะผู้ที่มีลิงก์นี้เท่านั้น"}
          </p>
        </fieldset>

        <button
          type="submit"
          disabled={saving || uploading || hasPhotoError || Boolean(songUrl.trim() && !song)}
          className="festival-button festival-button-primary mt-1 min-h-12 w-full gap-2 text-sm"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {saving && <LoadingSpinner />}
          <span>{saving ? "กำลังบันทึก…" : "บันทึกและสร้างลิงก์จดหมาย"}</span>
        </button>

        {shareUrl && <ShareButton title="จดหมายซานต้า" url={shareUrl} />}

        {savedNotice && (
          <Feedback tone={savedNotice.startsWith("สร้างลิงก์จดหมาย") ? "success" : "error"}>{savedNotice}</Feedback>
        )}
      </form>
    </div>
  );
}
