"use client";

import { useFestivalPhase } from "@/components/ui/FestivalRetention";

import { useState } from "react";

const reportReasons = [
  { id: "spam", label: "สแปมหรือลิงก์น่าสงสัย" },
  { id: "abuse", label: "ข้อความไม่เหมาะสม" },
  { id: "privacy", label: "เปิดเผยข้อมูลส่วนตัว" },
  { id: "other", label: "อื่น ๆ" },
] as const;

export function WishReport({ wishId }: { wishId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState("");
  const [done, setDone] = useState(false);
  const canReport = useFestivalPhase() === "active";
  if (!canReport) return null;

  async function sendReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !reason) return;
    setSending(true);
    setResult("");
    try {
      const response = await fetch("/api/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "report", wishId, reason }),
        signal: AbortSignal.timeout(15000),
      });
      const data = await response.json();
      if (response.ok || response.status === 409 || response.status === 404) {
        setDone(true);
        setOpen(false);
      }
      setResult(response.ok ? "ส่งรายงานให้ผู้ดูแลแล้ว" : data.error ?? "ส่งรายงานไม่สำเร็จ กรุณาลองใหม่");
    } catch {
      setResult("ส่งรายงานไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mt-1 text-xs">
      {!done && !open && (
        <button type="button" onClick={() => setOpen(true)} className="min-h-11 text-[var(--muted)] underline">
          รายงานคำอวยพร
        </button>
      )}
      {open && (
        <form onSubmit={sendReport} className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <label className="flex flex-wrap items-center gap-2">
            เหตุผลในการรายงาน
            <select required value={reason} onChange={event => setReason(event.target.value)} disabled={sending}
              className="min-h-10 rounded-lg border border-[var(--border)] bg-[var(--night)] px-2">
              <option value="">เลือกเหตุผล</option>
              {reportReasons.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>
          <button type="submit" disabled={sending || !reason} className="min-h-11 font-semibold text-[var(--action)] disabled:opacity-50">
            {sending ? "กำลังส่ง…" : "ส่งรายงาน"}
          </button>
          <button type="button" disabled={sending} onClick={() => { setOpen(false); setResult(""); }} className="min-h-11 text-[var(--muted)]">
            ยกเลิก
          </button>
        </form>
      )}
      {result && <p role="status" className={done ? "text-[var(--muted)]" : "text-[var(--error)]"}>{result}</p>}
    </div>
  );
}
