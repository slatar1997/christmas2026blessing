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

    function warnOnLink(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;

      const destination = new URL(anchor.href);
      if (destination.origin !== location.origin || (destination.pathname === location.pathname && destination.search === location.search)) return;
      if (!window.confirm("คุณมีงานที่ยังไม่ได้บันทึก ต้องการออกจากหน้านี้ไหม?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener("beforeunload", warnOnUnload);
    document.addEventListener("click", warnOnLink, true);
    return () => {
      window.removeEventListener("beforeunload", warnOnUnload);
      document.removeEventListener("click", warnOnLink, true);
    };
  }, [dirty]);

  return setSaved;
}

