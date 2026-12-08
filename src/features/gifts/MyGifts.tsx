"use client";

import { useFestivalPhase } from "@/components/ui/FestivalRetention";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Feedback, LoadingSpinner } from "@/components/ui/FestivalControls";
import { updateWorkshopReceipt } from "@/lib/client/workshopDraft";
import { ShareButton } from "@/components/ui/ShareButton";
import { GiftWorkshop } from "./GiftWorkshop";
import type { GiftOwned, GiftSummary } from "./giftOwned";
import { giftRequest } from "./giftRequest";

const unavailable = "เปิดข้อมูลไม่ได้ · Could not load your gifts";

export function MyGifts({ initialToken = "", initialEditing = false }: { initialToken?: string; initialEditing?: boolean }) {
  const router = useRouter();
  const [list, setList] = useState<{ gifts: GiftSummary[]; more: boolean } | null>(null);
  const [gift, setGift] = useState<GiftOwned | null>(null);
  const [selected, setSelected] = useState(initialToken);
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const canEdit = useFestivalPhase() === "active";
  const editing = canEdit && initialEditing;
  const pending = useRef<{ token: string; revision: number; key: string } | null>(null);
  const lock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(selected ? [["token",selected]] : [["page",String(page)]]);
    void fetch("/api/gifts?" + params,{cache:"no-store",signal:controller.signal}).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || unavailable);
      if (!controller.signal.aborted) {
        if (selected) setGift(data.gift);
        else setList(data);
      }
    }).catch(problem => { if (!controller.signal.aborted) setError(problem.message || unavailable); });
    return () => controller.abort();
  },[selected,page,version]);

  function show(token: string) {
    setSelected(token); setList(null); setGift(null); setError(""); setNotice(""); setConfirm(false);
  }

  async function remove() {
    if (!gift || lock.current) return;
    lock.current = true;
    setDeleting(true);
    setError("");
    const token = gift.share_token;
    const revision = gift.revision;
    const key = pending.current?.token === token && pending.current.revision === revision ? pending.current.key : crypto.randomUUID();
    pending.current = {token,revision,key};
    try {
      const response = await giftRequest("/api/gifts", {
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"delete",token,revision,idempotencyKey:key}),
      });
      if (!response.ok) throw new Error((await response.json()).error || unavailable);
      pending.current = null;
      updateWorkshopReceipt("gift", token);
      if (initialToken) router.replace("/gifts/mine");
      else show("");
      setPage(0);
      setNotice("ลบของขวัญแล้ว · Gift deleted");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : unavailable);
    } finally {
      lock.current = false;
      setDeleting(false);
    }
  }

  return <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 sm:px-8">
    <h1 className="text-2xl font-bold text-[var(--action)]">ของขวัญของฉัน · My Gifts</h1>
    <p className="text-sm text-[var(--muted)]">สิทธิ์จัดการอยู่ในเบราว์เซอร์นี้ การล้างคุกกี้จะทำให้เสียสิทธิ์ · Clearing this browser’s site data removes your editing access.</p>
    <div className="flex flex-wrap gap-2">
      <Link href="/gifts/new" className="festival-button festival-button-primary min-h-11">สร้างของขวัญ · Create</Link>
      {selected && <button type="button" disabled={deleting} onClick={() => { if (initialToken) router.replace("/gifts/mine"); else show(""); }}
        className="festival-button festival-button-secondary min-h-11">กลับไปรายการ · Back to list</button>}
    </div>
    {notice && <Feedback tone="success">{notice}</Feedback>}
    {error && <div><Feedback tone="error">{error}</Feedback>
      <button type="button" className="min-h-11 text-[var(--action)]" onClick={() => { setError(""); setVersion(v => v+1); }}>
        โหลดใหม่ · Retry
      </button>
    </div>}
    {!error && (selected ? !gift : !list) && <p role="status" className="flex gap-2"><LoadingSpinner /> กำลังโหลด · Loading…</p>}
    {!selected && list && <>
      {list.gifts.length === 0 && <p className="rounded-xl border border-[var(--border)] p-5">ยังไม่มีของขวัญในเบราว์เซอร์นี้ · No gifts in this browser</p>}
      <ul className="grid gap-2">
        {list.gifts.map(item => <li key={item.share_token}>
          <button type="button" onClick={() => show(item.share_token)}
            className="flex min-h-12 w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2 text-left">
            <span className="break-all font-semibold">{item.sky_name || "กล่องของขวัญ · Gift"}</span>
            <span className="text-sm text-[var(--muted)]">{item.visibility === "private" ? "ส่วนตัว · Private" : "ผ่านลิงก์ · Link"}{item.open_day && " · " + item.open_day}</span>
          </button>
        </li>)}
      </ul>
      {(page > 0 || list.more) && <div className="flex flex-wrap gap-2">
        <button type="button" className="festival-button festival-button-secondary min-h-11" disabled={page === 0}
          onClick={() => { setList(null); setPage(page-1); }}>ก่อนหน้า · Previous</button>
        <button type="button" className="festival-button festival-button-secondary min-h-11" disabled={!list.more}
          onClick={() => { setList(null); setPage(page+1); }}>ถัดไป · Next</button>
      </div>}
    </>}
    {gift && !editing && <section className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4">
      <h2 className="break-words text-xl font-semibold">{gift.sky_name || "กล่องของขวัญ · Gift"}</h2>
      <p className="text-sm text-[var(--muted)]">{gift.open_day ? "เปิดตามเวลาไทย · " + gift.open_day : "เปิดได้ทันที · Open anytime"}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={"/gifts/" + gift.share_token} className="festival-button festival-button-primary min-h-11">ดูของขวัญ · View</Link>
        {canEdit && <Link href={"/gifts/mine?edit=" + gift.share_token} className="festival-button festival-button-secondary min-h-11">แก้ไข · Edit</Link>}
        {gift.visibility === "link" && <ShareButton url={"/gifts/" + gift.share_token} title="กล่องของขวัญ · Christmas gift" />}
        <button type="button" className="festival-button festival-button-secondary min-h-11" onClick={() => setConfirm(true)}>ลบ · Delete</button>
      </div>
      {confirm && <div className="space-y-2 rounded-lg border border-[var(--border)] p-3">
        <p>ปิดลิงก์และหยุดแสดงของขวัญนี้ · Remove this gift and close its link?</p>
        <button type="button" disabled={deleting} className="festival-button festival-button-primary mr-2 min-h-11"
          onClick={() => void remove()}>ยืนยันลบ · Confirm delete</button>
        <button type="button" disabled={deleting} className="festival-button festival-button-secondary min-h-11"
          onClick={() => setConfirm(false)}>ยกเลิก · Cancel</button>
      </div>}
    </section>}
    {gift && editing && <>
      <Link href={"/gifts/mine?gift=" + gift.share_token} className="festival-button festival-button-secondary min-h-11">กลับไปดู · Back to gift</Link>
      <GiftWorkshop key={gift.share_token + ":" + gift.revision} initial={gift} onSaved={() => {
        router.replace("/gifts/mine?gift=" + gift.share_token);
      }} />
    </>}
  </main>;
}
