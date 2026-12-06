"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { wishSceneHref, type PublicWish, type WishesPage } from "./wishes";
import Link from "next/link";
import { ShareButton } from "@/components/ui/ShareButton";
import { connectSceneRealtime, type WishChange } from "@/lib/client/realtime";
import { OrnamentArt } from "./OrnamentArt";
import { getOrnamentVariant, ORNAMENT_COLORS } from "./ornaments";
import { WishReport } from "./WishReport";

const readerButton = "festival-button festival-button-secondary px-2 text-xs disabled:opacity-50";

function ReaderOrnament({ value }: { value: string }) {
  const variant = getOrnamentVariant(value);
  if (!variant) return null;
  return <div className="mb-2 flex min-w-0 items-center gap-2 text-xs text-[var(--action)]">
    <span className="block size-9 shrink-0"><OrnamentArt value={value} /></span>
    <span>{variant.shape.th} <span lang="en">· {variant.shape.en}</span>{variant.color && " · " + ORNAMENT_COLORS[variant.color].th}</span>
  </div>;
}

export type ReaderSignal = { revision: number; change: WishChange | null };

function mergeWishes(previous: PublicWish[], incoming: PublicWish[]) {
  return [...new Map([...previous, ...incoming].map(wish => [wish.id, wish])).values()]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) ||
      b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
}

export function CommunityWishes({ locationId, anchorIndex, readerSignal, initialWish, onPreview }: {
  locationId: string;
  anchorIndex?: number;
  readerSignal?: ReaderSignal;
  initialWish?: PublicWish;
  onPreview?: (wish: PublicWish | null) => void;
}) {
  const [wishes, setWishes] = useState<PublicWish[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hasNew, setHasNew] = useState(false);
  const request = useRef<AbortController | null>(null);
  const currentWishes = useRef<PublicWish[]>([]);
  const loadedIds = useRef(new Set<string>());
  const lastSignal = useRef(readerSignal?.revision ?? 0);
  const refreshTimer = useRef<number | undefined>(undefined);
  const version = useRef(0);
  const moderation = useRef<AbortController | null>(null);
  const [selected, setSelected] = useState<PublicWish | null>(initialWish ?? null);
  const featured = useRef<PublicWish | null>(initialWish ?? null);
  const navigation = useRef<AbortController | null>(null);
  const [picking, setPicking] = useState(false);
  const [navigationMessage, setNavigationMessage] = useState("");

  const selectWish = useCallback((wish: PublicWish | null) => {
    featured.current = wish;
    setSelected(wish);
    onPreview?.(wish);
  }, [onPreview]);

  async function pick(direction: "random" | "previous" | "next") {
    navigation.current?.abort();
    const controller = new AbortController();
    navigation.current = controller;
    setPicking(true);
    setNavigationMessage("");
    const query = new URLSearchParams({ locationId, view: direction === "random" ? "random" : "neighbor" });
    if (anchorIndex !== undefined) query.set("anchorIndex", String(anchorIndex));
    if (selected) {
      query.set(direction === "random" ? "exclude" : "id", selected.id);
      if (direction !== "random") query.set("direction", direction);
    }
    try {
      const response = await fetch("/api/wishes?" + query, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error();
      const { wish }: { wish: PublicWish | null } = await response.json();
      if (controller.signal.aborted) return;
      if (wish) selectWish(wish);
      else setNavigationMessage("ไม่มีคำอวยพรอื่นในทิศทางนี้ · No more wishes");
    } catch {
      if (!controller.signal.aborted) setNavigationMessage("โหลดคำอวยพรไม่สำเร็จ · Could not load wish");
    } finally {
      if (!controller.signal.aborted) setPicking(false);
    }
  }

  const loadPage = useCallback(async (after: string | null, refresh = false) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ locationId, view: "history" });
    if (anchorIndex !== undefined) query.set("anchorIndex", String(anchorIndex));
    if (after) query.set("cursor", after);

    try {
      const response = await fetch(`/api/wishes?${query}`, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error();
      const page: WishesPage = await response.json();
      if (controller.signal.aborted) return;
      if (!page.configured) {
        setError("ระบบคำอวยพรชุมชนยังไม่พร้อมใช้งาน");
        return;
      }
      const overlap = page.wishes.some(wish => currentWishes.current.some(loaded => loaded.id === wish.id));
      const next = after || refresh ? mergeWishes(currentWishes.current, page.wishes) : page.wishes;
      for (const wish of page.wishes) loadedIds.current.add(wish.id);
      currentWishes.current = next;
      setWishes(next);
      if (!refresh || !overlap) setCursor(page.nextCursor);
      if (!after) setHasNew(false);
    } catch {
      if (!controller.signal.aborted) setError("โหลดคำอวยพรไม่สำเร็จ · Could not load wishes");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [locationId, anchorIndex]);

  const syncVisible = useCallback(async (change?: WishChange | null) => {
    if (change?.anchor !== undefined && anchorIndex !== undefined && change.anchor !== anchorIndex) return;
    if (change?.kind === "created") {
      if (!change.id || !currentWishes.current.some(wish => wish.id === change.id)) setHasNew(true);
      return;
    }

    if ((change?.kind === "hidden" || change?.kind === "deleted") && change.id) {
      navigation.current?.abort();
      setPicking(false);
      if (featured.current?.id === change.id) {
        selectWish(null);
        setNavigationMessage("คำอวยพรนี้ไม่พร้อมใช้งาน · Wish unavailable");
      }
      currentWishes.current = currentWishes.current.filter(wish => wish.id !== change.id);
      setWishes(currentWishes.current);
    }
    moderation.current?.abort();
    const controller = new AbortController();
    moderation.current = controller;
    const revision = ++version.current;
    request.current?.abort();
    setLoading(false);
    const known = currentWishes.current;
    const ids = new Set(loadedIds.current);
    const featuredId = featured.current?.id;
    if (featuredId) ids.add(featuredId);
    if (change?.kind === "restored" && change.id) ids.add(change.id);
    try {
      const batches = [...ids].reduce<string[][]>((parts, id, index) => {
        if (index % 40 === 0) parts.push([]);
        parts.at(-1)?.push(id);
        return parts;
      }, []);
      const requestView = async (view: URLSearchParams) => {
        if (anchorIndex !== undefined) view.set("anchorIndex", String(anchorIndex));
        view.set("locationId", locationId);
        const response = await fetch(`/api/wishes?${view}`, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        return response.json() as Promise<{ wishes: PublicWish[] }>;
      };
      const verified = await Promise.all(batches.map(batch => requestView(new URLSearchParams({ view: "visible", ids: batch.join(",") }))));
      if (controller.signal.aborted || revision !== version.current) return;
      const verifiedWishes = verified.flatMap(page => page.wishes);
      if (featuredId && featured.current?.id === featuredId) {
        const refreshed = verifiedWishes.find(wish => wish.id === featuredId) ?? null;
        selectWish(refreshed);
        if (!refreshed) setNavigationMessage("คำอวยพรนี้ไม่พร้อมใช้งาน · Wish unavailable");
      }
      const restored = change?.kind === "restored" ? verifiedWishes.find(wish => wish.id === change.id) : undefined;
      const tail = known.at(-1);
      const coversRestored = restored && (loadedIds.current.has(restored.id) || !tail || Date.parse(restored.created_at) >= Date.parse(tail.created_at));
      const restorations = verifiedWishes.filter(wish => loadedIds.current.has(wish.id) || (coversRestored && wish.id === restored.id));
      for (const wish of restorations) loadedIds.current.add(wish.id);
      const visible = new Set(verifiedWishes.map(wish => wish.id));
      currentWishes.current = mergeWishes(currentWishes.current.filter(wish => !ids.has(wish.id) || visible.has(wish.id)), restorations);
      setWishes(currentWishes.current);
      if (!change || change.kind === "visibility") {
        const head = await requestView(new URLSearchParams({ view: "history" }));
        if (!controller.signal.aborted && revision === version.current && head.wishes.some(wish => !currentWishes.current.some(row => row.id === wish.id))) {
          if (currentWishes.current.length === 0) void loadPage(null);
          else setHasNew(true);
        }
      } else if (restored && !coversRestored) {
        setHasNew(true);
      }
    } catch {
      if (!controller.signal.aborted) {
        // A partial request batch cannot be used as an authoritative visibility result.
        setError("อัปเดตคำอวยพรไม่สำเร็จ · Refresh failed");
      }
    }
  }, [anchorIndex, loadPage, locationId, selectWish]);

  const standalone = readerSignal === undefined;
  useEffect(() => {
    if (!standalone) return;
    const refresh = () => {
      window.clearTimeout(refreshTimer.current);
      refreshTimer.current = window.setTimeout(() => void syncVisible(), 350);
    };
    const connection = connectSceneRealtime(`wish-reader:${locationId}`, locationId, {
      onVisibilityChanged: change => void syncVisible(change),
      onWishesChanged: change => void syncVisible(change ?? { kind: "created" }),
      onWishSubscription: refresh,
    });
    function resume() {
      if (document.visibilityState === "visible") refresh();
    }
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", refresh);
    return () => {
      window.clearTimeout(refreshTimer.current);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", refresh);
      connection.close();
    };
  }, [locationId, standalone, syncVisible]);

  useEffect(() => {
    if (!readerSignal || readerSignal.revision === lastSignal.current) return;
    const missed = readerSignal.revision > lastSignal.current + 1;
    lastSignal.current = readerSignal.revision;
    void Promise.resolve().then(() => syncVisible(missed ? null : readerSignal.change));
  }, [readerSignal, syncVisible]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active) void loadPage(null); });
    return () => {
      active = false;
      request.current?.abort();
      moderation.current?.abort();
      navigation.current?.abort();
    };
  }, [loadPage]);

  return (
    <div className="flex flex-col gap-3 [overflow-anchor:auto]" aria-busy={loading}>
      <div className="flex flex-wrap gap-1" aria-label="เลือกคำอวยพร · Browse wishes">
        <button type="button" className={readerButton} disabled={picking} onClick={() => void pick("random")}>สุ่ม · Random</button>
        <button type="button" className={readerButton} disabled={picking || !selected} onClick={() => void pick("previous")}>ก่อนหน้า · Previous</button>
        <button type="button" className={readerButton} disabled={picking || !selected} onClick={() => void pick("next")}>ถัดไป · Next</button>
      </div>
      {picking && <p role="status" className="text-xs">กำลังโหลด · Loading</p>}
      {navigationMessage && <p role="status" className="text-xs">{navigationMessage}</p>}
      {selected && <article key={selected.id} aria-label="คำอวยพรที่เลือก · Selected wish"
        className="rounded-xl border border-[var(--action)] bg-[var(--raised)] p-3 text-sm" data-selected-wish={selected.id}>
        <ReaderOrnament value={selected.ornament_type} />
        <p className="whitespace-pre-wrap break-words">{selected.message}</p>
        {selected.sender_name && <p className="mt-1 text-xs text-[var(--action)]">จาก {selected.sender_name}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          {!onPreview && <Link className={readerButton} href={wishSceneHref(selected)} prefetch={false}>หาบนต้นไม้ · Locate</Link>}
          <ShareButton url={wishSceneHref(selected)} label="แชร์ · Share" />
          <WishReport wishId={selected.id} />
        </div>
      </article>}
      {hasNew && (
        <button type="button" disabled={loading} onClick={() => void loadPage(null, true)}
          className="min-h-11 self-start rounded-xl border border-[var(--action)] px-3 text-sm text-[var(--action)]">
          ดูคำอวยพรใหม่ · Show new wishes
        </button>
      )}
      {wishes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {wishes.filter(wish => wish.id !== selected?.id).map((wish) => (
            <li key={wish.id} className="rounded-xl border border-[var(--border)] bg-[var(--raised)] p-3 text-sm text-[var(--text)]">
              <ReaderOrnament value={wish.ornament_type} />
              <p className="whitespace-pre-wrap break-words">{wish.message}</p>
              {wish.sender_name && (
                <p className="mt-1 break-words text-xs font-semibold text-[var(--action)]">จาก {wish.sender_name}</p>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={readerButton} onClick={() => { setNavigationMessage(""); selectWish(wish); }}>เลือก · Select</button>
                <WishReport wishId={wish.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {loading && <p role="status" className="text-sm text-[var(--muted)]">กำลังโหลดคำอวยพร…</p>}
      {!loading && !error && wishes.length === 0 && (
        <p className="text-sm text-[var(--muted)]">{anchorIndex === undefined ? "ยังไม่มีคำอวยพรในพื้นที่นี้ ลองแขวนคำอวยพรแรกบนต้นไม้ได้เลย" : "ยังไม่มีคำอวยพรบนกิ่งนี้"}</p>
      )}
      {error && <p role="status" className="text-sm text-[var(--error)]">{error}</p>}
      {(cursor || error) && (
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadPage(cursor)}
          className="min-h-11 self-start rounded-xl border border-[var(--border)] bg-[var(--raised)] px-4 text-sm font-semibold hover:border-[var(--action)] disabled:opacity-50"
        >
          {error ? "ลองใหม่" : "ดูเพิ่ม"}
        </button>
      )}
    </div>
  );
}
