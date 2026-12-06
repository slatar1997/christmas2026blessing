"use client";

import { Feedback } from "@/components/ui/FestivalControls";
import { captureWorkshopDraft, useDraftField } from "@/lib/client/workshopDraft";
import { useUnsavedDraft } from "@/lib/client/useUnsavedDraft";

import { ShareButton } from "@/components/ui/ShareButton";

import { useCallback, useEffect, useRef, useState } from "react";
import { Gift, Lock, ImagePlus, Sparkles } from "lucide-react";
import { readSongAttachment } from "@/lib/songAttachment";
import { SongAttachment } from "@/components/ui/SongAttachment";
import { compressImageForUpload } from "@/lib/client/compressImage";
import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { GiftBoxPreview } from "./GiftBoxPreview";
import { GiftDraftAttachments } from "./GiftDraftAttachments";
import { readGiftAttachmentToken } from "./giftDraftData";
import { GiftFireworks } from "./GiftFireworks";
import { GIFT_OPEN_MS, PAPER_PALETTE, RIBBON_PALETTE, type BoxShape, type PaperColor, type RibbonColor } from "./giftAppearance";

import { GiftItemPicker } from "./GiftItemPicker";
import { GIFT_PHOTO_BYTES, isGiftPhotoPath } from "./giftPhotos";

type GiftPhoto = { path: string; previewUrl: string; name: string; busy: boolean; error: string };
const emptyPhoto: GiftPhoto = { path: "", previewUrl: "", name: "", busy: false, error: "" };

export function GiftWorkshop() {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [mode, setMode] = useState<"create" | "receive">("create");
  const [shape, setShape] = useState<BoxShape>("square");
  const [paper, setPaper] = useState<PaperColor>("cranberry");
  const [ribbon, setRibbon] = useState<RibbonColor>("gold");
  const [skyName, setSkyName] = useDraftField("gift", "skyName", "");
  const [wish, setWish] = useDraftField("gift", "wish", "");
  const [songUrl, setSongUrl] = useDraftField("gift", "songUrl", "");
  const song = readSongAttachment(songUrl);
  const [photos, setPhotos] = useState([emptyPhoto, emptyPhoto]);
  const [creatingLink, setCreatingLink] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [openDay, setOpenDay] = useState("");
  const [release, setRelease] = useState<"instant" | "scheduled">("instant");
  const [letterLink, setLetterLink] = useDraftField("gift", "letterLink", "");
  const [globeLink, setGlobeLink] = useDraftField("gift", "globeLink", "");
  const [linkError, setLinkError] = useState("");
  const savingLink = useRef(false);

  const [opened, setOpened] = useState(false);
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const [simulatedReady, setSimulatedReady] = useState(false);
  const [fireworks, setFireworks] = useState(false);
  const reducedMotion = useReducedMotion();
  const photoPreviews = useRef(new Map<number, string>());
  const openingTimer = useRef<number>(undefined);
  const dismissFireworks = useCallback(() => setFireworks(false), []);

  useEffect(() => {
    const previews = photoPreviews.current;
    return () => {
      window.clearTimeout(openingTimer.current);
      for (const url of previews.values()) URL.revokeObjectURL(url);
      previews.clear();
    };
  }, []);

  const isLocked = release === "scheduled" && !simulatedReady;
  const opening = openedAt !== null && !opened;

  function resetOpening() {
    window.clearTimeout(openingTimer.current);
    setOpenedAt(null);
    setOpened(false);
    setFireworks(false);
  }

  function updatePhoto(index: number, patch: Partial<GiftPhoto>) {
    setPhotos((current) => current.map((photo, position) => position === index ? { ...photo, ...patch } : photo));
  }

  function clearPhotoPreview(index: number) {
    const previous = photoPreviews.current.get(index);
    if (previous) URL.revokeObjectURL(previous);
    photoPreviews.current.delete(index);
  }

  async function handlePhotoUpload(index: number, input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    updatePhoto(index, { busy: true, error: "" });
    try {
      if (!file.type.startsWith("image/")) throw new Error("กรุณาเลือกไฟล์รูปภาพ");
      const { file: compressed } = await compressImageForUpload(file);
      if (compressed.size > GIFT_PHOTO_BYTES) throw new Error("หลังย่อแล้วรูปนี้ยังเกิน 1 MB");
      const form = new FormData();
      form.append("file", compressed);
      form.append("purpose", "gift");
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "อัปโหลดรูปไม่สำเร็จ");
      if (!isGiftPhotoPath(result.path)) throw new Error("อัปโหลดรูปไม่สำเร็จ");
      clearPhotoPreview(index);
      const previewUrl = URL.createObjectURL(compressed);
      photoPreviews.current.set(index, previewUrl);
      updatePhoto(index, { path: result.path, previewUrl, name: file.name });
    } catch (error) {
      updatePhoto(index, { error: error instanceof Error ? error.message : "อัปโหลดรูปไม่สำเร็จ" });
    } finally {
      updatePhoto(index, { busy: false });
    }
  }

  const draft = JSON.stringify([shape, paper, ribbon, skyName, wish, songUrl, photos.map(({path, busy}) => [path, busy]), openDay, release, letterLink, globeLink]);
  const markDraftSaved = useUnsavedDraft(draft);

  async function handleCreateShareLink() {
    if (savingLink.current || photos.some((photo) => photo.busy)) return;
    if (songUrl.trim() && !song) {
      setLinkError("ใช้ลิงก์วิดีโอ YouTube หรือลิงก์ไฟล์เสียง HTTPS");
      return;
    }
    savingLink.current = true;
    const clearSavedDraft = captureWorkshopDraft("gift");
    setLinkError("");
    setCreatingLink(true);
    try {
      const res = await fetch("/api/gifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId: "bangkok",
          shape,
          paper,
          ribbon,
          skyName,
          wishText: wish,
          songUrl: song?.value,
          photoPaths: photos.map((photo) => photo.path).filter(Boolean),
          letterToken: readGiftAttachmentToken(letterLink, "letters", window.location.origin),
          globeToken: readGiftAttachmentToken(globeLink, "globes", window.location.origin),
          openDay: release === "scheduled" ? openDay || "2027-01-01" : null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && typeof data?.token === "string") {
        setShareUrl(`${window.location.origin}/gifts/${data.token}`);
        markDraftSaved(draft);
        clearSavedDraft();
      } else {
        setLinkError(res.status === 503 ? "ระบบสร้างลิงก์ยังไม่พร้อม กรุณาลองใหม่" : data?.error || (res.status === 429 ? "ส่งคำขอถี่เกินไป กรุณาลองใหม่ภายหลัง" : `สร้างลิงก์ไม่สำเร็จ (${res.status}) กรุณาลองใหม่`));
      }
    } catch (error) {
      setLinkError(error instanceof Error && !(error instanceof TypeError) ? error.message : "สร้างลิงก์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      savingLink.current = false;
      setCreatingLink(false);
    }
  }

  function handleOpenGift() {
    if (isLocked || openedAt !== null) return;
    setOpenedAt(Date.now());
    openingTimer.current = window.setTimeout(() => {
      setOpened(true);
      setFireworks(true);
    }, reducedMotion ? 0 : GIFT_OPEN_MS);
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)] lg:px-8">
      <section aria-label="ภาพตัวอย่างกล่องของขวัญ" className="self-start">
        <GiftBoxPreview appearance={{ shape, paper, ribbon }} openedAt={openedAt} animating={opening}
          photoUrls={opened && !fireworks ? photos.flatMap((photo) => photo.previewUrl ? [photo.previewUrl] : []) : []}
          letter={opened && !fireworks && letterLink.trim() && <GiftDraftAttachments letter={letterLink} globe="" />}
          globe={opened && !fireworks && globeLink.trim() && <GiftDraftAttachments letter="" globe={globeLink} />} />
      </section>

      {/* Creator / Receiver Panel */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[var(--text)]">
            {mode === "create" ? "สร้างกล่องของขวัญ" : "ของขวัญถึงคุณแล้ว"}
          </h2>
          <button
            type="button"
            onClick={() => {
              setMode(mode === "create" ? "receive" : "create");
              resetOpening();
            }}
            className="festival-button festival-button-secondary px-3 py-1.5 text-xs text-[var(--action)]"
          >
            {mode === "create" ? "ดูฝั่งผู้รับ" : "กลับหน้าสร้าง"}
          </button>
        </div>

        {mode === "create" ? (
          <>
            <ol className="grid grid-cols-3 border-b border-[var(--border)] text-center text-xs font-bold">
              {["1. แต่งกล่อง", "2. ของข้างใน", "3. ตั้งวันเปิด"].map((label, idx) => (
                <li
                  key={label}
                  className={`border-b-2 pb-2.5 ${
                    step === idx
                      ? "border-[var(--action)] text-[var(--action)]"
                      : "border-transparent text-[var(--muted)]"
                  }`}
                >
                  {label}
                </li>
              ))}
            </ol>

            {step === 0 && (
              <div className="flex flex-col gap-4">
                <fieldset>
                  <legend className="mb-2 text-xs font-bold text-[var(--muted)]">ทรงกล่อง</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "square", label: "ทรงสูง" },
                      { id: "wide", label: "ทรงกว้าง" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setShape(opt.id as BoxShape)}
                        aria-pressed={shape === opt.id}
                        className={`min-h-11 rounded-xl border text-xs font-semibold ${
                          shape === opt.id
                            ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                            : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="mb-2 text-xs font-bold text-[var(--muted)]">สีกระดาษห่อ</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(PAPER_PALETTE) as PaperColor[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPaper(key)}
                        aria-pressed={paper === key}
                        className={`inline-flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 text-center text-xs font-semibold ${
                          paper === key
                            ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                            : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/50"
                          style={{ backgroundColor: PAPER_PALETTE[key].dot }}
                        />
                        {PAPER_PALETTE[key].label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="mb-2 text-xs font-bold text-[var(--muted)]">สีริบบิ้น</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(RIBBON_PALETTE) as RibbonColor[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setRibbon(key)}
                        aria-pressed={ribbon === key}
                        className={`inline-flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 text-center text-xs font-semibold ${
                          ribbon === key
                            ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                            : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/50"
                          style={{ backgroundColor: RIBBON_PALETTE[key].dot }}
                        />
                        {RIBBON_PALETTE[key].label}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
            )}

            {step === 1 && (
              <div className="flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span>ชื่อผู้รับ (ไม่บังคับ)</span>
                  <input
                    type="text"
                    maxLength={40}
                    value={skyName}
                    onChange={(e) => setSkyName(e.target.value)}
                    placeholder="ชื่อคนที่อยากส่งของขวัญให้"
                    className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal text-[var(--text)]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span>คำอวยพรในกล่อง (ไม่บังคับ)</span>
                  <textarea
                    rows={3}
                    maxLength={200}
                    value={wish}
                    onChange={(e) => setWish(e.target.value)}
                    placeholder="เขียนสิ่งที่อยากบอก"
                    className="rounded-xl border border-[var(--border)] bg-[var(--night)] p-3 text-sm font-normal text-[var(--text)]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  ลิงก์เพลง (ไม่บังคับ)
                  <input type="url" value={songUrl} onChange={(event) => setSongUrl(event.currentTarget.value)}
                    maxLength={2048} placeholder="https://www.youtube.com/watch?v=…"
                    className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal" />
                  <span className="font-normal text-[var(--muted)]">วางลิงก์ YouTube หรือลิงก์ไฟล์เสียง HTTPS</span>
                  {songUrl.trim() && !song && <span className="text-[var(--error)]">ลิงก์นี้ยังใช้แนบเพลงไม่ได้</span>}
                </label>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-bold">แนบรูปภาพ</legend>
                  <p className="text-xs text-[var(--muted)]">เพิ่มได้ 2 รูป รูปละไม่เกิน 1 MB หลังย่อขนาด</p>
                  <div className="grid grid-cols-2 gap-2">
                    {photos.map((photo, index) => (
                      <div key={index} className="min-w-0 rounded-xl border border-[var(--border)] p-2">
                        <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border)] px-2 text-center text-xs font-semibold focus-within:outline-2 focus-within:outline-[var(--action)]">
                          <ImagePlus size={16} aria-hidden="true" />
                          {photo.busy ? "กำลังอัปโหลด…" : photo.path ? "เปลี่ยนรูป " + (index + 1) : "เลือกรูป " + (index + 1)}
                          <input aria-label={"เลือกรูป " + (index + 1)} type="file" accept="image/*" disabled={photo.busy}
                            onChange={(event) => void handlePhotoUpload(index, event.currentTarget)} className="sr-only" />
                        </label>
                        {photo.path && <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
                          <span className="min-w-0 truncate text-xs" title={photo.name}>{photo.name}</span>
                          <button type="button" disabled={photo.busy} onClick={() => { clearPhotoPreview(index); updatePhoto(index, emptyPhoto); }}
                            className="min-h-9 text-xs text-[var(--muted)] hover:underline">ลบรูป {index + 1}</button>
                        </div>}
                        {photo.error && <p role="alert" className="mt-1 text-xs text-[var(--error)]">{photo.error}</p>}
                      </div>
                    ))}
                  </div>
                </fieldset>
                <GiftItemPicker kind="letters" value={letterLink} onChange={setLetterLink} />
                <GiftItemPicker kind="globes" value={globeLink} onChange={setGlobeLink} />
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-3">
                <fieldset>
                  <legend className="mb-2 text-xs font-bold text-[var(--muted)]">
                    ตั้งวันเปิดตามเวลาไทย (ได้ถึง 1 ม.ค. 2027)
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "instant", label: "เปิดได้ทันที" },
                      { id: "scheduled", label: "เลือกวันที่เปิด" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRelease(opt.id as typeof release)}
                        aria-pressed={release === opt.id}
                        className={`min-h-11 rounded-xl border text-xs font-semibold ${
                          release === opt.id
                            ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                            : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                {release === "scheduled" && (
                  <label className="flex flex-col gap-1 text-xs font-bold">
                    <span>วันที่เปิด (Asia/Bangkok)</span>
                    <input
                      type="date"
                      max="2027-01-01"
                      value={openDay || "2027-01-01"}
                      onChange={(e) => setOpenDay(e.target.value)}
                      className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal text-[var(--text)]"
                    />
                  </label>
                )}

                <button
                    type="button"
                    onClick={() => setFireworks(true)}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--action)]/70 bg-[var(--raised)] text-xs font-bold text-[var(--action)]"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    ดูตัวอย่างพลุ Happy New Year
                  </button>

                <button
                  type="button"
                  disabled={creatingLink || photos.some((photo) => photo.busy)}
                  onClick={handleCreateShareLink}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--raised)] text-xs font-bold text-[var(--text)] hover:border-[var(--action)]"
                >
                  {creatingLink ? "กำลังสร้างลิงก์…" : "สร้างลิงก์ส่งให้เพื่อน"}
                </button>

                {linkError && <Feedback tone="error">{linkError}</Feedback>}
                {shareUrl && <ShareButton title="กล่องของขวัญ" url={shareUrl} />}
              </div>
            )}

            <div className="mt-auto flex gap-2 pt-3">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s - 1) as 0 | 1 | 2)}
                  className="min-h-12 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-4 text-sm font-bold text-[var(--text)]"
                >
                  ย้อนกลับ
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (step < 2) setStep((s) => (s + 1) as 0 | 1 | 2);
                  else {
                    setSimulatedReady(false);
                    resetOpening();
                    setMode("receive");
                  }
                }}
                className="min-h-12 flex-1 rounded-xl bg-[var(--action)] px-4 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
              >
                {step === 0 ? "เลือกของข้างใน" : step === 1 ? "ตั้งวันเปิดและดูตัวอย่าง" : "ทดลองเปิดฝั่งผู้รับ"}
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col gap-4">
            {isLocked ? (
              <div className="flex flex-col items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--night)] p-4">
                <p className="inline-flex items-center gap-2 text-sm font-bold text-[var(--action)]">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  ยังไม่ถึงวันเปิด ({openDay || "2027-01-01"} ตามเวลาไทย)
                </p>
                <p className="text-xs text-[var(--muted)]">
                  ของข้างในและพลุปีใหม่จะปลดล็อกเมื่อเซิร์ฟเวอร์ยืนยันว่าถึงกำหนดเวลาแล้ว
                </p>
                <button
                  type="button"
                  onClick={() => setSimulatedReady(true)}
                  className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3.5 text-xs font-bold text-[var(--text)] hover:border-[var(--action)]"
                >
                  จำลองว่าถึงวันเปิดแล้ว
                </button>
              </div>
            ) : !opened ? (
              <button
                type="button"
                onClick={handleOpenGift}
                disabled={opening}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--action)] text-base font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
              >
                <Gift className="h-5 w-5" aria-hidden="true" />
                {opening ? "กำลังเปิดกล่อง…" : "เปิดของขวัญ"}
              </button>
            ) : !fireworks && (
              <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--night)] p-4">
                {skyName.trim() && (
                  <p className="text-lg font-bold text-[var(--firework-name)]">{skyName}</p>
                )}
                {wish.trim() && (
                  <p className="text-sm leading-relaxed text-[var(--firework-wish)]">{wish}</p>
                )}
                {!skyName.trim() && !wish.trim() && (
                  <p className="text-sm text-[var(--text)]">สุขสันต์วันคริสต์มาสและปีใหม่ 2027!</p>
                )}
                <SongAttachment source={song?.value} />
                  <button
                    type="button"
                    onClick={() => setFireworks(true)}
                    className="mt-1 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3 text-xs font-bold text-[var(--action)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    เล่นพลุ Happy New Year ซ้ำ
                  </button>
              </div>
            )}
          </div>
        )}
      </section>

      {fireworks && <GiftFireworks onClose={dismissFireworks} />}
    </div>
  );
}
