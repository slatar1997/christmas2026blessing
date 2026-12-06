
"use client";

import { useEffect, useState } from "react";
import type { PublicWish } from "@/features/community/wishes";
import { TREE_ANCHOR_MAX } from "@/config/tree";
import { getOrnamentVariant } from "@/features/community/ornaments";

export const wishDraftEvent = "christmas-wish-draft";
export const wishReferencePrefix = "christmas2027-wish-reference:";
const draftKey = (locationId: string) => "christmas2027-wish-draft:" + locationId;

export type WishDraft = {
  revision: string;
  anchorIndex: number | null;
  ornamentType: string;
  senderName: string;
  message: string;
};

const EMPTY: WishDraft = { revision: "", anchorIndex: null, ornamentType: "cranberry", senderName: "", message: "" };

function readDraft(locationId: string): WishDraft {
  try {
    const draft = JSON.parse(localStorage.getItem(draftKey(locationId)) ?? "null") as WishDraft | null;
    if (!draft || typeof draft.revision !== "string" || typeof draft.senderName !== "string" ||
        typeof draft.message !== "string" || !getOrnamentVariant(draft.ornamentType) ||
        (draft.anchorIndex !== null && (!Number.isInteger(draft.anchorIndex) || draft.anchorIndex < 0 || draft.anchorIndex >= TREE_ANCHOR_MAX))) return EMPTY;
    return draft;
  } catch {
    return EMPTY;
  }
}

export function clearWishDraft(locationId: string, revision: string) {
  try {
    if (readDraft(locationId).revision !== revision) return;
    localStorage.removeItem(draftKey(locationId));
    window.dispatchEvent(new Event(wishDraftEvent));
  } catch {
    // Draft storage may be disabled.
  }
}

export function rememberWishReference(wish: PublicWish) {
  try {
    localStorage.setItem(wishReferencePrefix + wish.id, wish.location_id);
  } catch {
    // The owner can still recover the wish through the server-side ownership index.
  }
}

export function useWishDraft(locationId: string) {
  const [entry, setEntry] = useState({ locationId, draft: EMPTY });
  const draft = entry.locationId === locationId ? entry.draft : EMPTY;
  useEffect(() => {
    let mounted = true;
    const restore = () => { if (mounted) setEntry({ locationId, draft: readDraft(locationId) }); };
    const onStorage = (event: StorageEvent) => { if (!event.key || event.key === draftKey(locationId)) restore(); };
    queueMicrotask(restore);
    window.addEventListener(wishDraftEvent, restore);
    window.addEventListener("storage", onStorage);
    return () => {
      mounted = false;
      window.removeEventListener(wishDraftEvent, restore);
      window.removeEventListener("storage", onStorage);
    };
  }, [locationId]);

  function update(patch: Partial<Omit<WishDraft, "revision">>) {
    const stored = readDraft(locationId);
    const next = { ...(stored.revision ? stored : draft), ...patch, revision: crypto.randomUUID() };
    try { localStorage.setItem(draftKey(locationId), JSON.stringify(next)); } catch { /* Keep the in-memory draft. */ }
    setEntry({ locationId, draft: next });
  }

  function clear(revision: string) {
    clearWishDraft(locationId, revision);
    setEntry(previous => previous.draft.revision === revision ? { locationId, draft: EMPTY } : previous);
  }

  return { draft, update, clear };
}

