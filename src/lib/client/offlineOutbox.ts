"use client";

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

export function enqueueWishOutbox(item: QueuedWishPayload): void {
  if (typeof window === "undefined") return;
  try {
    const current = readWishOutbox();
    if (!current.some((x) => x.idempotencyKey === item.idempotencyKey)) {
      window.localStorage.setItem(OUTBOX_KEY, JSON.stringify([...current, item]));
    }
  } catch {
    // ignore storage errors
  }
}

export async function flushWishOutbox(): Promise<number> {
  const queue = readWishOutbox();
  if (queue.length === 0) return 0;

  const remaining: QueuedWishPayload[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const res = await fetch("/api/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      if (res.ok) {
        synced += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  try {
    window.localStorage.setItem(OUTBOX_KEY, JSON.stringify(remaining));
  } catch {
    // ignore
  }
  return synced;
}
