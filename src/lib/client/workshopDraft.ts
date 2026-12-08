"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const namespace = "festival.draft.v1.";

function writeField(key: string, value: string, initial: string) {
  try {
    if (value === initial) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The editor remains usable when session storage is unavailable.
  }
}

export function useDraftField(
  workshop: string,
  field: string,
  initial: string,
  options?: { enabled?: boolean },
) {
  const [value, update] = useState(initial);
  const changed = useRef(false);
  const key = namespace + workshop + "." + field;
  const enabled = options?.enabled ?? true;

  useEffect(() => {
    if (!enabled) return;
    const frame = window.requestAnimationFrame(() => {
      if (changed.current) return;
      try {
        const raw = sessionStorage.getItem(key);
        if (raw === null) return;
        const restored: unknown = JSON.parse(raw);
        if (typeof restored === "string") update(restored);
      } catch {
        // Start from the editor defaults if a draft is unreadable.
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [enabled, key]);

  const setValue = useCallback((next: string) => {
    changed.current = true;
    update(next);
    if (enabled) writeField(key, next, initial);
  }, [enabled, initial, key]);

  return [value, setValue] as const;
}

export function captureWorkshopDraft(workshop: string) {
  const fields = new Map<string, string | null>();
  try {
    const prefix = namespace + workshop + ".";
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(prefix)) fields.set(key, sessionStorage.getItem(key));
    }
  } catch {
    // No stored draft to track.
  }

  return () => {
    try {
      for (const [key, savedValue] of fields) {
        if (sessionStorage.getItem(key) === savedValue) sessionStorage.removeItem(key);
      }
    } catch {
      // Nothing to clear when session storage is unavailable.
    }
  };
}

// Refresh a creation receipt when the same tab changes the saved item's visibility or deletes it.
export function updateWorkshopReceipt(workshop: "letter" | "globe" | "gift", token: string, visibility?: string) {
  const key = namespace + workshop + ".receipt";
  try {
    const raw = sessionStorage.getItem(key);
    const receipt: unknown = raw === null ? null : JSON.parse(raw);
    if (typeof receipt === "string" && receipt.split(":")[0] === token) {
      writeField(key, visibility ? token + ":" + visibility : "", "");
    }
  } catch {
    // The owner library remains available when session storage is unavailable.
  }
}
