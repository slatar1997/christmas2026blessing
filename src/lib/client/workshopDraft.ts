"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const namespace = "festival.draft.v1.";

function writeField(key: string, value: string, initial: string, persistent = false) {
  try {
    const storage = persistent ? localStorage : sessionStorage;
    if (persistent) sessionStorage.removeItem(key);
    if (value === initial) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(value));
  } catch {
    // The editor remains usable when session storage is unavailable.
  }
}

export function useDraftField(
  workshop: string,
  field: string,
  initial: string,
  options?: { enabled?: boolean; persistent?: boolean },
) {
  const [value, update] = useState(initial);
  const changed = useRef(false);
  const key = namespace + workshop + "." + field;
  const enabled = options?.enabled ?? true;
  const persistent = options?.persistent ?? false;

  useEffect(() => {
    if (!enabled) return;
    const frame = window.requestAnimationFrame(() => {
      if (changed.current) return;
      try {
        const storage = persistent ? localStorage : sessionStorage;
        let raw = storage.getItem(key);
        if (persistent) {
          const previous = sessionStorage.getItem(key);
          if (raw === null && previous !== null) {
            storage.setItem(key, previous);
            raw = previous;
          }
          sessionStorage.removeItem(key);
        }
        if (raw === null) return;
        const restored: unknown = JSON.parse(raw);
        if (typeof restored === "string") update(restored);
      } catch {
        // Start from the editor defaults if a draft is unreadable.
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [enabled, key, persistent]);

  const setValue = useCallback((next: string) => {
    changed.current = true;
    update(next);
    if (enabled) writeField(key, next, initial, persistent);
  }, [enabled, initial, key, persistent]);

  return [value, setValue] as const;
}

export function captureWorkshopDraft(workshop: string, persistent = false) {
  const fields = new Map<string, string | null>();
  try {
    const prefix = namespace + workshop + ".";
    const storage = persistent ? localStorage : sessionStorage;
    for (const key of Object.keys(storage)) {
      if (key.startsWith(prefix)) fields.set(key, storage.getItem(key));
    }
  } catch {
    // No stored draft to track.
  }

  return () => {
    try {
      const storage = persistent ? localStorage : sessionStorage;
      for (const [key, savedValue] of fields) {
        if (storage.getItem(key) === savedValue) storage.removeItem(key);
      }
    } catch {
      // Nothing to clear when session storage is unavailable.
    }
  };
}

export function stageGiftAttachment(field: "letterLink" | "globeLink", token: string, gift?: string) {
  const prefix = namespace + (gift ? "gift-edit-" + gift : "gift") + ".";
  writeField(prefix + field, token, "", true);
  writeField(prefix + "step", "1", "0", true);
  if (!gift) writeField(prefix + "receipt", "", "", true);
}

// Refresh a creation receipt when the owner changes the item's visibility or deletes it.
export function updateWorkshopReceipt(workshop: "letter" | "globe" | "gift", token: string, visibility?: string) {
  const key = namespace + workshop + ".receipt";
  try {
    const persistent = workshop === "gift";
    const raw = (persistent ? localStorage.getItem(key) : null) ?? sessionStorage.getItem(key);
    const receipt: unknown = raw === null ? null : JSON.parse(raw);
    if (typeof receipt === "string" && receipt.split(":")[0] === token) {
      writeField(key, visibility ? token + ":" + visibility : "", "", persistent);
    }
  } catch {
    // The owner library remains available when session storage is unavailable.
  }
}
