"use client";

import { RetentionNotice } from "@/components/ui/FestivalRetention";

import { enablePremiumAudio, preloadFireworkSounds } from "@/scenes/premiumFireworkAudio";
import { Feedback } from "@/components/ui/FestivalControls";
import { captureWorkshopDraft, updateWorkshopReceipt, useDraftField } from "@/lib/client/workshopDraft";
import { useUnsavedDraft } from "@/lib/client/useUnsavedDraft";

import Link from "next/link";
import { giftRequest } from "./giftRequest";
import type { GiftOwned } from "./giftOwned";
import { ShareButton } from "@/components/ui/ShareButton";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Gift, Lock, ImagePlus, Sparkles } from "lucide-react";
import { readSongAttachment } from "@/lib/songAttachment";
import { SongAttachment } from "@/components/ui/SongAttachment";
import { compressImageForUpload } from "@/lib/client/compressImage";
import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { GiftBoxPreview } from "./GiftBoxPreview";
import { GiftDraftAttachments } from "./GiftDraftAttachments";
import { readGiftAttachmentToken } from "./giftDraftData";
import { GiftFireworks } from "./GiftFireworks";
import { GIFT_OPEN_MS, PAPER_PALETTE, RIBBON_PALETTE, readGiftAppearance } from "./giftAppearance";

import { GiftItemPicker } from "./GiftItemPicker";
import { GIFT_PHOTO_BYTES, isGiftPhotoPath } from "./giftPhotos";

type GiftPhoto = { path: string; previewUrl: string; name: string; busy: boolean; error: string };
const emptyPhoto: GiftPhoto = { path: "", previewUrl: "", name: "", busy: false, error: "" };

export function GiftWorkshop({ initial, onSaved }: { initial?: GiftOwned; onSaved?: () => void }) {
  const draftKey = initial ? "gift-edit-" + initial.share_token : "gift";
  const appearance = readGiftAppearance(initial?.box_shape,initial?.paper_color,initial?.ribbon_color);
  const [stepValue, setStepValue] = useDraftField(draftKey,"step","0");
  const step = (stepValue === "1" ? 1 : stepValue === "2" ? 2 : 0);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const setStep = (next: number) => {
    setStepValue(String(next));
    window.requestAnimationFrame(() => {
      panelHeading.current?.focus({preventScroll:true});
      if (window.matchMedia("(max-width: 1023px)").matches) panelHeading.current?.scrollIntoView({block:"start"});
    });
  };
  const [mode, setMode] = useState<"create" | "receive">("create");
  const [shape, setShape] = useDraftField(draftKey,"shape",appearance.shape);
  const [paper, setPaper] = useDraftField(draftKey,"paper",appearance.paper);
  const [ribbon, setRibbon] = useDraftField(draftKey,"ribbon",appearance.ribbon);
  const [senderName, setSenderName] = useDraftField(draftKey,"sender",initial?.sender_name ?? "");
  const [skyName, setSkyName] = useDraftField(draftKey,"skyName",initial?.sky_name ?? "");
  const [wish, setWish] = useDraftField(draftKey,"wish",initial?.wish_text ?? "");
  const [songUrl, setSongUrl] = useDraftField(draftKey,"songUrl",initial?.song_url ?? "");
  const song = readSongAttachment(songUrl);
  const [photoDraft,setPhotoDraft] = useDraftField(draftKey,"photos",JSON.stringify((initial?.photos ?? []).map(path => ({path,name:""}))));
  const draftPhotos = useMemo(() => {
    try {
      const data = JSON.parse(photoDraft) as { path: string; name: string }[];
      return Array.isArray(data) ? data : [];
    } catch { return []; }
  },[photoDraft]);
  const photoDraftRef = useRef(draftPhotos);
  useEffect(() => { photoDraftRef.current = draftPhotos; },[draftPhotos]);
  useEffect(() => { preloadFireworkSounds(); }, []);
  const [photoUi,setPhotoUi] = useState([emptyPhoto, emptyPhoto]);
  const [draftId,setDraftId] = useDraftField(draftKey,"draftId","");
  const draftIdRef = useRef("");
  const [submission,setSubmission] = useDraftField(draftKey,"request","");
  const photos = photoUi.map((state,index) => {
    const saved = draftPhotos[index];
    if (!saved?.path) return state;
    const previousIndex = initial?.photos.indexOf(saved.path) ?? -1;
    const query = previousIndex >= 0 && initial
      ? new URLSearchParams({owner:initial.share_token,slot:String(previousIndex+1)})
      : new URLSearchParams({draft:draftId,path:saved.path});
    return { ...state,...saved, previewUrl: state.previewUrl || "/api/gifts/photo?" + query };
  });
  const [creatingLink, setCreatingLink] = useState(false);
  const [receipt, setReceipt] = useDraftField(draftKey, "receipt", "", { enabled: !initial });
  const [receiptToken, receiptVisibility] = receipt.split(":");
  const shareUrl = receiptVisibility === "link" ? "/gifts/" + receiptToken : "";
  const [openDay, setOpenDay] = useDraftField(draftKey,"openDay",initial?.open_day ?? "");
  const [release, setRelease] = useDraftField(draftKey,"release",initial?.open_day ? "scheduled" : "instant");
  const [visibility,setVisibility] = useDraftField(draftKey,"visibility",initial?.visibility ?? "link");
  const [letterLink, setLetterLink] = useDraftField(draftKey,"letterLink",initial?.letterToken ?? "");
  const [globeLink, setGlobeLink] = useDraftField(draftKey,"globeLink",initial?.globeToken ?? "");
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
    setPhotoUi((current) => current.map((photo, position) => position === index ? { ...photo, ...patch } : photo));
  }

  function clearPhotoPreview(index: number) {
    const previous = photoPreviews.current.get(index);
    if (previous) URL.revokeObjectURL(previous);
    photoPreviews.current.delete(index);
  }

  function getDraftId() {
    if (draftId) return draftId;
    const id = draftIdRef.current || crypto.randomUUID();
    draftIdRef.current = id;
    setDraftId(id);
    return id;
  }

  function storePhoto(index: number, path: string, name: string) {
    const latest = photoDraftRef.current;
    const next = [0,1].map(slot => slot === index ? {path,name} : latest[slot] ?? {path:"",name:""});
    photoDraftRef.current = next;
    setPhotoDraft(JSON.stringify(next));
  }

  async function handlePhotoUpload(index: number, input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    updatePhoto(index, { busy: true, error: "" });
    try {
      if (!file.type.startsWith("image/")) throw new Error("กรุณาเลือกไฟล์รูปภาพ · Select an image file");
      const { file: compressed } = await compressImageForUpload(file);
      if (compressed.size > GIFT_PHOTO_BYTES) throw new Error("หลังย่อแล้วรูปนี้ยังเกิน 1 MB · Photo still exceeds 1 MB");
      const form = new FormData();
      form.append("file", compressed);
      form.append("purpose", "gift");
      form.append("uploadKey", crypto.randomUUID());
      form.append("draft",getDraftId());
      const response = await giftRequest("/api/upload", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "อัปโหลดรูปไม่สำเร็จ · Upload failed");
      if (!isGiftPhotoPath(result.path)) throw new Error("อัปโหลดรูปไม่สำเร็จ · Upload failed");
      clearPhotoPreview(index);
      const previewUrl = URL.createObjectURL(compressed);
      photoPreviews.current.set(index, previewUrl);
      storePhoto(index,result.path,file.name);
      updatePhoto(index, { previewUrl, error: "" });
    } catch (error) {
      updatePhoto(index, { error: error instanceof Error ? error.message : "อัปโหลดรูปไม่สำเร็จ · Upload failed" });
    } finally {
      updatePhoto(index, { busy: false });
    }
  }

  const draft = JSON.stringify([shape,paper,ribbon,senderName,skyName,wish,songUrl,photoDraft,openDay,release,letterLink,globeLink,visibility]);
  const markDraftSaved = useUnsavedDraft(draft);

  async function handleCreateShareLink() {
    if (savingLink.current || receiptToken || photos.some((photo) => photo.busy)) return;
    if (songUrl.trim() && !song) {
      setLinkError("ใช้ลิงก์ YouTube หรือไฟล์เสียง HTTPS · Use YouTube or HTTPS audio");
      return;
    }
    savingLink.current = true;
    setLinkError("");
    setCreatingLink(true);
    try {
      const payload = {
        shape, paper, ribbon, skyName, senderName, wishText: wish, visibility,
        songUrl: song?.value,
        photoPaths: photos.map(photo => photo.path).filter(Boolean),
        letterToken: initial && !initial.letterToken && !letterLink.trim() ? undefined : readGiftAttachmentToken(letterLink,"letters",window.location.origin),
        globeToken: initial && !initial.globeToken && !globeLink.trim() ? undefined : readGiftAttachmentToken(globeLink,"globes",window.location.origin),
        openDay: release === "scheduled" ? openDay || "2027-01-01" : null,
        draftId: getDraftId(),
        ...(initial && {action:"edit",token:initial.share_token,revision:initial.revision}),
      };
      const serialized = JSON.stringify(payload);
      let previous: { payload?: string; key?: string } = {};
      try { previous = JSON.parse(submission || "{}"); } catch { /* New request. */ }
      const key = previous.payload === serialized && previous.key ? previous.key : crypto.randomUUID();
      setSubmission(JSON.stringify({payload:serialized,key}));
      const clearSavedDraft = captureWorkshopDraft(draftKey);
      const res = await giftRequest("/api/gifts",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,idempotencyKey:key}),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && typeof data?.token === "string") {
        markDraftSaved(draft);
        clearSavedDraft();
        if (initial) updateWorkshopReceipt("gift", data.token, visibility);
        setReceipt(data.token + ":" + visibility);
        onSaved?.();
      } else {
        setLinkError(res.status === 503 ? "ระบบสร้างลิงก์ยังไม่พร้อม กรุณาลองใหม่ · Service unavailable. Try again." : data?.error || (res.status === 429 ? "ส่งคำขอถี่เกินไป กรุณาลองใหม่ภายหลัง · Too many requests. Try again later." : `สร้างลิงก์ไม่สำเร็จ (${res.status}) กรุณาลองใหม่`));
      }
    } catch (error) {
      setLinkError(error instanceof Error && !(error instanceof TypeError) ? error.message : "สร้างลิงก์ไม่สำเร็จ กรุณาลองใหม่ · Saving failed. Try again.");
    } finally {
      savingLink.current = false;
      setCreatingLink(false);
    }
  }

  function resetDraft() {
    if (!window.confirm("ล้างแบบร่างของขวัญ? · Reset gift draft?")) return;
    const startingPhotos = JSON.stringify((initial?.photos ?? []).map(path => ({path,name:""})));
    const startingRelease = initial?.open_day ? "scheduled" : "instant";
    setStep(0);
    setShape(appearance.shape); setPaper(appearance.paper); setRibbon(appearance.ribbon);
    setSenderName(initial?.sender_name ?? ""); setSkyName(initial?.sky_name ?? "");
    setWish(initial?.wish_text ?? ""); setSongUrl(initial?.song_url ?? "");
    setOpenDay(initial?.open_day ?? ""); setRelease(startingRelease); setVisibility(initial?.visibility ?? "link");
    setLetterLink(initial?.letterToken ?? ""); setGlobeLink(initial?.globeToken ?? "");
    setPhotoDraft(startingPhotos); setPhotoUi([emptyPhoto,emptyPhoto]);
    clearPhotoPreview(0); clearPhotoPreview(1);
    setDraftId(""); draftIdRef.current = "";
    setSubmission(""); setLinkError(""); setReceipt("");
    markDraftSaved(JSON.stringify([appearance.shape,appearance.paper,appearance.ribbon,initial?.sender_name ?? "",
      initial?.sky_name ?? "",initial?.wish_text ?? "",initial?.song_url ?? "",startingPhotos,initial?.open_day ?? "",
      startingRelease,initial?.letterToken ?? "",initial?.globeToken ?? "",initial?.visibility ?? "link"]));
  }

  function handleOpenGift() {
    enablePremiumAudio();
    if (isLocked || openedAt !== null) return;
    setOpenedAt(Date.now());
    openingTimer.current = window.setTimeout(() => {
      setOpened(true);
      setFireworks(true);
    }, reducedMotion ? 0 : GIFT_OPEN_MS);
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-4 px-3 py-4 sm:gap-6 sm:px-4 sm:py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)] lg:px-8">
      <section aria-label="ภาพตัวอย่างกล่องของขวัญ · Gift preview" className="self-start lg:sticky lg:top-20">
        <GiftBoxPreview appearance={readGiftAppearance(shape,paper,ribbon)} openedAt={openedAt} animating={opening}
          photoUrls={opened && !fireworks ? photos.flatMap((photo) => photo.previewUrl ? [photo.previewUrl] : []) : []}
          letter={opened && !fireworks && letterLink.trim() && <GiftDraftAttachments letter={letterLink} globe="" />}
          globe={opened && !fireworks && globeLink.trim() && <GiftDraftAttachments letter="" globe={globeLink} />} />
      </section>

      {/* Creator / Receiver Panel */}
      <section className="min-w-0 flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-4 shadow-xl sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 ref={panelHeading} tabIndex={-1} className="scroll-mt-20 text-xl font-bold text-[var(--action)]">
            {mode === "create" ? initial ? "แก้ไขของขวัญ · Edit gift" : "สร้างกล่องของขวัญ · Create a gift" : "พรีวิวฝั่งผู้รับ · Recipient preview"}
          </h2>
          {mode === "receive" ? <button type="button" onClick={() => { setMode("create"); resetOpening(); }}
            className="festival-button festival-button-secondary min-h-11 text-xs">กลับหน้าสร้าง · Back to editor</button>
            : !initial && <Link className="inline-flex min-h-11 items-center text-sm text-[var(--action)]" href="/gifts/mine">ของขวัญของฉัน · My Gifts</Link>}
        </div>

        {mode === "create" && receiptToken ? <div className="grid min-w-0 gap-3">
          <Feedback tone="success">บันทึกแล้ว · Gift saved</Feedback>
          {shareUrl && <ShareButton title="กล่องของขวัญ · Christmas gift" url={shareUrl} showLink />}
          <button type="button" className="festival-button festival-button-secondary" onClick={resetDraft}>
            สร้างของขวัญใหม่ · New gift
          </button>
        </div> : mode === "create" ? (
          <>
            <ol className="grid grid-cols-3 border-b border-[var(--border)] text-center text-xs font-bold">
              {["แต่งกล่อง · Box", "ของข้างใน · Contents", "ตั้งวันเปิด · Delivery"].map((label, idx) => (
                <li
                  key={label}
                  aria-current={step === idx ? "step" : undefined}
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
                  <legend className="mb-2 text-xs font-bold text-[var(--muted)]">ทรงกล่อง · Shape</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "square", label: "ทรงสูง · Tall" },
                      { id: "wide", label: "ทรงกว้าง · Wide" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setShape(opt.id)}
                        aria-pressed={shape === opt.id}
                        className={`min-h-11 rounded-xl border text-xs font-semibold ${
                          shape === opt.id
                            ? "border-[var(--action)] bg-[#29384e] text-[var(--action)]"
                            : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="mb-2 text-xs font-bold text-[var(--muted)]">กระดาษห่อ · Wrapping</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(PAPER_PALETTE) as (keyof typeof PAPER_PALETTE)[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPaper(key)}
                        aria-pressed={paper === key}
                        className={`inline-flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 text-center text-xs font-semibold ${
                          paper === key
                            ? "border-[var(--action)] bg-[#29384e] text-[var(--action)]"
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
                  <legend className="mb-2 text-xs font-bold text-[var(--muted)]">สีริบบิ้น · Ribbon</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(RIBBON_PALETTE) as (keyof typeof RIBBON_PALETTE)[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setRibbon(key)}
                        aria-pressed={ribbon === key}
                        className={`inline-flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 text-center text-xs font-semibold ${
                          ribbon === key
                            ? "border-[var(--action)] bg-[#29384e] text-[var(--action)]"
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
                <label className="flex flex-col gap-1 text-xs font-bold">ชื่อผู้ส่ง · From
                  <input maxLength={40} value={senderName} onChange={event => setSenderName(event.target.value)}
                    className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm" />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span>ชื่อผู้รับ · To</span>
                  <input
                    type="text"
                    maxLength={40}
                    value={skyName}
                    onChange={(e) => setSkyName(e.target.value)}
                    placeholder="ชื่อผู้รับ · Recipient name"
                    className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal text-[var(--text)]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span>คำอวยพร · Message</span>
                  <textarea
                    rows={3}
                    maxLength={200}
                    value={wish}
                    onChange={(e) => setWish(e.target.value)}
                    placeholder="เขียนสิ่งที่อยากบอก · Write a message"
                    className="rounded-xl border border-[var(--border)] bg-[var(--night)] p-3 text-sm font-normal text-[var(--text)]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  ลิงก์เพลง · Music link
                  <input type="url" value={songUrl} onChange={(event) => setSongUrl(event.currentTarget.value)}
                    maxLength={2048} placeholder="https://www.youtube.com/watch?v=…"
                    className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal" />
                  <span className="font-normal text-[var(--muted)]">วางลิงก์ YouTube หรือไฟล์เสียง HTTPS · Paste a YouTube or HTTPS audio link</span>
                  {songUrl.trim() && !song && <span className="text-[var(--error)]">ลิงก์นี้ยังใช้แนบเพลงไม่ได้ · Unsupported audio link</span>}
                </label>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-bold">แนบรูปภาพ · Photos</legend>
                  <p className="text-xs text-[var(--muted)]">เพิ่มได้ 2 รูป รูปละไม่เกิน 1 MB · Up to 2 photos, 1 MB each</p>
                  <div className="grid grid-cols-2 gap-2">
                    {photos.map((photo, index) => (
                      <div key={index} className="min-w-0 rounded-xl border border-[var(--border)] p-2">
                        <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border)] px-2 text-center text-xs font-semibold focus-within:outline-2 focus-within:outline-[var(--action)]">
                          <ImagePlus size={16} aria-hidden="true" />
                          {photo.busy ? "กำลังอัปโหลด… · Uploading…" : photo.path ? `เปลี่ยนรูป ${index + 1} · Replace` : `เลือกรูป ${index + 1} · Select`}
                          <input aria-label={`เลือกรูป ${index + 1} · Select photo ${index + 1}`} type="file" accept="image/*" disabled={photo.busy}
                            onChange={(event) => void handlePhotoUpload(index, event.currentTarget)} className="sr-only" />
                        </label>
                        {photo.path && <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
                          <span className="min-w-0 truncate text-xs" title={photo.name}>{photo.name || "รูปแนบ · Photo"}</span>
                          <button type="button" disabled={photo.busy} onClick={() => { clearPhotoPreview(index); storePhoto(index,"",""); updatePhoto(index, emptyPhoto); }}
                            className="min-h-9 text-xs text-[var(--muted)] hover:underline">ลบรูป {index + 1} · Remove</button>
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
                    ตั้งวันเปิดตามเวลาไทย (ถึง 1 ม.ค. 2027) · Opening date (Bangkok time)
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "instant", label: "เปิดได้ทันที · Open anytime" },
                      { id: "scheduled", label: "เลือกวันที่เปิด · Schedule" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!!initial}
                        onClick={() => setRelease(opt.id)}
                        aria-pressed={release === opt.id}
                        className={`min-h-11 rounded-xl border text-xs font-semibold ${
                          release === opt.id
                            ? "border-[var(--action)] bg-[#29384e] text-[var(--action)]"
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
                    <span>วันที่เปิด · Opening date (Asia/Bangkok)</span>
                    <input
                      type="date"
                      disabled={!!initial}
                      max="2027-01-01"
                      value={openDay || "2027-01-01"}
                      onChange={(e) => setOpenDay(e.target.value)}
                      className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal text-[var(--text)]"
                    />
                  </label>
                )}

                {initial && <p className="text-xs text-[var(--muted)]">คงวันเปิดของลิงก์เดิม · The original opening date is kept.</p>}
                <label className="grid gap-1 text-xs font-bold">การมองเห็น · Visibility
                  <select className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3" value={visibility}
                    onChange={event => setVisibility(event.target.value)}>
                    <option value="link">ทุกคนที่มีลิงก์ · Anyone with the link</option>
                    <option value="private">ส่วนตัว · Private</option>
                  </select>
                </label>
                <button
                    type="button"
                    onClick={() => { enablePremiumAudio(); setFireworks(true); }}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--action)]/70 bg-[var(--raised)] text-xs font-bold text-[var(--action)]"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    ดูตัวอย่างพลุ · Preview fireworks
                  </button>

                <RetentionNotice className="basis-full" />
                <button
                  type="button"
                  disabled={creatingLink || photos.some((photo) => photo.busy)}
                  onClick={handleCreateShareLink}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--raised)] text-xs font-bold text-[var(--text)] hover:border-[var(--action)]"
                >
                  {creatingLink ? "กำลังบันทึก… · Saving…" : initial ? "บันทึกการแก้ไข · Save changes" : visibility === "link" ? "สร้างลิงก์ · Generate Link" : "บันทึกของขวัญ · Save gift"}
                </button>

                {linkError && <Feedback tone="error">{linkError}</Feedback>}
              </div>
            )}

            <button type="button" disabled={creatingLink || photos.some(photo => photo.busy)}
              className="min-h-11 self-start text-xs text-[var(--muted)] disabled:opacity-50" onClick={resetDraft}>ล้างแบบร่าง · Reset draft</button>
            <div className="mt-auto flex gap-2 pt-3">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="min-h-12 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-4 text-sm font-bold text-[var(--text)]"
                >
                  ย้อนกลับ · Back
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (step < 2) setStep(step + 1);
                  else {
                    setSimulatedReady(false);
                    resetOpening();
                    setMode("receive");
                  }
                }}
                className="min-h-12 flex-1 rounded-xl bg-[var(--action)] px-4 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
              >
                {step === 0 ? "เลือกของข้างใน · Contents" : step === 1 ? "ตั้งวันเปิด · Delivery" : "ทดลองเปิด · Preview opening"}
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col gap-4">
            {isLocked ? (
              <div className="flex flex-col items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--night)] p-4">
                <p className="inline-flex items-center gap-2 text-sm font-bold text-[var(--action)]">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  ยังไม่ถึงวันเปิด ({openDay || "2027-01-01"} ตามเวลาไทย) · Gift is locked
                </p>
                <p className="text-xs text-[var(--muted)]">
                  ของข้างในจะเปิดเมื่อถึงเวลา · Contents unlock at the scheduled time
                </p>
                <button
                  type="button"
                  onClick={() => setSimulatedReady(true)}
                  className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3.5 text-xs font-bold text-[var(--text)] hover:border-[var(--action)]"
                >
                  จำลองว่าถึงวันเปิดแล้ว · Preview unlocked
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
                {opening ? "กำลังเปิดกล่อง… · Opening…" : "เปิดของขวัญ · Open gift"}
              </button>
            ) : !fireworks && (
              <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--night)] p-4 [overflow-wrap:anywhere]">
                {skyName.trim() && (
                  <p className="text-lg font-bold text-[var(--firework-name)]">{skyName}</p>
                )}
                {wish.trim() && (
                  <p className="text-sm leading-relaxed text-[var(--firework-wish)]">{wish}</p>
                )}
                {senderName.trim() && <p className="text-sm text-[var(--muted)]">{senderName.trim()}</p>}
                <SongAttachment source={song?.value} />
                  <button
                    type="button"
                    onClick={() => { enablePremiumAudio(); setFireworks(true); }}
                    className="mt-1 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3 text-xs font-bold text-[var(--action)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    เล่นพลุปีใหม่ซ้ำ · Replay fireworks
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
