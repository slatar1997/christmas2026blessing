"use client";

import { RetentionNotice } from "@/components/ui/FestivalRetention";

import { captureWorkshopDraft, updateWorkshopReceipt, useDraftField } from "@/lib/client/workshopDraft";
import { useUnsavedDraft } from "@/lib/client/useUnsavedDraft";

import { Feedback, LoadingSpinner } from "@/components/ui/FestivalControls";
import { GiftAttachLink } from "@/features/gifts/GiftAttachLink";
import { ShareButton } from "@/components/ui/ShareButton";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { Paperclip, Send, X } from "lucide-react";
import { compressImageForUpload } from "@/lib/client/compressImage";
import { forgetGiftItem, rememberGiftItem } from "@/features/gifts/giftLibrary";

import type { OwnedLetter } from "./letterOwned";
import { LetterSendSequence } from "./LetterSendSequence";
import { LetterDecorations } from "./LetterDecorations";
import { DEFAULT_LETTER_CUSTOMIZATION, readLetterCustomization } from "./letterCustomization";
import { LetterReader } from "./LetterReader";
import { ENVELOPE_STYLES, LETTER_PHOTO_BYTES, LETTER_STICKERS, PAPER_STYLES, stickerArtwork } from "./letterAppearance";

import { readSongAttachment } from "@/lib/songAttachment";

function startingPhotos(initial?: OwnedLetter): Photo[] {
  if (!initial) return [{}, {}];
  return [initial.photoPath, initial.secondPhotoPath].map((path, index) => path ? {
    path, url: "/api/letters/photo?" + new URLSearchParams({ owner: initial.token, slot: String(index + 1) }),
  } : {});
}
const desktopQuery = "(min-width: 900px)";
const desktopSnapshot = () => matchMedia(desktopQuery).matches;
const subscribeDesktop = (update: () => void) => {
  const media = matchMedia(desktopQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
};
let sessionRequest = Promise.resolve();
function letterRequest(url: string, init: RequestInit) {
  const send = async () => {
    const response = await fetch(url, init);
    return response.status === 428 ? fetch(url, init) : response;
  };
  const request = async () => navigator.locks ? await navigator.locks.request("christmas-letter-session", send) : await send();
  const result = sessionRequest.then(request);
  sessionRequest = result.then(() => {}, () => {});
  return result;
}

type Photo = { url?: string; path?: string; error?: string; busy?: boolean };

export function LetterWorkshop({ initial, onSaved, giftDraft }: { initial?: OwnedLetter; onSaved?: () => void; giftDraft?: string }) {
  const draftKey = initial ? "letter-edit." + initial.token : "letter";
  const initialAppearance = initial?.customization ? JSON.stringify(initial.customization) : "";
  const storedSong = readSongAttachment(initial?.songUrl);
  const initialSong = storedSong?.type === "youtube" ? "https://www.youtube.com/watch?v=" + storedSong.value : storedSong?.value ?? "";
  const messageErrorId = useId();
  const messageField = useRef<HTMLTextAreaElement>(null);
  const [messageError, setMessageError] = useState(false);
  const [mobileView, setMobileView] = useState<"write" | "preview">("write");
  const desktop = useSyncExternalStore(subscribeDesktop, desktopSnapshot, () => false);
  const [paper, setPaper] = useDraftField(draftKey, "paper", initial?.paperStyle ?? "cream");
  const [envelope, setEnvelope] = useDraftField(draftKey, "envelope", initial?.envelopeStyle ?? "cranberry");
  const [sender, setSender] = useDraftField(draftKey, "sender", initial?.senderName ?? "");
  const [recipient, setRecipient] = useDraftField(draftKey, "recipient", initial?.recipientName ?? "");
  const [message, setMessage] = useDraftField(draftKey, "message", initial?.message ?? "");
  const [visibility, setVisibility] = useDraftField(draftKey, "visibility", initial?.visibility ?? "link");
  const [photos, setPhotos] = useState<Photo[]>([{}, {}]);
  const [sticker, setSticker] = useDraftField(draftKey, "sticker", initial?.sticker ?? "");
  const [appearance, setAppearance] = useDraftField(draftKey, "customization", initialAppearance);
  let customization = DEFAULT_LETTER_CUSTOMIZATION;
  try { customization = readLetterCustomization(JSON.parse(appearance)) ?? customization; } catch { /* Start with defaults. */ }
  const [firstPath, setFirstPath] = useDraftField(draftKey, "photo1", initial?.photoPath ?? "");
  const [secondPath, setSecondPath] = useDraftField(draftKey, "photo2", initial?.secondPhotoPath ?? "");
  const [submission, setSubmission] = useDraftField(draftKey, "submission", "");
  const [receipt, setReceipt] = useDraftField(draftKey, "receipt", "");
  const [songUrl, setSongUrl] = useDraftField(draftKey, "songUrl", initialSong);
  const objectUrls = useRef(new Map<number, string>());

  const draftPaths = [firstPath, secondPath];
  const saveLock = useRef(false);
  const [saving, setSaving] = useState(false);
  const [savedLetter, setSavedLetter] = useState<{ token: string; envelope: string; appearance: typeof customization } | null>(null);
  const [receiptToken, receiptVisibility] = receipt.split(":");
  const receiptUrl = receiptVisibility === "link" || receiptVisibility === "public" ? "/letters/" + receiptToken : "";
  const [savedNotice, setSavedNotice] = useState("");

  const draft = JSON.stringify([paper, envelope, sender, recipient, message, visibility, draftPaths, sticker, songUrl, appearance]);
  const markDraftSaved = useUnsavedDraft(draft);

  const uploading = photos.some((photo, index) => photo.busy || Boolean(draftPaths[index] && !photo.url && !photo.error));
  const hasPhotoError = photos.some((photo) => photo.error);
  const song = readSongAttachment(songUrl);

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    for (const [index, path] of [firstPath, secondPath].entries()) {
      if (!path) continue;
      const originalPath = index === 0 ? initial?.photoPath : initial?.secondPhotoPath;
      const query: Record<string, string> = initial && path === originalPath ? { owner: initial.token, slot: String(index + 1) } : { draft: path };
      const url = "/api/letters/photo?" + new URLSearchParams(query);
      void fetch(url, { method: "HEAD", signal: controller.signal }).then(response => {
        if (controller.signal.aborted) return;
        setPhotos(current => current.map((photo, slot) => slot === index && !photo.busy && !photo.url
          ? response.ok ? { url, path } : { path, error: "รูปเดิมเปิดไม่ได้ กรุณาเลือกใหม่ · Replace unavailable photo" } : photo));
      }).catch(() => {
        if (!controller.signal.aborted) setPhotos(current => current.map((photo, slot) => slot === index && !photo.url && !photo.busy
          ? { path, error: "ตรวจรูปแนบไม่ได้ · Could not check photo" } : photo));
      });
    }
    return () => controller.abort();
  }, [firstPath, secondPath, initial]);

  function setPhoto(index: number, value: Photo) {
    setPhotos((current) => current.map((photo, slot) => slot === index ? value : photo));
  }

  function removePhoto(index: number) {
    const previous = objectUrls.current.get(index);
    if (previous) URL.revokeObjectURL(previous);
    objectUrls.current.delete(index);
    (index === 0 ? setFirstPath : setSecondPath)("");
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
      form.append("uploadKey", crypto.randomUUID());
      const response = await letterRequest("/api/upload", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok || !result.path) throw new Error(result.error || "อัปโหลดรูปไม่สำเร็จ");
      const url = URL.createObjectURL(compressed);
      objectUrls.current.set(index, url);
      (index === 0 ? setFirstPath : setSecondPath)(result.path);
      setPhoto(index, { url, path: result.path });
    } catch (error) {
      setPhoto(index, { error: error instanceof Error ? error.message : "อัปโหลดรูปไม่สำเร็จ" });
    }
  }

  function resetFields() {
    removePhoto(0);
    removePhoto(1);
    setPaper(initial?.paperStyle ?? "cream");
    setEnvelope(initial?.envelopeStyle ?? "cranberry");
    setSender(initial?.senderName ?? "");
    setRecipient(initial?.recipientName ?? "");
    setMessage(initial?.message ?? "");
    setMessageError(false);
    setVisibility(initial?.visibility ?? "link");
    setSticker(initial?.sticker ?? "");
    setSongUrl(initialSong);
    setAppearance(initialAppearance);
    setFirstPath(initial?.photoPath ?? "");
    setSecondPath(initial?.secondPhotoPath ?? "");
    setPhotos(startingPhotos(initial));
    setSubmission("");
    markDraftSaved(JSON.stringify([
      initial?.paperStyle ?? "cream", initial?.envelopeStyle ?? "cranberry", initial?.senderName ?? "",
      initial?.recipientName ?? "", initial?.message ?? "", initial?.visibility ?? "link",
      [initial?.photoPath ?? "", initial?.secondPhotoPath ?? ""], initial?.sticker ?? "", initialSong, initialAppearance,
    ]));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) {
      setMessageError(true);
      messageField.current?.focus();
      return;
    }
    if (receipt || saveLock.current || uploading || hasPhotoError || (songUrl.trim() && !song)) return;
    saveLock.current = true;
    setSaving(true);
    setSavedNotice("");
    setSavedLetter(null);
    try {
      const payload = {
          paperStyle: paper,
          envelopeStyle: envelope,
          senderName: sender,
          recipientName: recipient,
          message,
          photoPath: photos[0].path,
          secondPhotoPath: photos[1].path,
          sticker,
          customization: initial && !appearance ? undefined : customization,
          songUrl: song?.value,
          visibility,
      };
      const serialized = JSON.stringify(payload);
      let previous: { payload?: string; key?: string } = {};
      try { previous = JSON.parse(submission || "{}"); } catch { /* Start a new submission. */ }
      const idempotencyKey = previous.payload === serialized && previous.key ? previous.key : crypto.randomUUID();
      setSubmission(JSON.stringify({ payload: serialized, key: idempotencyKey }));
      const clearSavedDraft = captureWorkshopDraft(draftKey);
      const res = await letterRequest(initial ? "/api/letters/owned" : "/api/letters", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, idempotencyKey, ...(initial && { token: initial.token, action: "edit" }) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.token) {
        if (visibility === "private") forgetGiftItem("letters", data.token);
        else rememberGiftItem("letters", data.token, recipient.trim() ? `ถึง ${recipient.trim()}` : message);
        if (initial) {
          updateWorkshopReceipt("letter", data.token, visibility);
          markDraftSaved(draft);
          clearSavedDraft();
          onSaved?.();
          return;
        }
        setSavedLetter({ token: data.token, envelope, appearance: customization });
        clearSavedDraft();
        resetFields();
        setReceipt(data.token + ":" + visibility);
        setSavedNotice(visibility === "private" ? "บันทึกจดหมายส่วนตัวแล้ว · Private letter saved" : visibility === "gift_only" ? "สร้างลิงก์จดหมายสำหรับแนบของขวัญแล้ว · Ready to attach" : "สร้างลิงก์จดหมายแล้ว · Letter link created");
      } else {
        setSavedNotice(data.error || "บันทึกจดหมายไม่สำเร็จ");
      }
    } catch {
      setSavedNotice("เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง · Connection failed");
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="festival-workbench w-full flex-1">
      {/* Live Envelope & Paper Stage */}
      <div role="group" aria-label="มุมมองจดหมาย" className={receipt ? "hidden" : "flex flex-wrap gap-2 min-[900px]:hidden"}>
        <button type="button" aria-pressed={mobileView === "write"} onClick={() => setMobileView("write")} className="festival-tab px-4">เขียน · Write</button>
        <button type="button" aria-pressed={mobileView === "preview"} onClick={() => setMobileView("preview")} className="festival-tab px-4">ดูตัวอย่าง · Preview</button>
      </div>
      <section className={`${mobileView === "preview" ? "flex" : "hidden min-[900px]:flex"} festival-workbench-preview min-w-0 flex-col items-center gap-4 rounded-xl bg-[var(--raised)] p-4 sm:p-6`}>
        {(desktop || mobileView === "preview") && <LetterReader preview live paperStyle={paper} envelopeStyle={envelope}
          senderName={sender.trim()} recipientName={recipient.trim()}
          message={message}
          photoUrls={photos.flatMap((photo) => photo.url ? [photo.url] : [])}
          customization={initial && !appearance ? null : customization} sticker={sticker} songUrl={song?.value} />}
      </section>

      {/* Form Workshop */}
      <form
        onSubmit={handleSave}
        className={`${receipt || mobileView === "write" ? "flex" : "hidden min-[900px]:flex"} festival-editor-panel flex-col gap-4`}
      >
        <fieldset hidden={!!receipt} disabled={saving || !!receipt} className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">{initial ? "แก้ไขจดหมาย · Edit letter" : "ข้อความของคุณ"}</h2>
          {!initial && <Link href="/letters/mine" className="inline-flex min-h-11 items-center font-semibold text-[var(--action)]">จดหมายของฉัน · My Letters</Link>}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-bold">
            <span>ถึง · To</span>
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
            <span>จาก · From</span>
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
            <span>ข้อความจดหมาย · Message</span>
            <span className="font-normal text-[var(--muted)]">{message.length}/1200</span>
          </span>
          <textarea
            ref={messageField}
            aria-invalid={messageError || undefined}
            aria-describedby={messageError ? messageErrorId : undefined}
            onInvalid={() => setMessageError(true)}
            rows={5}
            maxLength={1200}
            placeholder="พิมพ์คำอวยพรของคุณ · Write your message"
            required
            value={message}
            onChange={(e) => { setMessage(e.target.value); if (e.target.value.trim()) setMessageError(false); }}
            className="rounded-xl border border-[var(--border)] aria-invalid:border-[var(--error)] bg-[var(--night)] p-3 text-sm font-normal text-[var(--text)]"
          />
        </label>
        {messageError && <p id={messageErrorId} role="alert" className="text-sm text-[var(--error)]">กรุณาเขียนข้อความก่อนสร้างลิงก์ · Write a message to continue.</p>}

        <details className="festival-disclosure">
          <summary>แต่งจดหมายและซอง · Customize</summary>
          <div className="space-y-4 pb-3">
            <fieldset>
              <legend className="mb-2 text-xs font-bold text-[var(--muted)]">กระดาษจดหมาย · Paper</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PAPER_STYLES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPaper(p.id)}
                    aria-pressed={paper === p.id}
                    className={`min-h-11 rounded-xl border px-2 text-xs font-semibold transition ${
                      paper === p.id
                        ? "border-[var(--action)] bg-[var(--raised)] text-[var(--action)]"
                        : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                    }`}
                  >
                    <span aria-hidden="true" className="mx-auto mb-1 block h-5 w-9 rounded-sm border"
                      style={{ background: p.paper, borderColor: p.frame }} />
                    {p.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-xs font-bold text-[var(--muted)]">สีซองจดหมาย · Envelope</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ENVELOPE_STYLES.map((env) => (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => setEnvelope(env.id)}
                    aria-pressed={envelope === env.id}
                    className={`min-h-11 rounded-xl border px-2 text-xs font-semibold transition ${
                      envelope === env.id
                        ? "border-[var(--action)] bg-[var(--raised)] text-[var(--action)]"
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
              <legend className="mb-2 text-xs font-bold text-[var(--muted)]">สติกเกอร์บนซอง · Envelope sticker</legend>
              <div className="flex flex-wrap gap-2">
                {LETTER_STICKERS.slice(0, 6).map((item) => (
                  <button key={item.id} type="button" aria-label={"สติกเกอร์" + item.label} aria-pressed={sticker === item.id}
                    onClick={() => setSticker(sticker === item.id ? "" : item.id)}
                    className="min-h-11 min-w-11 rounded-lg border border-[var(--border)] bg-[var(--night)] px-2 text-xl aria-pressed:border-[var(--action)]">
                    <Image unoptimized src={stickerArtwork(item.id)} width={30} height={30} draggable={false} alt="" />
                  </button>
                ))}
              </div>
            </fieldset>

            <LetterDecorations value={customization} onChange={next => setAppearance(JSON.stringify(next))} />
          </div>
        </details>

        <details className="festival-disclosure">
          <summary>แนบรูปและเพลง · Photos and music</summary>
          <div className="space-y-3 pb-3">
            <fieldset>
              <legend className="mb-2 flex items-center gap-1.5 text-xs font-bold">
                <Paperclip className="size-4 text-[var(--action)]" aria-hidden="true" /> แนบได้สองรูป รูปละไม่เกิน 1 MB หลังย่อ
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {photos.map((photo, index) => (
                  <div key={index} className="min-w-0 rounded-lg border border-[var(--border)] p-2">
                    <label className="flex flex-col gap-1 text-xs font-bold">
                      รูปที่ {index + 1} · Photo {index + 1}
                      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={saving || photo.busy}
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          event.currentTarget.value = "";
                          void handlePhoto(index, file);
                        }}
                        className="min-h-11 min-w-0 text-xs text-[var(--muted)]" />
                    </label>
                    {photo.busy && <p role="status" className="text-xs">กำลังอัปโหลดรูป… · Uploading…</p>}
                    {photo.error && <p role="alert" className="text-xs text-[var(--error)]">{photo.error}</p>}
                    {(photo.url || photo.error) && <button type="button" onClick={() => removePhoto(index)} disabled={saving}
                      className="inline-flex min-h-11 items-center gap-1 text-xs"><X className="size-4" aria-hidden="true" /> เอารูปที่ {index + 1} ออก</button>}
                  </div>
                ))}
              </div>
            </fieldset>

            <label className="flex flex-col gap-1 text-xs font-bold">
              ลิงก์เพลง (ไม่บังคับ) · Music link (optional)
              <input type="url" value={songUrl} onChange={(event) => setSongUrl(event.currentTarget.value)} maxLength={2048}
                placeholder="https://www.youtube.com/watch?v=…"
                className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal" />
              <span className="font-normal text-[var(--muted)]">วางลิงก์ YouTube หรือลิงก์ไฟล์เสียง HTTPS</span>
              {songUrl.trim() && !song && <span className="text-[var(--error)]">กรุณาใช้ลิงก์วิดีโอ YouTube หรือลิงก์ไฟล์เสียง HTTPS</span>}
            </label>

          </div>
        </details>

        <fieldset>
          <legend className="mb-2 text-xs font-bold text-[var(--muted)]">การเผยแพร่ · Visibility</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              { id: "link", label: "แชร์ผ่านลิงก์ · Link" },
              { id: "private", label: "ส่วนตัว · Private" },
              ...(initial?.visibility === "public" ? [{ id: "public", label: "สาธารณะ · Public" }] : []),
              { id: "gift_only", label: "ใส่ในของขวัญ · Gift only" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setVisibility(opt.id)}
                aria-pressed={visibility === opt.id}
                className={`min-h-11 rounded-xl border px-2 text-xs font-semibold transition ${
                  visibility === opt.id
                    ? "border-[var(--action)] bg-[var(--raised)] text-[var(--action)]"
                    : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-[var(--muted)]">
            {visibility === "private" ? "เปิดได้จากเบราว์เซอร์ที่สร้างเท่านั้น · Only this browser can open it" : visibility === "public"
              ? "จดหมายสาธารณะเปิดอ่านได้ด้วยลิงก์ · Public link"
              : visibility === "gift_only"
                ? "คุณพรีวิวได้จากเครื่องนี้ ผู้รับอ่านผ่านกล่องที่เปิดได้ · Gift only"
                : "ทุกคนที่มีลิงก์สามารถอ่านได้ · Anyone with the link"}
          </p>
        </fieldset>

        <RetentionNotice />
        <button
          type="submit"
          disabled={saving || uploading || hasPhotoError || Boolean(songUrl.trim() && !song)}
          className="festival-button festival-button-primary mt-1 min-h-12 w-full gap-2 text-sm"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {saving && <LoadingSpinner />}
          <span>{saving ? "กำลังบันทึก… · Saving…" : initial ? "บันทึกการแก้ไข · Save changes" : visibility === "link" || visibility === "public" ? "สร้างลิงก์ · Generate Link" : "บันทึกจดหมาย · Save letter"}</span>
        </button>

        <button type="button" className="festival-button festival-button-secondary min-h-11 w-full" disabled={uploading}
          onClick={() => { resetFields(); setSavedLetter(null); setSavedNotice(""); }}>ล้างแบบร่าง · Reset draft</button>
        </fieldset>
        {savedLetter && <LetterSendSequence key={savedLetter.token} envelope={savedLetter.envelope} appearance={savedLetter.appearance}>
          <Feedback tone="success">{savedNotice}</Feedback>
          <Link href="/letters/mine" className="inline-flex min-h-11 items-center text-[var(--action)]">จดหมายของฉัน · My Letters</Link>
        </LetterSendSequence>}

        {receiptToken && <div className="grid min-w-0 gap-2">
          {receiptVisibility !== "private" && <GiftAttachLink kind="letters" token={receiptToken} gift={giftDraft}
            className="festival-button festival-button-secondary" />}
          {receiptUrl && <ShareButton title="จดหมายซานต้า · Santa letter" url={receiptUrl} showLink />}
          {!savedLetter && <Link href="/letters/mine" className="min-h-11 text-[var(--action)]">จดหมายของฉัน · My Letters</Link>}
          <button type="button" className="festival-button festival-button-secondary"
            onClick={() => { setReceipt(""); setSavedLetter(null); setSavedNotice(""); }}>
            เขียนจดหมายใหม่ · New letter
          </button>
        </div>}

        {savedNotice && !savedLetter && (
          <Feedback tone={savedNotice.startsWith("สร้างลิงก์จดหมาย") ? "success" : "error"}>{savedNotice}</Feedback>
        )}
      </form>
    </div>
  );
}
