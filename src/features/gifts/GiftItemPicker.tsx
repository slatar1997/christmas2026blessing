"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { GIFT_LIBRARY_CHANGED, giftLibrarySnapshot, readGiftLibrary, type GiftItemKind } from "./giftLibrary";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(GIFT_LIBRARY_CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(GIFT_LIBRARY_CHANGED, onChange);
  };
}

export function GiftItemPicker({ kind, value, onChange }: {
  kind: GiftItemKind;
  value: string;
  onChange: (token: string) => void;
}) {
  const saved = readGiftLibrary(useSyncExternalStore(subscribe, () => giftLibrarySnapshot(kind), () => "[]"));
  const label = kind === "letters" ? "จดหมายซานต้า" : "ลูกแก้วหิมะ";
  const english = kind === "letters" ? "letter" : "snow globe";
  const selected = saved.some((item) => item.token === value);
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        แนบ{label} · Attach {english}
        <select value={selected ? value : ""} onChange={(event) => onChange(event.target.value)}
          className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal">
          <option value="">{saved.length ? `ไม่แนบ${label} · No ${english}` : `ยังไม่มี${label} · No saved ${english}`}</option>
          {saved.map(({ token, title }) => <option key={token} value={token}>{title || label}</option>)}
        </select>
      </label>
      {!saved.length && <Link href={`/${kind}/new`} target="_blank" rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center self-start text-xs text-[var(--action)]">
        สร้าง{label}ในแท็บใหม่ · Create {english}
      </Link>}
      <details>
        <summary className="cursor-pointer py-1.5 text-xs text-[var(--muted)]">แนบ{label}จากลิงก์เดิม · Use a link</summary>
        <input type="url" aria-label={`ลิงก์${label} · ${english} link`} value={selected ? "" : value}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm" />
      </details>
    </div>
  );
}
