
"use client";

import { useFestivalPhase } from "@/components/ui/FestivalRetention";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { ShareButton } from "@/components/ui/ShareButton";
import { getLocation } from "@/config/locations";
import { clearRejectedWish, readFailedWishes, readWishOutbox, wishQueueEvent, type QueuedWishPayload } from "@/lib/client/offlineOutbox";
import { wishReferencePrefix } from "@/lib/client/wishDraft";
import { getOrnamentVariant, ORNAMENT_COLORS } from "./ornaments";
import { OrnamentArt } from "./OrnamentArt";
import { wishSceneHref, type OwnedWish, type PublicWish } from "./wishes";

const button = "festival-button festival-button-secondary px-2 text-xs";
const statuses = { published: "เผยแพร่แล้ว · Published", hidden: "ถูกซ่อน · Hidden", pending: "รอส่ง · Pending", failed: "ส่งไม่สำเร็จ · Failed" };
const date = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok", calendar: "gregory",
});

type LocalWish = QueuedWishPayload & { status: "pending" | "failed" };
type Item = OwnedWish | LocalWish;

function groupWishes(items: Item[]) {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const id = "location_id" in item ? item.location_id : item.locationId;
    const group = groups.get(id) ?? [];
    group.push(item);
    groups.set(id, group);
  }
  return [...groups.entries()];
}

export function MyWishes({ locationId, revision, onOpen, onRecover, onChange }: {
  locationId: string;
  revision: number;
  onOpen: (wish: PublicWish, locate: boolean) => void;
  onRecover: (wish: QueuedWishPayload) => void;
  onChange: () => void;
}) {
  const [remote, setRemote] = useState<OwnedWish[]>([]);
  const [local, setLocal] = useState<LocalWish[]>([]);
  const [before, setBefore] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const canEdit = useFestivalPhase() === "active";
  const [active, setActive] = useState<{ wish: OwnedWish; action: "edit" | "delete" } | null>(null);
  const [localReferences, setLocalReferences] = useState(0);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async (signal?: AbortSignal, cursor?: string) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const activeSignal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ view: "mine" });
      if (cursor) query.set("cursor", cursor);
      const response = await fetch("/api/wishes?" + query, { cache: "no-store", signal: activeSignal });
      if (!response.ok) throw new Error();
      const data: { wishes: OwnedWish[]; nextCursor: string | null } = await response.json();
      if (activeSignal.aborted) return;
      setRemote(previous => cursor ? [...new Map([...previous, ...data.wishes].map(wish => [wish.id, wish])).values()] : data.wishes);
      setBefore(data.nextCursor);
    } catch {
      if (!activeSignal.aborted) setError("โหลดคำอวยพรของฉันไม่สำเร็จ · Could not load your wishes");
    } finally {
      if (!activeSignal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    function syncLocal() {
      const pending = readWishOutbox().filter(wish => wish.readyAt !== Number.MAX_SAFE_INTEGER);
      setLocal([...pending.map(wish => ({ ...wish, status: "pending" as const })),
        ...readFailedWishes().map(wish => ({ ...wish, status: "failed" as const }))]);
      try { setLocalReferences(Object.keys(localStorage).filter(key => key.startsWith(wishReferencePrefix)).length); }
      catch { setLocalReferences(0); }
    }
    const update = () => {
      syncLocal();
      if (document.visibilityState === "visible" && navigator.onLine) void refresh(abort.signal);
    };
    queueMicrotask(() => { if (!abort.signal.aborted) { syncLocal(); void refresh(abort.signal); } });
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith(wishReferencePrefix)) update();
      else if (event.key.startsWith("christmas2027-wish-")) syncLocal();
    };
    const poll = window.setInterval(update, 30000);
    window.addEventListener("online", update);
    window.addEventListener("storage", onStorage);
    window.addEventListener(wishQueueEvent, update);
    return () => {
      abort.abort();
      request.current?.abort();
      clearInterval(poll);
      window.removeEventListener("online", update);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(wishQueueEvent, update);
    };
  }, [refresh, revision]);

  const groups = useMemo(() => groupWishes([...local, ...[...remote].sort((a, b) => b.created_at.localeCompare(a.created_at))]), [local, remote]);

  function changed(action: "edit" | "delete", wish: OwnedWish, data: { senderName: string; message: string; visibility?: OwnedWish["status"] }) {
    request.current?.abort();
    setLoading(false);
    if (action === "delete") {
      setRemote(previous => previous.filter(item => item.id !== wish.id));
      try { localStorage.removeItem(wishReferencePrefix + wish.id); } catch { /* Optional references. */ }
    } else {
      setRemote(previous => previous.map(item => item.id === wish.id ? {
        ...item, sender_name: data.senderName || null, message: data.message, status: data.visibility ?? item.status,
      } : item));
    }
    setActive(null);
    setNotice(action === "delete" ? "ลบคำอวยพรแล้ว · Wish deleted" : "บันทึกแล้ว · Wish saved");
    onChange();
  }

  return (
    <section aria-busy={loading} className="flex min-w-0 flex-col gap-3">
      <h3 className="text-lg font-bold">คำอวยพรของฉัน <span lang="en" className="text-sm font-normal">My Wishes</span></h3>
      <p className="text-xs text-[var(--muted)]">จัดการได้จากเบราว์เซอร์ที่ใช้แขวน การล้างข้อมูลเบราว์เซอร์อาจทำให้สิทธิ์หาย · Clearing browser data may remove access.</p>
      {notice && <p role="status" className="text-sm text-[var(--success)]">{notice}</p>}
      {loading && <p role="status" className="text-xs">กำลังโหลด · Loading</p>}
      {error && <div className="text-xs"><p role="alert" className="text-[var(--error)]">{error}</p>
        {!remote.length && localReferences > 0 && <p>พบประวัติบนเครื่อง {localReferences} รายการ · Reconnect to read</p>}
        <button type="button" className={button} onClick={() => void refresh()}>ลองใหม่ · Retry</button>
      </div>}
      {!loading && !error && groups.length === 0 && <p className="text-sm">ยังไม่มีคำอวยพรจากเบราว์เซอร์นี้ · No wishes yet</p>}
      {groups.map(([id, items]) => (
        <section key={id} className="space-y-2">
          <h4 className="text-sm font-bold">{getLocation(id)?.nameTh ?? id}</h4>
          <ul className="space-y-2">
            {items.map(item => {
              const saved = "id" in item;
              const timestamp = saved ? item.created_at : item.createdAt;
              const ornament = saved ? item.ornament_type : item.ornamentType;
              const variant = getOrnamentVariant(ornament);
              return <li key={saved ? item.id : item.idempotencyKey} className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--raised)] p-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="block size-9 shrink-0"><OrnamentArt value={ornament} /></span>
                  <p className="text-xs text-[var(--action)]">{variant?.shape.th ?? ornament}{variant?.color && " · " + ORNAMENT_COLORS[variant.color].th} · {statuses[item.status]}</p>
                </div>
                {timestamp && Number.isFinite(Date.parse(timestamp)) && <time dateTime={timestamp} className="block text-xs text-[var(--muted)]">{date.format(new Date(timestamp))}</time>}
                <p className="whitespace-pre-wrap break-words text-sm">{item.message}</p>
                <div className="flex flex-wrap gap-1">
                  {saved && item.status === "published" && (id === locationId ? <>
                    <button type="button" className={button} onClick={() => onOpen(item, false)}>อ่าน · View</button>
                    <button type="button" className={button} onClick={() => onOpen(item, true)}>หาบนต้นไม้ · Locate</button>
                  </> : <Link href={wishSceneHref(item)} prefetch={false} className={button}>อ่านและหาบนต้นไม้ · View &amp; Locate</Link>)}
                  {saved && item.status === "published" && <ShareButton url={wishSceneHref(item)} label="แชร์ · Share" />}
                  {canEdit && saved && <button type="button" className={button} onClick={() => setActive({ wish: item, action: "edit" })}>แก้ไข · Edit</button>}
                  {saved && <button type="button" className={button} onClick={() => setActive({ wish: item, action: "delete" })}>ลบ · Delete</button>}
                  {canEdit && !saved && item.status === "failed" && (id === locationId
                    ? <button type="button" className={button} onClick={() => { onRecover(item); clearRejectedWish(item); }}>แก้ร่าง · Recover</button>
                    : <Link href={"/scene/" + encodeURIComponent(id) + "?mode=decorate"} prefetch={false} className={button}>ไปที่ร่าง · Open draft</Link>)}
                </div>
              </li>;
            })}
          </ul>
        </section>
      ))}
      {before && <button type="button" disabled={loading} className={button} onClick={() => void refresh(undefined, before)}>ดูเพิ่ม · Load more</button>}
      {active && (canEdit || active.action === "delete") && <WishEditor key={active.wish.id + active.action} {...active} onClose={() => setActive(null)}
        onSaved={data => changed(active.action, active.wish, data)} />}
    </section>
  );
}

function WishEditor({ wish, action, onClose, onSaved }: {
  wish: OwnedWish;
  action: "edit" | "delete";
  onClose: () => void;
  onSaved: (data: { senderName: string; message: string; visibility?: OwnedWish["status"] }) => void;
}) {
  const [senderName, setSender] = useState(wish.sender_name ?? "");
  const [message, setMessage] = useState(wish.message);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const deleting = action === "delete";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/wishes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, wishId: wish.id, senderName, message }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      onSaved({ senderName: senderName.trim(), message: message.trim(), visibility: data.visibility });
    } catch (reason) {
      setError(reason instanceof Error && reason.message && navigator.onLine ? reason.message : "บันทึกไม่สำเร็จ ลองอีกครั้ง · Could not save");
    } finally {
      setSaving(false);
    }
  }

  return <ModalDialog aria-label={deleting ? "ลบคำอวยพร · Delete wish" : "แก้ไขคำอวยพร · Edit wish"} onDismiss={() => { if (!saving) onClose(); }}
    className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 text-[var(--text)] shadow-2xl backdrop:bg-black/70">
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <h3 className="text-base font-bold">{deleting ? "ลบคำอวยพรนี้หรือไม่? · Delete this wish?" : "แก้ไขคำอวยพร · Edit wish"}</h3>
      {deleting ? <p className="break-words text-sm">คำอวยพรนี้จะหายจากต้นไม้และลิงก์ที่แชร์ · This removes the wish from the tree and shared links.</p> : <>
        <label className="grid gap-1 text-sm">ชื่อผู้ส่ง · Sender
          <input value={senderName} maxLength={40} disabled={saving} onChange={event => setSender(event.target.value)}
            className="min-h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--night)] px-2" />
        </label>
        <label className="grid gap-1 text-sm">คำอวยพร · Wish
          <textarea value={message} maxLength={140} rows={3} required disabled={saving} onChange={event => setMessage(event.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--night)] p-2" />
        </label>
      </>}
      {error && <p role="alert" className="text-sm text-[var(--error)]">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" autoFocus={deleting} className={button} onClick={onClose} disabled={saving}>ยกเลิก · Cancel</button>
        <button type="submit" className="festival-button festival-button-primary px-3 text-sm" disabled={saving || (!deleting && !message.trim())}>
          {saving ? "กำลังบันทึก · Saving" : deleting ? "ยืนยันลบ · Confirm deletion" : "บันทึก · Save"}
        </button>
      </div>
    </form>
  </ModalDialog>;
}

