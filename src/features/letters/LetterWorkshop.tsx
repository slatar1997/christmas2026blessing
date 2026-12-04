"use client";

import { ShareButton } from "@/components/ui/ShareButton";

import { useState } from "react";
import Image from "next/image";
import { MailOpen, Paperclip, Send } from "lucide-react";
import { compressImageForUpload } from "@/lib/client/compressImage";

const PAPER_STYLES = [
  { id: "cream", label: "ครีมอบอุ่น", bg: "bg-[#fff3de] text-[#30221b] border-[#dfc9a4]" },
  { id: "parchment", label: "กระดาษวินเทจ", bg: "bg-[#f6e5c6] text-[#352315] border-[#cfb082]" },
  { id: "snow", label: "ขาวหิมะ", bg: "bg-[#f8faf9] text-[#1c2b26] border-[#c8d6cf]" },
] as const;

const ENVELOPE_STYLES = [
  { id: "cranberry", label: "แดงเบอร์รี", bg: "from-[#b43147] to-[#7d1b2c]", flap: "bg-[#c84358]" },
  { id: "fir", label: "เขียวสน", bg: "from-[#2c5c43] to-[#173626]", flap: "bg-[#397355]" },
  { id: "gold", label: "ทองแชมเปญ", bg: "from-[#d4a553] to-[#9b7028]", flap: "bg-[#e5ba6a]" },
] as const;

export function LetterWorkshop() {
  const [mobileView, setMobileView] = useState<"write" | "preview">("write");
  const [paper, setPaper] = useState<(typeof PAPER_STYLES)[number]["id"]>("cream");
  const [envelope, setEnvelope] = useState<(typeof ENVELOPE_STYLES)[number]["id"]>("cranberry");
  const [sender, setSender] = useState("");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("ขอให้คริสต์มาสปีนี้อบอุ่น และขอให้ปี 2027 มีเรื่องดี ๆ ให้ยิ้มได้ทุกวันนะ");
  const [visibility, setVisibility] = useState<"link" | "public" | "gift_only">("link");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [photoInfo, setPhotoInfo] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [isOpen, setIsOpen] = useState(true);
  const [saving, setSaving] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  const paperStyle = PAPER_STYLES.find((p) => p.id === paper) ?? PAPER_STYLES[0];
  const envStyle = ENVELOPE_STYLES.find((e) => e.id === envelope) ?? ENVELOPE_STYLES[0];

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setPhotoError("");
    setPhotoInfo("");
    if (!file) {
      setPhotoUrl("");
      setPhotoPath(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setPhotoError("กรุณาเลือกไฟล์รูปภาพเท่านั้น");
      return;
    }
    const { file: compressed, originalBytes, compressedBytes, wasCompressed } =
      await compressImageForUpload(file);
    if (compressed.size > 5 * 1024 * 1024) {
      setPhotoError("รูปใหญ่เกินขนาดที่กำหนด (ไม่เกิน 5 MB)");
      return;
    }
    setPhotoUrl(URL.createObjectURL(compressed));
    setPhotoInfo(
      wasCompressed
        ? `ย่อขนาดแล้ว ${(originalBytes / 1024).toFixed(0)} KB → ${(compressedBytes / 1024).toFixed(0)} KB (กำลังอัปโหลด…)`
        : "กำลังอัปโหลดรูป…"
    );

    const form = new FormData();
    form.append("file", compressed);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (res.ok && data.path) {
        setPhotoPath(data.path);
        setPhotoInfo(
          wasCompressed
            ? `อัปโหลดแล้ว (ย่อจาก ${(originalBytes / 1024).toFixed(0)} KB → ${(compressedBytes / 1024).toFixed(0)} KB)`
            : `อัปโหลดแล้ว (${(compressedBytes / 1024).toFixed(0)} KB)`
        );
      } else {
        setPhotoInfo("แสดงตัวอย่างในเครื่อง (ยังไม่เชื่อมต่อเซิร์ฟเวอร์อัปโหลด)");
      }
    } catch {
      setPhotoInfo("แสดงตัวอย่างในเครื่อง (ออฟไลน์)");
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || saving) return;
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
          photoPath,
          visibility,
        }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        const url = `${window.location.origin}/letters/${data.token}`;
        setShareUrl(url);
        setSavedNotice("สร้างลิงก์จดหมายซานต้าเรียบร้อย! ส่งให้เพื่อนเปิดอ่านได้เลย");
      } else {
        setSavedNotice(data.error || "บันทึกจดหมายไม่สำเร็จ");
      }
    } catch {
      setSavedNotice("ออฟไลน์อยู่ — สามารถดูตัวอย่างจดหมายบนเครื่องได้");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)] lg:px-8">
      {/* Live Envelope & Paper Stage */}
      <div role="group" aria-label="มุมมองจดหมาย" className="flex gap-2 lg:hidden">
        <button type="button" aria-pressed={mobileView === "write"} onClick={() => setMobileView("write")} className="min-h-11 rounded border px-4">เขียน</button>
        <button type="button" aria-pressed={mobileView === "preview"} onClick={() => setMobileView("preview")} className="min-h-11 rounded border px-4">ดูตัวอย่าง</button>
      </div>
      <section className={`${mobileView === "preview" ? "flex" : "hidden lg:flex"} min-w-0 flex-col items-center justify-center gap-6 rounded-2xl border border-[var(--border)] bg-[radial-gradient(ellipse_at_top,#1f3f31,#10251f_75%)] p-6 shadow-2xl`}>
        <div className="relative w-full max-w-xs">
          <div
            className={`relative aspect-[1.6/1] w-full overflow-hidden rounded-xl bg-gradient-to-br ${envStyle.bg} shadow-2xl`}
          >
            <div
              className={`absolute inset-x-0 top-0 h-[62%] origin-top transition-transform duration-300 ${envStyle.flap} ${
                isOpen ? "scale-y-0 opacity-40" : "scale-y-100 opacity-100"
              }`}
              style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="rounded-full border border-[#fff3de66] bg-[#10251f66] px-3 py-1 text-xs font-bold text-[#fff3de]">
                ✦ Santa Post 2027
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--raised)] px-4 text-sm font-bold text-[var(--action)] hover:border-[var(--action)]"
        >
          <MailOpen className="h-4 w-4" aria-hidden="true" />
          <span>{isOpen ? "พับซองกลับ" : "เปิดซองดูจดหมาย"}</span>
        </button>

        {isOpen && (
          <article
            className={`w-full max-w-xl rounded-2xl border p-6 shadow-xl transition-all ${paperStyle.bg}`}
          >
            <p className="font-display text-2xl font-bold text-[#9b2639]">
              Dear {recipient.trim() || "คนพิเศษ"},
            </p>
            <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed">
              {message.trim() || "เขียนข้อความอวยพรของคุณที่นี่…"}
            </p>
            {photoUrl && (
              <div className="mt-4 overflow-hidden rounded-xl border border-black/15">
                <Image
                  src={photoUrl}
                  alt="รูปภาพแนบในจดหมาย"
                  width={0}
                  height={0}
                  unoptimized
                  className="h-auto max-h-64 w-full object-cover"
                />
              </div>
            )}
            <p className="mt-5 text-right text-sm font-bold opacity-80">
              ด้วยรักและปรารถนาดี · {sender.trim() || "จากเพื่อนคนหนึ่ง"}
            </p>
          </article>
        )}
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
                className={`min-h-10 rounded-xl border px-2 text-xs font-semibold transition ${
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
                className={`min-h-10 rounded-xl border px-2 text-xs font-semibold transition ${
                  envelope === env.id
                    ? "border-[var(--action)] bg-[#2a4a3b] text-[var(--action)]"
                    : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                }`}
              >
                {env.label}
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

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5">
            <Paperclip className="h-3.5 w-3.5 text-[var(--action)]" aria-hidden="true" />
            แนบรูป (ไม่บังคับ · ไม่เกิน 5 MB)
          </span>
          <input
            type="file"
            accept="image/*"
            onChange={handlePhoto}
            className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] p-2 text-xs text-[var(--muted)]"
          />
          {photoInfo && (
            <span className="text-[11px] font-normal text-[var(--success)]">
              {photoInfo}
            </span>
          )}
          {photoError && (
            <span role="alert" className="text-xs font-semibold text-[var(--error)]">
              {photoError}
            </span>
          )}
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
                className={`min-h-10 rounded-xl border px-2 text-xs font-semibold transition ${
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
          disabled={saving}
          className="mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--action)] text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)] disabled:opacity-60"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "กำลังบันทึก…" : "บันทึกและสร้างลิงก์จดหมาย"}</span>
        </button>

        {shareUrl && <ShareButton title="จดหมายซานต้า" url={shareUrl} />}

        {savedNotice && (
          <p role="status" className="rounded-xl border border-[var(--success)]/40 bg-[var(--night)] p-3 text-xs font-semibold text-[var(--success)]">
            {savedNotice}
          </p>
        )}
      </form>
    </div>
  );
}
