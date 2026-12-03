"use client";

import type { PublicWish } from "@/features/community/wishes";

export interface QueuedWishPayload {
  locationId: string;
  anchorIndex: number;
  ornamentType: string;
  senderName: string | null;
  message: string;
  idempotencyKey: string;
}

const OUTBOX_KEY = "christmas2027-wish-outbox-v1";

export function readWishOutbox(): QueuedWishPayload[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OUTBOX_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function enqueueWishOutbox(item: QueuedWishPayload): boolean {
  try {
    const current = readWishOutbox();
    if (!current.some((x) => x.idempotencyKey === item.idempotencyKey)) {
      window.localStorage.setItem(OUTBOX_KEY, JSON.stringify([...current, item]));
    }
    return true;
  } catch {
    return false;
  }
}

export function removeQueuedWish(idempotencyKey: string) {
  try {
    const remaining = readWishOutbox().filter((item) => item.idempotencyKey !== idempotencyKey);
    window.localStorage.setItem(OUTBOX_KEY, JSON.stringify(remaining));
  } catch {
    // The server accepts another retry of the same request without creating a new wish.
  }
}

export async function sendWish(item: QueuedWishPayload) {
  const response = await fetch("/api/wishes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
    signal: AbortSignal.timeout(15000),
  });
  let data: { wish?: PublicWish; error?: string } | null = null;
  try {
    const parsed: unknown = await response.json();
    if (parsed && typeof parsed === "object") {
      data = parsed as { wish?: PublicWish; error?: string };
    }
  } catch {
    data = null;
  }
  if (response.ok && data?.wish) {
    removeQueuedWish(item.idempotencyKey);
    return { wish: data.wish };
  }
  const error = typeof data?.error === "string" ? data.error : undefined;
  const rejected =
    response.status >= 400 &&
    response.status < 500 &&
    response.status !== 408 &&
    response.status !== 429;
  return { error, rejected };
}

let pendingFlush: Promise<PublicWish[]> | null = null;

export function flushWishOutbox(): Promise<PublicWish[]> {
  pendingFlush ??= (async () => {
    const synced: PublicWish[] = [];
    for (const item of readWishOutbox()) {
      try {
        const { wish, rejected } = await sendWish(item);
        if (wish) synced.push(wish);
        else if (rejected) removeQueuedWish(item.idempotencyKey);
        else break;
      } catch {
        break;
      }
    }
    return synced;
  })().finally(() => { pendingFlush = null; });
  return pendingFlush;
}
