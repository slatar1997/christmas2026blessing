"use client";

import { useEffect, useState } from "react";

export function useUnsavedDraft(snapshot: string, enabled = true) {
  const [saved, setSaved] = useState(snapshot);
  const dirty = enabled && snapshot !== saved;

  useEffect(() => {
    if (!dirty) return;

    function warnOnUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", warnOnUnload);
    return () => window.removeEventListener("beforeunload", warnOnUnload);
  }, [dirty]);

  return setSaved;
}

