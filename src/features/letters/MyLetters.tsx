"use client";

import { useFestivalPhase } from "@/components/ui/FestivalRetention";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Feedback, LoadingSpinner } from "@/components/ui/FestivalControls";
import { updateWorkshopReceipt } from "@/lib/client/workshopDraft";
import { ShareButton } from "@/components/ui/ShareButton";
import { forgetGiftItem, rememberGiftItem } from "@/features/gifts/giftLibrary";
import { LetterReader } from "./LetterReader";
import { LetterWorkshop } from "./LetterWorkshop";
import type { OwnedLetter, OwnedLetterSummary } from "./letterOwned";

const visibilities: Record<string, string> = {
  link: "ผ่านลิงก์ · Link", gift_only: "เฉพาะของขวัญ · Gift only",
  private: "ส่วนตัว · Private", public: "สาธารณะ · Public",
};
const unavailable = "โหลดข้อมูลไม่ได้ กรุณาลองใหม่ · Could not load. Try again.";
const thaiDate = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" });

export function MyLetters() {
  const [list, setList] = useState<{ letters: OwnedLetterSummary[]; more: boolean } | null>(null);
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState("");
  const [letter, setLetter] = useState<OwnedLetter | null>(null);
  const [editRequested, setEditing] = useState(false);
  const canEdit = useFestivalPhase() === "active";
  const editing = canEdit && editRequested;
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const deleteKey = useRef(new Map<string, string>());
  const deleteLock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const query: Record<string, string> = selected ? { token: selected } : { page: String(page) };
    fetch("/api/letters/owned?" + new URLSearchParams(query), { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) throw new Error(data.error || unavailable);
        if (selected) setLetter(data.letter);
        else setList(data);
      }).catch(problem => { if (!controller.signal.aborted) setError(problem.message || unavailable); });
    return () => controller.abort();
  }, [selected, page, version]);

  function show(token: string) {
    setError("");
    setNotice("");
    setLetter(null);
    setEditing(false);
    setConfirm(false);
    setList(null);
    setSelected(token);
  }

  async function remove() {
    if (!letter || deleteLock.current) return;
    deleteLock.current = true;
    const { token } = letter;
    const key = deleteKey.current.get(token) ?? crypto.randomUUID();
    deleteKey.current.set(token, key);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/letters/owned", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action: "delete", idempotencyKey: key }),
      });
      if (!response.ok) throw new Error((await response.json()).error || unavailable);
      forgetGiftItem("letters", token);
      updateWorkshopReceipt("letter", token);
      deleteKey.current.delete(token);
      show("");
      setPage(0);
      setNotice("ลบจดหมายแล้ว · Letter deleted");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : unavailable);
    } finally {
      deleteLock.current = false;
      setBusy(false);
    }
  }

  const photos = letter ? [letter.photoPath, letter.secondPhotoPath].flatMap((path, index) => path ?
    ["/api/letters/photo?" + new URLSearchParams({ owner: letter.token, slot: String(index + 1) })] : []) : [];
  if (editing && letter) return <>
    <button type="button" className="mx-auto mt-4 min-h-11 text-[var(--action)]"
      onClick={() => { if (window.confirm("กลับไปอ่านจดหมาย? แบบร่างจะอยู่ในแท็บนี้ · Return to letter? Your draft stays in this tab.")) setEditing(false); }}>
      กลับไปอ่าน · Back to letter
    </button>
    <LetterWorkshop key={letter.token} initial={letter} onSaved={() => {
      setEditing(false);
      setLetter(null);
      setNotice("บันทึกการแก้ไขแล้ว · Changes saved");
      setVersion(value => value + 1);
    }} />
  </>;

  return <main className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-8">
    <div>
      <h1 className="text-3xl font-bold text-[var(--action)]">จดหมายของฉัน · My Letters</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">สิทธิ์แก้ไขอยู่ในเบราว์เซอร์นี้ หากล้างข้อมูลเว็บไซต์หรือคุกกี้หมดอายุ จะเสียสิทธิ์เข้าจัดการ · Clearing site data or losing this browser cookie removes your editing access.</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <Link href="/letters/new" className="festival-button festival-button-primary min-h-11">เขียนจดหมาย · Write a letter</Link>
      {selected && <button type="button" disabled={busy} onClick={() => show("")} className="festival-button festival-button-secondary min-h-11">กลับไปรายการ · Back to list</button>}
    </div>
    {notice && <Feedback tone="success">{notice}</Feedback>}
    {error && <div>
      <Feedback tone="error">{error}</Feedback>
      {!busy && <button type="button" onClick={() => { setError(""); setVersion(value => value + 1); }} className="min-h-11 text-[var(--action)]">ลองใหม่ · Retry loading</button>}
    </div>}
    {!error && (selected ? !letter : !list) && <div role="status" className="flex items-center gap-2"><LoadingSpinner /> กำลังโหลด · Loading</div>}
    {!selected && list && <>
      {list.letters.length === 0 && <p className="rounded-xl border border-[var(--border)] p-5">ยังไม่มีจดหมายในเบราว์เซอร์นี้ · No letters in this browser</p>}
      <ul className="grid gap-2">
        {list.letters.map(item => <li key={item.token}>
          <button type="button" onClick={() => show(item.token)} className="flex min-h-14 w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2 text-left">
            <span className="break-all font-semibold">{item.recipient || "จดหมายซานต้า · Santa Letter"}</span>
            <span className="text-sm text-[var(--muted)]">{visibilities[item.visibility]} · {thaiDate.format(new Date(item.created))}</span>
          </button>
        </li>)}
      </ul>
      {(page > 0 || list.more) && <div className="flex gap-2">
        <button type="button" className="festival-button festival-button-secondary min-h-11" disabled={page === 0}
          onClick={() => { setList(null); setPage(page - 1); }}>ก่อนหน้า · Previous</button>
        <button type="button" className="festival-button festival-button-secondary min-h-11" disabled={!list.more}
          onClick={() => { setList(null); setPage(page + 1); }}>ถัดไป · Next</button>
      </div>}
    </>}
    {letter && <>
      <p className="text-sm text-[var(--muted)]">{visibilities[letter.visibility]}</p>
      <LetterReader key={letter.token} {...letter} photoUrls={photos} preview live />
      <div className="flex flex-wrap gap-2">
        {canEdit && <button type="button" disabled={busy} onClick={() => setEditing(true)} className="festival-button festival-button-primary min-h-11">แก้ไข · Edit</button>}
        {(letter.visibility === "link" || letter.visibility === "public") && <ShareButton title="จดหมายซานต้า" url={"/letters/" + letter.token} />}
        {canEdit && letter.visibility !== "private" && <Link href="/gifts/new" onClick={() => rememberGiftItem("letters", letter.token, letter.recipientName || letter.message)}
          className="festival-button festival-button-secondary min-h-11">ใส่ในของขวัญ · Attach to gift</Link>}
        <button type="button" disabled={busy} onClick={() => setConfirm(true)} className="festival-button festival-button-secondary min-h-11">ลบจดหมาย · Delete letter</button>
      </div>
      {confirm && <section aria-label="ยืนยันลบ · Confirm deletion" className="rounded-xl border border-[var(--border)] p-4">
        <p>ลบบันทึกจดหมายและหยุดแสดงในลิงก์และของขวัญเดิม · Remove this letter from existing links and gifts?</p>
        <button type="button" disabled={busy} onClick={() => void remove()} className="festival-button festival-button-primary mr-2 mt-3 min-h-11">
          {busy ? "กำลังลบ · Deleting…" : "ยืนยันลบ · Confirm delete"}
        </button>
        <button type="button" disabled={busy} onClick={() => setConfirm(false)} className="festival-button festival-button-secondary mt-3 min-h-11">ยกเลิก · Cancel</button>
      </section>}
    </>}
  </main>;
}
