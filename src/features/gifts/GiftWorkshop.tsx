"use client";

import { ShareButton } from "@/components/ui/ShareButton";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Gift, Lock, Paperclip, Sparkles } from "lucide-react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { compressImageForUpload } from "@/lib/client/compressImage";
import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { useFireworksAudio } from "@/scenes/useFireworksAudio";

const FireworksStage = dynamic(() => import("@/scenes/FireworksStage"), { ssr: false });

type BoxShape = "square" | "wide";
type PaperColor = "cranberry" | "fir" | "cream";
type RibbonColor = "gold" | "ivory" | "red";

const PAPER_PALETTE: Record<PaperColor, { label: string; front: string; side: string; dot: string }> = {
  cranberry: {
    label: "แดงเบอร์รี",
    front: "linear-gradient(120deg,#c84c60,#9b2639 50%,#681626)",
    side: "linear-gradient(100deg,#681626,#4d0f1c)",
    dot: "#9b2639",
  },
  fir: {
    label: "เขียวสน",
    front: "linear-gradient(120deg,#447c5d,#26533c 50%,#173626)",
    side: "linear-gradient(100deg,#173626,#0f261a)",
    dot: "#2d6146",
  },
  cream: {
    label: "ครีม",
    front: "linear-gradient(120deg,#fff5e0,#ebd3a7 50%,#bfa070)",
    side: "linear-gradient(100deg,#bfa070,#94764c)",
    dot: "#ebd3a7",
  },
};

const RIBBON_PALETTE: Record<RibbonColor, { label: string; grad: string; dot: string }> = {
  gold: {
    label: "ทอง",
    grad: "linear-gradient(90deg,#b88635,#f2c572 25%,#ffe7ad 50%,#f2c572 75%,#b88635)",
    dot: "#f2c572",
  },
  ivory: {
    label: "งาช้าง",
    grad: "linear-gradient(90deg,#c9baa4,#fff1dc 25%,#ffffff 50%,#fff1dc 75%,#c9baa4)",
    dot: "#fff3de",
  },
  red: {
    label: "แดง",
    grad: "linear-gradient(90deg,#781224,#b8253b 25%,#e85b6d 50%,#b8253b 75%,#781224)",
    dot: "#c63148",
  },
};

export function GiftWorkshop() {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [mode, setMode] = useState<"create" | "receive">("create");
  const [shape, setShape] = useState<BoxShape>("square");
  const [paper, setPaper] = useState<PaperColor>("cranberry");
  const [ribbon, setRibbon] = useState<RibbonColor>("gold");
  const [skyName, setSkyName] = useState("");
  const [wish, setWish] = useState("");
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [photoStatus, setPhotoStatus] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [creatingLink, setCreatingLink] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [openDay, setOpenDay] = useState("");
  const [release, setRelease] = useState<"instant" | "scheduled">("instant");
  const [letterLink, setLetterLink] = useState("");
  const [globeLink, setGlobeLink] = useState("");
  const [linkError, setLinkError] = useState("");
  const savingLink = useRef(false);

  const [opened, setOpened] = useState(false);
  const [simulatedReady, setSimulatedReady] = useState(false);
  const [fireworksCue, setFireworksCue] = useState<{ text: string; tone: "greeting" | "name" | "wish" } | null>(null);
  const reducedMotion = useReducedMotion();
  const [fireworksStartedAt, setFireworksStartedAt] = useState(0);
  useFireworksAudio(fireworksCue ? fireworksStartedAt : null);
  const fireworksTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(fireworksTimer.current), []);


  const paperStyle = PAPER_PALETTE[paper];
  const ribbonStyle = RIBBON_PALETTE[ribbon];
  const isLocked = release === "scheduled" && Boolean(openDay) && !simulatedReady;

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setPhotoError("");
    setPhotoStatus("");
    if (!file) {
      setPhotoPath(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setPhotoError("กรุณาเลือกไฟล์รูปภาพเท่านั้น");
      return;
    }
    setPhotoStatus("กำลังย่อและแปลงรูปเป็น WebP…");
    const { file: compressed, originalBytes, compressedBytes, wasCompressed } =
      await compressImageForUpload(file);
    if (compressed.size > 5 * 1024 * 1024) {
      setPhotoStatus("");
      setPhotoError("รูปใหญ่เกิน 5 MB");
      return;
    }

    const form = new FormData();
    form.append("file", compressed);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "อัปโหลดไม่สำเร็จ");
      setPhotoPath(data.path);
      setPhotoStatus(
        wasCompressed
          ? `อัปโหลดแล้ว (ย่อจาก ${(originalBytes / 1024).toFixed(0)} KB → ${(compressedBytes / 1024).toFixed(0)} KB)`
          : `อัปโหลดแล้ว (${(compressedBytes / 1024).toFixed(0)} KB)`
      );
    } catch (err) {
      setPhotoStatus("");
      setPhotoError(err instanceof Error ? err.message : "อัปโหลดรูปไม่สำเร็จ");
    }
  }

  function attachmentToken(value: string, kind: "letters" | "globes") {
    if (!value.trim()) return null;
    const link = new URL(value.trim(), window.location.origin);
    const match = link.pathname.match(new RegExp(`^/${kind}/([A-Za-z0-9_-]{12,64})/?$`));
    if (link.origin !== window.location.origin || !match) throw new Error("ใช้ลิงก์จดหมายหรือลูกแก้วจากเว็บไซต์นี้");
    return match[1];
  }

  async function handleCreateShareLink() {
    if (savingLink.current) return;
    savingLink.current = true;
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
          photoPath,
          letterToken: attachmentToken(letterLink, "letters"),
          globeToken: attachmentToken(globeLink, "globes"),
          openDay: release === "scheduled" ? openDay || "2027-01-01" : null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && typeof data?.token === "string") {
        setShareUrl(`${window.location.origin}/gifts/${data.token}`);
      } else {
        setLinkError(data?.error || (res.status === 429 ? "ส่งคำขอถี่เกินไป กรุณาลองใหม่ภายหลัง" : `สร้างลิงก์ไม่สำเร็จ (${res.status}) กรุณาลองใหม่`));
      }
    } catch (error) {
      setLinkError(error instanceof Error && !(error instanceof TypeError) ? error.message : "สร้างลิงก์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      savingLink.current = false;
      setCreatingLink(false);
    }
  }

  function dismissFireworks() {
    window.clearTimeout(fireworksTimer.current);
    setFireworksCue(null);
    if (mode === "receive") setOpened(true);
  }

  function playFireworksSequence(onDone?: () => void) {
    window.clearTimeout(fireworksTimer.current);
    const cues: Array<{ text: string; tone: "greeting" | "name" | "wish" }> = [
      { text: "Happy New Year", tone: "greeting" },
    ];
    if (skyName.trim()) cues.push({ text: skyName.trim(), tone: "name" });
    if (wish.trim()) cues.push({ text: wish.trim(), tone: "wish" });

    setFireworksStartedAt(Date.now());
    let idx = 0;
    function next() {
      if (idx >= cues.length) {
        setFireworksCue(null);
        onDone?.();
        return;
      }
      setFireworksCue(cues[idx++]);
      fireworksTimer.current = window.setTimeout(next, reducedMotion ? 1900 : 1400);
    }
    next();
  }

  function handleOpenGift() {
    if (isLocked) return;
    if (skyName.trim() || wish.trim()) {
      playFireworksSequence(() => setOpened(true));
    } else {
      setOpened(true);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)] lg:px-8">
      {/* 2.5D Photorealistic Stage */}
      <section
        aria-label="ภาพตัวอย่างกล่องของขวัญ"
        className="relative flex min-h-[340px] flex-col items-center justify-end overflow-hidden rounded-2xl border border-[var(--border)] bg-cover bg-bottom pb-12 pt-20 shadow-2xl sm:min-h-[460px]"
        style={{ backgroundImage: "url(/assets/ui/gift-stage.webp)" }}
      >
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0c1e1955] via-transparent to-[#0c1e19b8]"
          aria-hidden="true"
        />

        <p
          lang="en"
          className="font-display absolute left-5 top-4 z-10 text-3xl font-bold leading-[0.88] text-[var(--text)] drop-shadow-[0_4px_16px_rgba(7,25,21,0.85)] sm:text-5xl"
        >
          Christmas
          <br />
          <span className="text-[var(--action)]">in Bangkok</span>
        </p>

        {/* Sculpted 2.5D Box */}
        <div className="relative z-10 flex flex-col items-center">
          {/* Lid */}
          <div
            className={`relative z-20 flex transition-all duration-500 ${
              opened ? "-translate-x-5 -translate-y-12 -rotate-12 opacity-80" : ""
            }`}
            style={{
              width: shape === "wide" ? "268px" : "212px",
              height: "44px",
            }}
          >
            <div
              className="relative h-full flex-1 overflow-hidden rounded-l-md shadow-lg"
              style={{ background: paperStyle.front }}
            >
              <div
                className="absolute inset-y-0 left-1/2 w-10 -translate-x-1/2"
                style={{ background: ribbonStyle.grad }}
              />
            </div>
            <div
              className="relative h-full w-10 origin-left -skew-y-12 overflow-hidden rounded-r-md"
              style={{ background: paperStyle.side }}
            >
              <div
                className="absolute inset-y-0 left-3 w-3.5 opacity-80"
                style={{ background: ribbonStyle.grad }}
              />
            </div>
          </div>

          {/* Body */}
          <div
            className="relative -mt-1 flex shadow-[0_24px_32px_rgba(4,10,8,0.75)]"
            style={{
              width: shape === "wide" ? "256px" : "200px",
              height: shape === "wide" ? "112px" : "152px",
            }}
          >
            <div
              className="relative h-full flex-1 overflow-hidden rounded-bl-md"
              style={{ background: paperStyle.front }}
            >
              <div
                className="absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 shadow-md"
                style={{ background: ribbonStyle.grad }}
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-black/45 to-transparent" />
            </div>
            <div
              className="relative h-full w-9 origin-left -skew-y-12 overflow-hidden rounded-br-md"
              style={{ background: paperStyle.side }}
            >
              <div
                className="absolute inset-y-0 left-3 w-3 opacity-80"
                style={{ background: ribbonStyle.grad }}
              />
            </div>
          </div>
        </div>

        <span className="absolute bottom-3 left-4 z-10 rounded-full border border-white/20 bg-[var(--night)]/85 px-3 py-1 text-xs text-[var(--muted)] backdrop-blur-xs">
          {mode === "receive" ? "กล่องที่ได้รับ" : "ตัวอย่างกล่อง 2.5D"}
        </span>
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
              setOpened(false);
            }}
            className="rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3 py-1.5 text-xs font-bold text-[var(--action)] hover:border-[var(--action)]"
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
                  <legend className="mb-2 text-xs font-bold text-[var(--muted)]">สีกระดาษ</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(PAPER_PALETTE) as PaperColor[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPaper(key)}
                        aria-pressed={paper === key}
                        className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold ${
                          paper === key
                            ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                            : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-white/50"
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
                        className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold ${
                          ribbon === key
                            ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                            : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-white/50"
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
                  <span>ชื่อบนฟ้า (ประกายชมพู · เว้นว่างได้)</span>
                  <input
                    type="text"
                    maxLength={40}
                    value={skyName}
                    onChange={(e) => setSkyName(e.target.value)}
                    placeholder="ชื่อคนที่อยากให้เห็นบนฟ้า"
                    className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal text-[var(--text)]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span>คำอวยพร (ประกายทอง · เว้นว่างได้)</span>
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
                  <span className="inline-flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 text-[var(--action)]" aria-hidden="true" />
                    แนบรูป (ย่อขนาดเป็น WebP ให้อัตโนมัติ)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] p-2 text-xs text-[var(--muted)]"
                  />
                  {photoStatus && (
                    <span className="text-[11px] font-normal text-[var(--success)]">
                      {photoStatus}
                    </span>
                  )}
                  {photoError && (
                    <span role="alert" className="text-xs font-semibold text-[var(--error)]">
                      {photoError}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  ลิงก์จดหมายซานต้าที่ต้องการแนบ
                  <input type="url" value={letterLink} onChange={(event) => setLetterLink(event.target.value)}
                    className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3" />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold">
                  ลิงก์ลูกแก้วหิมะที่ต้องการแนบ
                  <input type="url" value={globeLink} onChange={(event) => setGlobeLink(event.target.value)}
                    className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3" />
                </label>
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

                {(skyName.trim() || wish.trim()) && (
                  <button
                    type="button"
                    onClick={() => playFireworksSequence()}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--action)]/70 bg-[var(--raised)] text-xs font-bold text-[var(--action)]"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    ดูตัวอย่างพลุข้อความส่วนตัว
                  </button>
                )}

                <button
                  type="button"
                  disabled={creatingLink}
                  onClick={handleCreateShareLink}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--raised)] text-xs font-bold text-[var(--text)] hover:border-[var(--action)]"
                >
                  {creatingLink ? "กำลังสร้างลิงก์…" : "สร้างลิงก์จริงส่งให้เพื่อน (Supabase)"}
                </button>

                {linkError && <p role="alert" className="text-sm text-[var(--text)]">{linkError}</p>}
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
                    setOpened(false);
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
                  ของข้างในและพลุข้อความจะปลดล็อกเมื่อเซิร์ฟเวอร์ยืนยันว่าถึงกำหนดเวลาแล้ว
                </p>
                <button
                  type="button"
                  onClick={() => setSimulatedReady(true)}
                  className="min-h-10 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3.5 text-xs font-bold text-[var(--text)] hover:border-[var(--action)]"
                >
                  จำลองว่าถึงวันเปิดแล้ว
                </button>
              </div>
            ) : !opened ? (
              <button
                type="button"
                onClick={handleOpenGift}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--action)] text-base font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
              >
                <Gift className="h-5 w-5" aria-hidden="true" />
                เปิดของขวัญ
              </button>
            ) : (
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
                {letterLink.trim() && (
                  <p className="rounded-lg bg-[var(--panel)] p-2.5 text-xs text-[var(--muted)]">
                    ✉ แนบจดหมายซานต้าจากลิงก์ที่ระบุ
                  </p>
                )}
                {globeLink.trim() && (
                  <p className="rounded-lg bg-[var(--panel)] p-2.5 text-xs text-[var(--muted)]">
                    ❄ แนบลูกแก้วหิมะที่ระลึก
                  </p>
                )}
                {(skyName.trim() || wish.trim()) && (
                  <button
                    type="button"
                    onClick={() => playFireworksSequence()}
                    className="mt-1 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-3 text-xs font-bold text-[var(--action)]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    เล่นพลุข้อความซ้ำ
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Personalized Fireworks Overlay */}
      {fireworksCue && (
        <ModalDialog
          aria-label="พลุข้อความส่วนตัว"
          onDismiss={dismissFireworks}
          className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-[#081512eb] p-6 text-center backdrop:bg-black/60 open:flex open:flex-col open:items-center open:justify-center"
        >
          {!reducedMotion && (
            <FireworksStage startedAt={fireworksStartedAt} accent={fireworksCue.tone === "name" ? "#ff91b3" : "#ffc775"} />
          )}
          <p
            className={`relative font-display text-4xl font-bold sm:text-6xl ${
              fireworksCue.tone === "name"
                ? "text-[var(--firework-name)] drop-shadow-[0_0_24px_rgba(255,145,179,0.75)]"
                : "text-[var(--firework-wish)] drop-shadow-[0_0_24px_rgba(255,199,117,0.75)]"
            }`}
          >
            {fireworksCue.text}
          </p>
          <button
            type="button"
            onClick={dismissFireworks}
            className="relative mt-8 min-h-11 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-5 text-xs font-bold text-[var(--text)]"
          >
            ข้ามไปดูของข้างใน
          </button>
        </ModalDialog>
      )}
    </div>
  );
}
