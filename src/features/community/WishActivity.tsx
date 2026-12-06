
"use client";

import { useEffect, useState } from "react";
import type { WishConnectionState } from "@/lib/client/realtime";
import { OrnamentArt } from "./OrnamentArt";
import { getOrnamentVariant, ORNAMENT_COLORS } from "./ornaments";
import type { ReaderSignal } from "./CommunityWishes";
import type { PublicWish, WishesPage } from "./wishes";

const relativeTime = new Intl.RelativeTimeFormat("th-TH", { numeric: "auto", style: "short" });

function since(value: string, now: number) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(value)) / 60000));
  if (!Number.isFinite(minutes) || minutes === 0) return "เมื่อสักครู่";
  if (minutes < 60) return relativeTime.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? relativeTime.format(-hours, "hour") : relativeTime.format(-Math.floor(hours / 24), "day");
}

export function WishActivity({ locationId, signal, connection, offline, onOpen }: {
  locationId: string;
  signal: ReaderSignal;
  connection: WishConnectionState;
  offline: boolean;
  onOpen: (wish: PublicWish) => void;
}) {
  const [items, setItems] = useState<PublicWish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(0);
  const change = signal.change;
  const removedId = change?.kind === "hidden" || change?.kind === "deleted" ? change.id : undefined;

  useEffect(() => {
    if (offline) return;
    const abort = new AbortController();
    async function refresh() {
      setLoading(true);
      setError("");
      const query = new URLSearchParams({ locationId, view: "activity" });
      try {
        const response = await fetch("/api/wishes?" + query, { cache: "no-store", signal: abort.signal });
        if (!response.ok) throw new Error();
        const data: WishesPage = await response.json();
        if (!data.configured) throw new Error();
        if (!abort.signal.aborted) {
          setItems([...new Map(data.wishes.slice(0, 15).map(wish => [wish.id, wish])).values()]);
          setNow(Date.now());
        }
      } catch {
        if (!abort.signal.aborted) {
          setItems([]);
          setError("โหลดกิจกรรมไม่สำเร็จ · Could not load activity");
        }
      } finally {
        if (!abort.signal.aborted) setLoading(false);
      }
    }
    queueMicrotask(() => {
      if (!abort.signal.aborted && removedId) setItems(previous => previous.filter(wish => wish.id !== removedId));
    });
    const refreshTimer = window.setTimeout(refresh, 220);
    return () => {
      abort.abort();
      clearTimeout(refreshTimer);
    };
  }, [locationId, offline, removedId, retry, signal.revision]);

  useEffect(() => {
    if (offline || items.length === 0) return;
    const tick = window.setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(tick);
  }, [offline, items.length]);

  const visible = items.filter(wish => wish.id !== removedId);
  return <section aria-label="กิจกรรมล่าสุด · Recent activity" className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--night)]/65 p-2.5">
    <div className="flex flex-wrap items-center justify-between gap-1">
      <h4 className="text-sm font-bold">กิจกรรมล่าสุด <span lang="en" className="text-xs font-normal">· Recent activity</span></h4>
      {connection === "connected" && !offline && !error && <span className="rounded-full border border-[var(--success)]/50 px-1.5 text-[0.65rem] font-semibold text-[var(--success)]">LIVE</span>}
    </div>
    {offline ? <p role="status" className="text-xs text-[var(--muted)]">ออฟไลน์ · Offline</p> : <>
      {loading && visible.length === 0 && <p role="status" className="text-xs">กำลังโหลด · Loading</p>}
      {error && <div className="text-xs">
        <p role="status" className="text-[var(--error)]">{error}</p>
        <button type="button" className="min-h-11 underline" onClick={() => setRetry(value => value + 1)}>ลองใหม่ · Retry</button>
      </div>}
      {!loading && !error && !visible.length && <p className="text-xs text-[var(--muted)]">ยังไม่มีกิจกรรมสาธารณะ · No public activity yet</p>}
      {visible.length > 0 && <ul className="max-h-56 space-y-1 overflow-y-auto overscroll-contain">
        {visible.map(wish => {
          const variant = getOrnamentVariant(wish.ornament_type);
          return <li key={wish.id}>
            <button type="button" onClick={() => onOpen(wish)} data-activity-wish={wish.id}
              className="flex min-h-12 w-full min-w-0 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--raised)] px-2 py-1 text-left hover:border-[var(--action)] focus-visible:outline-2 focus-visible:outline-[var(--action)]">
              <span className="block size-8 shrink-0"><OrnamentArt value={wish.ornament_type} /></span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-xs font-bold">{wish.sender_name || "ไม่ระบุชื่อ · Anonymous"}</span>
                <span className="block text-[0.65rem] leading-tight text-[var(--muted)]">
                  {variant?.shape.th ?? wish.ornament_type}{variant?.color && " · " + ORNAMENT_COLORS[variant.color].th} · กิ่ง {wish.anchor_index + 1}
                </span>
              </span>
              <time dateTime={wish.created_at} className="max-w-12 shrink-0 text-right text-[0.65rem] leading-tight text-[var(--muted)]">{since(wish.created_at, now)}</time>
            </button>
          </li>;
        })}
      </ul>}
    </>}
  </section>;
}

