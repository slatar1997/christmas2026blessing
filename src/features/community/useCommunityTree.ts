"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getTreeGrowth, type PublicWish, type TreeSnapshot } from "@/features/community/wishes";
import { connectSceneRealtime } from "@/lib/client/realtime";
import { flushWishOutbox } from "@/lib/client/offlineOutbox";

export interface TreeOrnament {
  id: string;
  anchor: number;
  ornament: string;
  sender?: string;
  text: string;
}

function readLegacyOrnaments(locationId: string): TreeOrnament[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(`christmas2027-wishes-${locationId}`) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((record) => (
      typeof record?.id === "string" && Number.isInteger(record.anchor) &&
      typeof record.ornament === "string" && typeof record.text === "string" &&
      (record.sender === undefined || typeof record.sender === "string")
    )) : [];
  } catch {
    return [];
  }
}

interface RecentOrnamentEntry {
  id: string;
  anchor?: number;
}

const recentKey = (locationId: string) => `christmas2027-recent-ornament-${locationId}`;

function readRecentEntries(locationId: string): RecentOrnamentEntry[] {
  try {
    const raw = sessionStorage.getItem(recentKey(locationId));
    if (!raw) return [];
    if (raw.startsWith("[")) {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (entry): entry is RecentOrnamentEntry =>
          typeof (entry as RecentOrnamentEntry)?.id === "string" &&
          ((entry as RecentOrnamentEntry).anchor === undefined ||
            Number.isInteger((entry as RecentOrnamentEntry).anchor))
      );
    }
    return raw
      .split(",")
      .filter(Boolean)
      .map((id) => ({ id }));
  } catch {
    return [];
  }
}

function mergeRecentEntry(entries: RecentOrnamentEntry[], wish: PublicWish): RecentOrnamentEntry[] {
  const remaining = entries.filter(
    (entry) => entry.id !== wish.id && entry.anchor !== wish.anchor_index
  );
  return [{ id: wish.id, anchor: wish.anchor_index }, ...remaining].slice(0, 32);
}

function rememberRecent(wish: PublicWish) {
  try {
    const next = mergeRecentEntry(readRecentEntries(wish.location_id), wish);
    sessionStorage.setItem(recentKey(wish.location_id), JSON.stringify(next));
  } catch {
    // The in-memory pool still holds the confirmed wish for the current visit.
  }
}

const EMPTY_SNAPSHOT: TreeSnapshot = { configured: false, growth: null, wishes: [] };

interface ScopedTreeState {
  locationId: string;
  snapshot: TreeSnapshot;
  legacy: TreeOrnament[];
  onlineCount: number;
  treeError: string;
}

export function useCommunityTree(locationId: string, capacity: number) {
  const [treeState, setTreeState] = useState<ScopedTreeState>(() => ({
    locationId,
    snapshot: EMPTY_SNAPSHOT,
    legacy: [],
    onlineCount: 1,
    treeError: "",
  }));
  const [isOffline, setIsOffline] = useState(false);
  const refreshRef = useRef<(() => void) | null>(null);
  const confirmRef = useRef<((wish: PublicWish) => void) | null>(null);

  const snapshot = treeState.locationId === locationId ? treeState.snapshot : EMPTY_SNAPSHOT;
  const legacy = useMemo(
    () => (treeState.locationId === locationId ? treeState.legacy : []),
    [locationId, treeState.legacy, treeState.locationId]
  );
  const onlineCount = treeState.locationId === locationId ? treeState.onlineCount : 1;
  const treeError = treeState.locationId === locationId ? treeState.treeError : "";

  const confirmWish = useCallback((wish: PublicWish) => {
    rememberRecent(wish);
    confirmRef.current?.(wish);
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    const seed = globalThis.crypto?.randomUUID?.();
    let recentEntries = readRecentEntries(locationId);
    const seenWishIds = new Set<string>();
    let activeSyncAnchors: Set<number> | null = null;
    let selections: PublicWish[] = [];
    let revision = 0;
    let loading = false;
    let needsRefresh = false;
    let timer: number | undefined;

    function updateScopedState(updater: (prev: ScopedTreeState) => ScopedTreeState) {
      if (abort.signal.aborted) return;
      setTreeState((prev) => {
        const base: ScopedTreeState =
          prev.locationId === locationId
            ? prev
            : {
                locationId,
                snapshot: EMPTY_SNAPSHOT,
                legacy: [],
                onlineCount: 1,
                treeError: "",
              };
        return updater(base);
      });
    }

    function scheduleRefresh() {
      if (abort.signal.aborted) return;
      if (loading) {
        needsRefresh = true;
      } else if (timer === undefined) {
        timer = window.setTimeout(loadTree, 450);
      }
    }

    async function loadTree() {
      timer = undefined;
      if (!navigator.onLine) return;
      loading = true;
      const startingRevision = revision;
      const keep = new Set(recentEntries.map(({ id }) => id));
      selections.forEach(({ id }) => keep.add(id));
      const query = new URLSearchParams({ locationId, view: "tree", keep: [...keep].join(",") });
      if (seed) query.set("seed", seed);

      try {
        const response = await fetch(`/api/wishes?${query}`, {
          cache: "no-store",
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(15000)]),
        });
        if (!response.ok) throw new Error();
        const next: TreeSnapshot = await response.json();
        if (abort.signal.aborted || startingRevision !== revision) return;
        selections = next.wishes;
        for (const wish of next.wishes) seenWishIds.add(wish.id);
        updateScopedState((prev) => ({
          ...prev,
          snapshot: next,
          treeError: next.configured ? "" : "ระบบคำอวยพรชุมชนยังไม่พร้อมใช้งาน",
        }));
      } catch {
        updateScopedState((prev) => ({
          ...prev,
          treeError: "โหลดข้อมูลต้นไม้ชุมชนไม่สำเร็จ",
        }));
      } finally {
        loading = false;
        if (needsRefresh) {
          needsRefresh = false;
          scheduleRefresh();
        }
      }
    }

    const realtime = connectSceneRealtime(`scene:${locationId}`, locationId, {
      onOnlineCount: (count) => updateScopedState((prev) => ({ ...prev, onlineCount: count })),
      onWishesChanged: scheduleRefresh,
      onWishSubscription: scheduleRefresh,
    });

    function applyConfirmedWishes(incoming: PublicWish[], fromDirectConfirm: boolean) {
      const valid = incoming.filter(
        (wish) => wish.location_id === locationId && wish.anchor_index >= 0 && wish.anchor_index < capacity
      );
      if (valid.length === 0) return;

      let addedHangs = 0;
      const latestByAnchor = new Map<number, PublicWish>();
      for (const wish of valid) {
        if (fromDirectConfirm) {
          activeSyncAnchors?.add(wish.anchor_index);
        }
        recentEntries = mergeRecentEntry(recentEntries, wish);
        if (!seenWishIds.has(wish.id)) {
          seenWishIds.add(wish.id);
          addedHangs += 1;
        }
        latestByAnchor.set(wish.anchor_index, wish);
      }

      const replacements = [...latestByAnchor.values()].filter((wish) => {
        const previous = selections.find(({ anchor_index }) => anchor_index === wish.anchor_index);
        return previous?.id !== wish.id;
      });
      if (replacements.length === 0 && addedHangs === 0) return;

      const replacedAnchors = new Set(replacements.map((wish) => wish.anchor_index));
      const next = [
        ...replacements,
        ...selections.filter(({ anchor_index }) => !replacedAnchors.has(anchor_index)),
      ];
      selections = next;
      revision += 1;

      updateScopedState((prev) => {
        const current = prev.snapshot;
        const nextTotal = (current.growth?.totalHangs ?? current.wishes.length) + addedHangs;
        return {
          ...prev,
          snapshot: {
            ...current,
            configured: true,
            wishes: next,
            growth: getTreeGrowth(capacity, next.length, Math.max(nextTotal, next.length)),
          },
        };
      });
      realtime.sendWishBroadcast();
      scheduleRefresh();
    }

    function showConfirmedWish(wish: PublicWish) {
      applyConfirmedWishes([wish], true);
    }

    async function syncOutbox() {
      const confirmedDuringFlush = new Set<number>();
      activeSyncAnchors = confirmedDuringFlush;
      let synced: PublicWish[];
      try {
        synced = await flushWishOutbox();
      } finally {
        if (activeSyncAnchors === confirmedDuringFlush) {
          activeSyncAnchors = null;
        }
      }
      if (synced.length === 0) return;

      const localToApply: PublicWish[] = [];
      for (const wish of synced) {
        const superseded =
          wish.location_id === locationId && confirmedDuringFlush.has(wish.anchor_index);
        if (!superseded) {
          rememberRecent(wish);
          if (wish.location_id === locationId) {
            localToApply.push(wish);
          }
        }
      }

      if (abort.signal.aborted) return;

      if (localToApply.length > 0) {
        applyConfirmedWishes(localToApply, false);
      } else {
        scheduleRefresh();
      }
    }

    function onOnline() {
      setIsOffline(false);
      scheduleRefresh();
      void syncOutbox();
    }

    function onOffline() {
      setIsOffline(true);
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") scheduleRefresh();
    }

    confirmRef.current = showConfirmedWish;
    refreshRef.current = scheduleRefresh;
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisibilityChange);

    queueMicrotask(() => {
      if (abort.signal.aborted) return;
      const initialLegacy = readLegacyOrnaments(locationId);
      updateScopedState((prev) => ({ ...prev, legacy: initialLegacy }));
      if (navigator.onLine) onOnline();
      else onOffline();
    });

    return () => {
      abort.abort();
      window.clearTimeout(timer);
      realtime.close();
      confirmRef.current = null;
      refreshRef.current = null;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [capacity, locationId]);

  const wishByAnchor = useMemo(() => {
    const byAnchor = new Map<number, TreeOrnament>();
    for (const wish of snapshot.wishes) {
      byAnchor.set(wish.anchor_index, {
        id: wish.id, anchor: wish.anchor_index, ornament: wish.ornament_type,
        sender: wish.sender_name ?? undefined, text: wish.message,
      });
    }
    if (!snapshot.configured && isOffline) {
      for (const wish of legacy) {
        if (wish.anchor >= 0 && wish.anchor < capacity && !byAnchor.has(wish.anchor)) {
          byAnchor.set(wish.anchor, wish);
        }
      }
    }
    return byAnchor;
  }, [capacity, isOffline, legacy, snapshot]);

  return { growth: snapshot.growth, wishByAnchor, isOffline, onlineCount, treeError, confirmWish,
    retryTree: () => refreshRef.current?.() };
}
