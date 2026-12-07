"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type PublicWish, type TreeSnapshot } from "@/features/community/wishes";
import { connectSceneRealtime, type WishChange, type WishConnectionState } from "@/lib/client/realtime";
import { createWishCelebrations, type WishCelebration } from "./wishCelebrations";
import { clearRejectedWish, flushWishOutbox, readRejectedWish, readWishOutbox, wishQueueEvent, wishCooldownUntil, type QueuedWishPayload } from "@/lib/client/offlineOutbox";

export interface TreeOrnament {
  id: string;
  anchor: number;
  ornament: string;
  sender?: string;
  text: string;
  source?: PublicWish;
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

const animatedKey = (id: string) => "christmas2027-hung-animation:" + id;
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
  onlineCount: number | null;
  treeError: string;
}

export function useCommunityTree(locationId: string, capacity: number, allowOutbox = true) {
  const [treeState, setTreeState] = useState<ScopedTreeState>(() => ({
    locationId,
    snapshot: EMPTY_SNAPSHOT,
    legacy: [],
    onlineCount: null,
    treeError: "",
  }));
  const [isOffline, setIsOffline] = useState(false);
  const [readerSignal, setReaderSignal] = useState<{ revision: number; change: WishChange | null }>({ revision: 0, change: null });
  const [unreadBranches, setUnreadBranches] = useState<ReadonlySet<number>>(() => new Set());
  const [connection, setConnection] = useState<WishConnectionState>("connecting");
  const [pendingCount, setPendingCount] = useState(0);
  const [hangingWish, setHangingWish] = useState<PublicWish | null>(null);
  const [levelUp, setLevelUp] = useState<{ level: number; fromCapacity: number; toCapacity: number } | null>(null);
  const [celebration, setCelebration] = useState<WishCelebration | null>(null);
  const [queueLimited, setQueueLimited] = useState(false);
  const markBranchRead = useCallback((anchor: number) => {
    setUnreadBranches(previous => {
      if (!previous.has(anchor)) return previous;
      const next = new Set(previous);
      next.delete(anchor);
      return next;
    });
  }, []);
  const [rejectedDraft, setRejectedDraft] = useState<QueuedWishPayload | null>(null);
  const refreshRef = useRef<(() => void) | null>(null);
  const animated = useRef(new Set<string>());
  const confirmRef = useRef<((wish: PublicWish) => void) | null>(null);
  const preferRef = useRef<((wish: PublicWish) => void) | null>(null);

  const snapshot = treeState.locationId === locationId ? treeState.snapshot : EMPTY_SNAPSHOT;
  const legacy = useMemo(
    () => (treeState.locationId === locationId ? treeState.legacy : []),
    [locationId, treeState.legacy, treeState.locationId]
  );
  const onlineCount = treeState.locationId === locationId ? treeState.onlineCount : null;
  const treeError = treeState.locationId === locationId ? treeState.treeError : "";

  const confirmWish = useCallback((wish: PublicWish) => {
    rememberRecent(wish);
    confirmRef.current?.(wish);
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    const seed = globalThis.crypto?.randomUUID?.();
    let recentEntries = readRecentEntries(locationId);
    let selections: PublicWish[] = [];
    let revision = 0;
    let loading = false;
    let needsRefresh = false;
    let timer: number | undefined;
    let hangingTimer: number | undefined;
    let levelTimer: number | undefined;
    let lastProgress: TreeSnapshot["growth"] = null;
    const preferred = new Map<number, string>();
    const celebrations = createWishCelebrations(locationId, setCelebration, (id, wish) => {
      if (animated.current.has(id) || recentEntries.some(wish => wish.id === id)) return true;
      try { if (localStorage.getItem(animatedKey(id))) return true; } catch { /* Match in-flight submissions below. */ }
      return Boolean(wish && readWishOutbox().some(item => item.readyAt <= Date.now() && item.locationId === locationId &&
        item.anchorIndex === wish.anchor_index && item.ornamentType === wish.ornament_type &&
        item.senderName === wish.sender_name && item.message === wish.message && item.createdAt &&
        Date.parse(wish.created_at) >= Date.parse(item.createdAt) - 1000));
    });

    function playHanging(wish: PublicWish) {
      if (wish.location_id !== locationId || animated.current.has(wish.id)) return;
      animated.current.add(wish.id);
      try {
        if (localStorage.getItem(animatedKey(wish.id))) return;
        localStorage.setItem(animatedKey(wish.id), "1");
      } catch { /* The current tab can still deduplicate in memory. */ }
      setHangingWish(wish);
      window.clearTimeout(hangingTimer);
      hangingTimer = window.setTimeout(() => setHangingWish(null), 2100);
    }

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
                onlineCount: null,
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
      const keep = new Set(preferred.values());
      recentEntries.forEach(({ id }) => keep.add(id));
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
        if (next.growth && lastProgress && next.growth.level !== lastProgress.level) {
          window.clearTimeout(levelTimer);
          if (next.growth.level > lastProgress.level) {
            setLevelUp({ level: next.growth.level, fromCapacity: lastProgress.capacity, toCapacity: next.growth.capacity });
            levelTimer = window.setTimeout(() => setLevelUp(null), 3100);
          } else setLevelUp(null);
        }
        if (next.growth) lastProgress = next.growth;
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

    function notifyReaders(change: WishChange | null) {
      setReaderSignal(previous => ({ revision: previous.revision + 1, change }));
    }

    let recovery: number | undefined;
    let queueTimer: number | undefined;
    let syncing = false;
    function invalidate() {
      revision += 1;
      scheduleRefresh();
    }
    const realtime = connectSceneRealtime(`scene:${locationId}`, locationId, {
      onOnlineCount: count => updateScopedState(prev => ({ ...prev, onlineCount: count })),
      onConnectionState: state => {
        window.clearTimeout(recovery);
        setConnection(state);
        celebrations.setConnected(state === "connected");
        if (state !== "connected") {
          updateScopedState(prev => ({ ...prev, onlineCount: null }));
          if (state === "reconnecting" || state === "connecting") {
            recovery = window.setTimeout(() => setConnection("unavailable"), 12000);
          }
        }
      },
      onWishesChanged: change => {
        const anchor = change?.anchor;
        if (change?.kind === "created" && anchor !== undefined && anchor >= 0 && anchor < capacity) celebrations.created(change);
        if (anchor !== undefined && selections.some(wish => wish.anchor_index === anchor)) {
          setUnreadBranches(previous => previous.has(anchor) ? previous : new Set([...previous, anchor]));
        }
        notifyReaders(change ?? { kind: "created" });
        invalidate();
      },
      onWishSubscription: () => { notifyReaders(null); invalidate(); },
      onVisibilityChanged: change => {
        if (change.kind === "hidden" || change.kind === "deleted") {
          setHangingWish(current => current?.id === change.id ? null : current);
          if (change.id) celebrations.remove(change.id);
          if (change.anchor !== undefined && preferred.get(change.anchor) === change.id) preferred.delete(change.anchor);
          updateScopedState(previous => ({ ...previous, snapshot: {
            ...previous.snapshot, wishes: previous.snapshot.wishes.filter(wish => wish.id !== change.id),
          } }));
        }
        notifyReaders(change);
        invalidate();
      },
    });

    function showConfirmedWish(wish: PublicWish) {
      if (wish.location_id === locationId && wish.anchor_index >= 0 && wish.anchor_index < capacity) {
        recentEntries = mergeRecentEntry(recentEntries, wish);
        playHanging(wish);
        celebrations.remove(wish.id);
      }
      // A replay can refer to a wish already counted by the server. Only use the RPC snapshot for totals.
      realtime.sendWishBroadcast();
      notifyReaders({ kind: "created", anchor: wish.anchor_index, id: wish.id });
      invalidate();
    }

    function scheduleQueue() {
      window.clearTimeout(queueTimer);
      if (abort.signal.aborted) return;
      const items = readWishOutbox().filter(item => item.readyAt < Number.MAX_SAFE_INTEGER);
      const cooldown = wishCooldownUntil();
      setPendingCount(items.filter(item => item.locationId === locationId).length);
      setQueueLimited(cooldown > Date.now());
      if (!allowOutbox || syncing || !navigator.onLine || !items.length) return;
      const due = Math.max(cooldown, Math.min(...items.map(item => item.readyAt)));
      queueTimer = window.setTimeout(() => void syncOutbox(), Math.max(250, Math.min(2147483647, due - Date.now())));
    }

    async function syncOutbox() {
      if (!allowOutbox) return;
      syncing = true;
      try {
        const synced = await flushWishOutbox(abort.signal);
        if (abort.signal.aborted) return;
        setRejectedDraft(readRejectedWish(locationId));
        for (const wish of synced) {
          rememberRecent(wish);
          if (wish.location_id === locationId) {
            recentEntries = mergeRecentEntry(recentEntries, wish);
            playHanging(wish);
            celebrations.remove(wish.id);
          }
        }
        if (synced.length) {
          realtime.sendWishBroadcast();
          notifyReaders({ kind: "created" });
          invalidate();
        }
      } finally {
        syncing = false;
        scheduleQueue();
      }
    }

    function onOnline() {
      setIsOffline(false);
      notifyReaders(null);
      invalidate();
      scheduleQueue();
    }

    function onOffline() {
      setIsOffline(true);
      setConnection("offline");
      celebrations.setConnected(false);
      updateScopedState(prev => ({ ...prev, onlineCount: null }));
      scheduleQueue();
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        notifyReaders(null);
        invalidate();
        scheduleQueue();
      } else celebrations.clear();
    }

    const fallbackPoll = window.setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) scheduleRefresh();
    }, 20000);

    confirmRef.current = showConfirmedWish;
    preferRef.current = wish => {
      if (wish.location_id !== locationId || wish.anchor_index < 0 || wish.anchor_index >= capacity) return;
      if (preferred.get(wish.anchor_index) === wish.id) return;
      preferred.set(wish.anchor_index, wish.id);
      updateScopedState(previous => ({ ...previous, snapshot: {
        ...previous.snapshot, wishes: [...previous.snapshot.wishes.filter(item => item.anchor_index !== wish.anchor_index), wish],
      } }));
      invalidate();
    };
    refreshRef.current = scheduleRefresh;
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("storage", scheduleQueue);
    window.addEventListener(wishQueueEvent, scheduleQueue);

    queueMicrotask(() => {
      if (abort.signal.aborted) return;
      setRejectedDraft(readRejectedWish(locationId));
      const initialLegacy = readLegacyOrnaments(locationId);
      updateScopedState((prev) => ({ ...prev, legacy: initialLegacy }));
      if (navigator.onLine) onOnline();
      else onOffline();
    });

    return () => {
      abort.abort();
      window.clearTimeout(timer);
      window.clearTimeout(hangingTimer);
      window.clearTimeout(levelTimer);
      window.clearTimeout(queueTimer);
      window.clearTimeout(recovery);
      window.clearInterval(fallbackPoll);
      window.removeEventListener("storage", scheduleQueue);
      window.removeEventListener(wishQueueEvent, scheduleQueue);
      realtime.close();
      celebrations.clear();
      confirmRef.current = null;
      preferRef.current = null;
      refreshRef.current = null;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [allowOutbox, capacity, locationId]);

  const wishByAnchor = useMemo(() => {
    const byAnchor = new Map<number, TreeOrnament>();
    for (const wish of snapshot.wishes) {
      byAnchor.set(wish.anchor_index, {
        id: wish.id, anchor: wish.anchor_index, ornament: wish.ornament_type,
        sender: wish.sender_name ?? undefined, text: wish.message, source: wish,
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

  const preferWish = useCallback((wish: PublicWish) => preferRef.current?.(wish), []);
  return { growth: snapshot.growth, branchCounts: snapshot.branchCounts, wishByAnchor, hangingWish, levelUp, celebration, preferWish, isOffline, onlineCount, treeError, confirmWish, readerSignal, unreadBranches, markBranchRead, connection, pendingCount, queueLimited,
    rejectedDraft: rejectedDraft?.locationId === locationId ? rejectedDraft : null,
    dismissRejectedDraft: () => {
      if (rejectedDraft?.locationId !== locationId) return;
      clearRejectedWish(rejectedDraft);
      setRejectedDraft(readRejectedWish(locationId));
    },
    retryTree: () => refreshRef.current?.() };
}
