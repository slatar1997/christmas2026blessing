"use client";

import type { PublicWish } from "@/features/community/wishes";
import { clearWishDraft, rememberWishReference } from "./wishDraft";

export interface QueuedWishPayload {
  locationId: string;
  anchorIndex: number;
  ornamentType: string;
  senderName: string | null;
  message: string;
  idempotencyKey: string;
  draftRevision?: string;
  ownerManaged?: boolean;
  createdAt?: string;
}

const OUTBOX_KEY = "christmas2027-wish-outbox-v1";
const rejectedKey = (locationId: string) => "christmas2027-wish-rejected:" + locationId;

function rejectedWishes(locationId: string): QueuedWishPayload[] {
  const parsed: unknown = JSON.parse(localStorage.getItem(rejectedKey(locationId)) ?? "[]");
  return Array.isArray(parsed) ? parsed : [];
}

export function readRejectedWish(locationId: string): QueuedWishPayload | null {
  try {
    return rejectedWishes(locationId)[0] ?? null;
  } catch {
    return null;
  }
}

export function readFailedWishes(): QueuedWishPayload[] {
  try {
    const prefix = rejectedKey("");
    const rejected = Object.keys(localStorage).filter(key => key.startsWith(prefix))
      .flatMap(key => rejectedWishes(key.slice(prefix.length)));
    const failed = [...rejected, ...readWishOutbox().filter(item => item.readyAt === Number.MAX_SAFE_INTEGER)];
    return [...new Map(failed.map(item => [item.idempotencyKey, item])).values()];
  } catch {
    return [];
  }
}

export function clearRejectedWish(item: QueuedWishPayload) {
  try {
    const remaining = rejectedWishes(item.locationId).filter(draft => draft.idempotencyKey !== item.idempotencyKey);
    if (remaining.length) localStorage.setItem(rejectedKey(item.locationId), JSON.stringify(remaining));
    else localStorage.removeItem(rejectedKey(item.locationId));
    const pending = readWishOutbox().find(draft => draft.idempotencyKey === item.idempotencyKey);
    if (pending?.readyAt === Number.MAX_SAFE_INTEGER) remove(pending);
    notifyQueue();
  } catch {
    // The draft remains recoverable on a later visit.
  }
}

function preserveRejectedWish(item: QueuedWishPayload) {
  try {
    const drafts = rejectedWishes(item.locationId);
    if (!drafts.some(draft => draft.idempotencyKey === item.idempotencyKey)) {
      localStorage.setItem(rejectedKey(item.locationId), JSON.stringify([...drafts, item].slice(-10)));
    }
    return true;
  } catch {
    return false;
  }
}

interface PendingWish extends QueuedWishPayload {
  failures: number;
  readyAt: number;
  rateLimited?: boolean;
}

type WishDelivery = { state: "sent"; wish: PublicWish }
  | { state: "queued" | "rate_limited" }
  | { state: "failed"; error?: string };

type NewWish = Omit<QueuedWishPayload, "idempotencyKey">;
const pendingPrefix = OUTBOX_KEY + ":";
export const wishQueueEvent = "christmas-wish-queue";
const cooldownKey = OUTBOX_KEY + "-cooldown";

export function wishCooldownUntil() {
  try { return Number(localStorage.getItem(cooldownKey)) || 0; } catch { return 0; }
}

function notifyQueue() {
  window.dispatchEvent(new Event(wishQueueEvent));
}

function pendingKey(id: string) {
  return pendingPrefix + id;
}

export function readWishOutbox(): PendingWish[] {
  try {
    const found = new Map<string, PendingWish>();
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(pendingPrefix)) continue;
      const item = JSON.parse(localStorage.getItem(key) ?? "null") as PendingWish | null;
      if (item?.idempotencyKey) found.set(item.idempotencyKey, item);
    }
    const legacy: unknown = JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? "[]");
    if (Array.isArray(legacy)) {
      for (const item of legacy) {
        if (item?.idempotencyKey && !found.has(item.idempotencyKey)) {
          found.set(item.idempotencyKey, { ...item, failures: 0, readyAt: 0 });
        }
      }
    }
    return [...found.values()];
  } catch {
    return [];
  }
}

function save(item: PendingWish) {
  localStorage.setItem(pendingKey(item.idempotencyKey), JSON.stringify(item));
  notifyQueue();
}

function remove(item: PendingWish) {
  const legacy: unknown = JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? "[]");
  if (Array.isArray(legacy) && legacy.some(entry => entry?.idempotencyKey === item.idempotencyKey)) {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(legacy.filter(entry => entry?.idempotencyKey !== item.idempotencyKey)));
  }
  localStorage.removeItem(pendingKey(item.idempotencyKey));
  notifyQueue();
}

// Web Locks serialize the operation across tabs. IndexedDB transactions provide the
// fallback lease on browsers without Web Locks. Each lease spans at most one request.
async function withQueueLock<T>(work: () => Promise<T>, ifAvailable = false): Promise<T | undefined> {
  if (navigator.locks) {
    return navigator.locks.request(OUTBOX_KEY, { ifAvailable }, lock => lock ? work() : undefined);
  }
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open("christmas-wish-lock", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("locks");
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  const owner = globalThis.crypto?.randomUUID?.() ?? String(Math.random());
  function lease(release: boolean) {
    return new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction("locks", "readwrite");
      const table = tx.objectStore("locks");
      const lookup = table.get(OUTBOX_KEY);
      let won = false;
      lookup.onsuccess = () => {
        const active = lookup.result as { owner: string; until: number } | undefined;
        if (release) {
          if (active?.owner === owner) table.delete(OUTBOX_KEY);
        } else if (!active || active.until <= Date.now()) {
          table.put({ owner, until: Date.now() + 45000 }, OUTBOX_KEY);
          won = true;
        }
      };
      tx.oncomplete = () => resolve(won);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }
  try {
    let acquired = await lease(false);
    for (let attempt = 0; !acquired && !ifAvailable && attempt < 35; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 500));
      acquired = await lease(false);
    }
    if (!acquired) return undefined;
    try { return await work(); }
    finally { await lease(true); }
  } finally {
    db.close();
  }
}

function retryAfter(value: string | null) {
  if (!value) return 0;
  return /^\d+$/u.test(value) ? Number(value) * 1000 : Math.max(0, Date.parse(value) - Date.now()) || 0;
}

function postpone(item: PendingWish, delay = 0, rateLimited = false): WishDelivery {
  const failures = item.failures + 1;
  const backoff = Math.min(120000, 2000 * 2 ** Math.min(failures - 1, 6));
  save({ ...item, failures, readyAt: Date.now() + Math.max(delay, backoff) + Math.random() * 800, rateLimited });
  return { state: rateLimited ? "rate_limited" : "queued" };
}

async function deliver(item: PendingWish, keepRejected: boolean): Promise<WishDelivery> {
  if (!navigator.onLine || item.readyAt > Date.now()) return { state: item.rateLimited ? "rate_limited" : "queued" };
  const { locationId, anchorIndex, ornamentType, senderName, message, idempotencyKey } = item;
  const payload = { locationId, anchorIndex, ornamentType, senderName, message, idempotencyKey, manage: item.ownerManaged === true };
  const cooldown = wishCooldownUntil();
  if (cooldown > Date.now()) return { state: "rate_limited" };
  let response: Response;
  try {
    const send = () => fetch("/api/wishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    response = await send();
    if (response.status === 428 && item.ownerManaged) response = await send();
  } catch {
    return postpone(item);
  }
  const data: { wish?: PublicWish; error?: string; code?: string } | null = await response.json().catch(() => null);
  if (response.ok && data?.wish) {
    if (item.ownerManaged) rememberWishReference(data.wish);
    if (item.draftRevision) clearWishDraft(locationId, item.draftRevision);
    remove(item);
    return { state: "sent", wish: data.wish };
  }
  if (response.status === 429 && data?.code !== "repeated") {
    const delay = retryAfter(response.headers.get("retry-after")) || 2000;
    localStorage.setItem(cooldownKey, String(Date.now() + delay));
    return postpone(item, delay, true);
  }
  if (response.status >= 500 || response.status === 408 || response.ok) {
    return postpone(item, retryAfter(response.headers.get("retry-after")));
  }
  if (response.status === 428 && item.ownerManaged) return postpone(item);
  if ((keepRejected || item.ownerManaged) && !preserveRejectedWish(item)) {
    // Keep the payload recoverable without ever retrying a permanent rejection.
    save({ ...item, readyAt: Number.MAX_SAFE_INTEGER });
    return { state: "failed", error: data?.error };
  }
  remove(item);
  return { state: "failed", error: data?.error };
}

export async function submitWish(draft: NewWish): Promise<WishDelivery> {
  try {
    return await withQueueLock(async () => {
      const existing = readWishOutbox().find(item => item.readyAt !== Number.MAX_SAFE_INTEGER &&
        item.locationId === draft.locationId && item.anchorIndex === draft.anchorIndex &&
        item.ornamentType === draft.ornamentType && item.senderName === draft.senderName && item.message === draft.message);
      const item = existing ?? { ...draft, ownerManaged: true, createdAt: new Date().toISOString(), idempotencyKey: globalThis.crypto.randomUUID(), failures: 0, readyAt: 0 };
      save(item);
      return deliver(item, false);
    }) ?? { state: "failed" };
  } catch {
    return { state: "failed" };
  }
}

export async function flushWishOutbox(signal: AbortSignal): Promise<PublicWish[]> {
  const synced: PublicWish[] = [];
  for (const { idempotencyKey } of readWishOutbox()) {
    if (signal.aborted || !navigator.onLine) break;
    try {
      const result = await withQueueLock(async () => {
        const item = readWishOutbox().find(draft => draft.idempotencyKey === idempotencyKey);
        if (!item || item.readyAt > Date.now() || signal.aborted) return undefined;
        return deliver(item, true);
      }, true);
      if (result?.state === "sent") synced.push(result.wish);
      if (result?.state === "rate_limited") break;
    } catch {
      break;
    }
  }
  return synced;
}
