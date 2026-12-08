"use client";

import { useFestivalPhase } from "@/components/ui/FestivalRetention";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Feedback } from "@/components/ui/FestivalControls";
import { updateWorkshopReceipt } from "@/lib/client/workshopDraft";
import { ShareButton } from "@/components/ui/ShareButton";
import { forgetGiftItem, rememberGiftItem } from "@/features/gifts/giftLibrary";
import { readGlobeAppearance, readGlobeBase, type GlobeVisibility } from "./globeLayout";
import { globeWrite } from "./globeRequest";
import { SnowGlobeWorkshop } from "./SnowGlobeWorkshop";

type GlobeSummary = { share_token: string; message: string | null; base_style: string; visibility: GlobeVisibility };
type Globe = GlobeSummary & { objects_json: unknown };
const failed = "เปิดข้อมูลไม่ได้ · Could not load your globes";

export function MySnowGlobes() {
  const [list, setList] = useState<{ globes: GlobeSummary[]; more: boolean } | null>(null);
  const [selected, setSelected] = useState("");
  const [globe, setGlobe] = useState<Globe | null>(null);
  const [version, setVersion] = useState(0);
  const [page, setPage] = useState(0);
  const [editRequested, setEditing] = useState(false);
  const canEdit = useFestivalPhase() === "active";
  const editing = canEdit && editRequested;
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const deleteAttempt = useRef<{ token: string; key: string } | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(selected ? { token: selected } : { page: String(page) });
    void fetch("/api/globes?" + params, { cache: "no-store", signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || failed);
        if (!controller.signal.aborted) {
          if (selected) setGlobe(data.globe);
          else setList(data);
        }
      }).catch(problem => { if (!controller.signal.aborted) setError(problem.message || failed); });
    return () => controller.abort();
  }, [selected, version, page]);

  function choose(token: string) {
    setError(""); setSelected(token); setList(null); setGlobe(null); setConfirm(false); setEditing(false);
  }

  async function remove() {
    if (!globe || busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    const token = globe.share_token;
    const key = deleteAttempt.current?.token === token ? deleteAttempt.current.key : crypto.randomUUID();
    deleteAttempt.current = { token, key };
    try {
      const response = await globeWrite({ action: "delete", token, idempotencyKey: key });
      if (!response.ok) throw new Error((await response.json()).error || failed);
      deleteAttempt.current = null;
      forgetGiftItem("globes", token);
      updateWorkshopReceipt("globe", token);
      setPage(0);
      choose("");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : failed);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  const visibilityLabels = { private: "ส่วนตัว · Private", gift_only: "ในของขวัญ · Gift only", link: "ผ่านลิงก์ · Link" };
  return <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 sm:px-8">
    <h1 className="text-2xl font-bold text-[var(--action)]">ลูกแก้วหิมะของฉัน · My Snow Globes</h1>
    <p className="text-sm text-[var(--muted)]">สิทธิ์จัดการอยู่ในเบราว์เซอร์นี้ · Clearing site data removes access in this browser.</p>
    <div className="flex flex-wrap gap-2">
      <Link href="/globes/new" className="festival-button festival-button-primary min-h-11">สร้างลูกแก้ว · Create</Link>
      {selected && <button type="button" disabled={pending} onClick={() => choose("")}
        className="festival-button festival-button-secondary min-h-11">กลับไปรายการ · Back to list</button>}
    </div>
    {error && <div><Feedback tone="error">{error}</Feedback><button type="button" className="min-h-11 text-[var(--action)]"
      onClick={() => { setError(""); setVersion(v => v + 1); }}>โหลดใหม่ · Retry</button></div>}
    {!error && (selected ? !globe : !list) && <p role="status">กำลังโหลด · Loading…</p>}
    {!selected && list && <>
      {!list.globes.length && <p>ยังไม่มีลูกแก้วในเบราว์เซอร์นี้ · No globes in this browser yet</p>}
      <ul className="grid gap-2">
        {list.globes.map(item => <li key={item.share_token}>
          <button type="button" onClick={() => choose(item.share_token)}
            className="flex min-h-12 w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] px-4 py-2 text-left">
            <span className="break-all">{item.message || "ลูกแก้วหิมะ · Snow globe"}</span>
            <span className="text-sm text-[var(--muted)]">{visibilityLabels[item.visibility]}</span>
          </button>
        </li>)}
      </ul>
      {(page > 0 || list.more) && <div className="flex gap-3">
        <button type="button" className="festival-button festival-button-secondary min-h-11" disabled={page === 0}
          onClick={() => { setList(null); setPage(page - 1); }}>ก่อนหน้า · Previous</button>
        <button type="button" className="festival-button festival-button-secondary min-h-11" disabled={!list.more}
          onClick={() => { setList(null); setPage(page + 1); }}>ถัดไป · Next</button>
      </div>}
    </>}
    {globe && <>
      <div className="flex flex-wrap gap-2">
        {canEdit && <button type="button" disabled={pending} className="festival-button festival-button-secondary min-h-11"
          onClick={() => {
            if (editing) { setGlobe(null); setVersion(v => v + 1); }
            setEditing(!editing);
          }}>{editing ? "กลับไปดู · View" : "แก้ไข · Edit"}</button>}
        {!editing && globe.visibility === "link" && <ShareButton url={"/globes/" + globe.share_token} title="ลูกแก้วหิมะ · Snow globe" />}
        {canEdit && !editing && globe.visibility !== "private" && <Link href="/gifts/new" className="festival-button festival-button-secondary min-h-11"
          onClick={() => rememberGiftItem("globes", globe.share_token, globe.message || "ลูกแก้วหิมะ · Snow globe")}>ใส่ในของขวัญ · Attach</Link>}
        {!editing && <button type="button" disabled={pending} className="festival-button festival-button-secondary min-h-11"
          onClick={() => setConfirm(true)}>ลบลูกแก้ว · Delete globe</button>}
      </div>
      {confirm && <section className="rounded-lg border border-[var(--border)] p-4" aria-label="ยืนยันการลบ · Confirm deletion">
        <p>ลิงก์เดิมและของขวัญจะหยุดแสดงลูกแก้วนี้ · Remove from links and gifts?</p>
        <button type="button" disabled={pending} className="festival-button festival-button-primary mt-3 mr-2 min-h-11"
          onClick={() => void remove()}>ยืนยันลบ · Confirm delete</button>
        <button type="button" disabled={pending} className="festival-button festival-button-secondary mt-3 min-h-11"
          onClick={() => setConfirm(false)}>ยกเลิก · Cancel</button>
      </section>}
      <SnowGlobeWorkshop key={globe.share_token + String(editing)} initialToken={globe.share_token}
        initialBase={readGlobeBase(globe.base_style)} {...readGlobeAppearance(globe.objects_json)}
        initialMessage={globe.message ?? ""} initialVisibility={globe.visibility} readOnly={!editing} />
    </>}
  </main>;
}
