"use client";

import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { GiftDraftAttachments } from "./GiftDraftAttachments";
import { GIFT_LIBRARY_CHANGED, giftLibrarySnapshot, readGiftLibrary, type GiftItemKind } from "./giftLibrary";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(GIFT_LIBRARY_CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(GIFT_LIBRARY_CHANGED, onChange);
  };
}

export function GiftItemPicker({ kind, value, onChange, gift }: {
  kind: GiftItemKind;
  value: string;
  onChange: (token: string) => void;
  gift?: string;
}) {
  const saved = readGiftLibrary(useSyncExternalStore(subscribe, () => giftLibrarySnapshot(kind), () => "[]"));
  const titleId = useId();
  const [preview, setPreview] = useState(false);
  const isLetter = kind === "letters";
  const label = isLetter ? "จดหมายซานต้า" : "ลูกแก้วหิมะ";
  const english = isLetter ? "letter" : "snow globe";
  const selected = saved.find((item) => item.token === value);
  const inputClass = "min-h-11 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm";

  return (
    <fieldset className="grid min-w-0 gap-2 rounded-xl border border-[var(--border)] p-3">
      <legend className="px-1 text-sm font-semibold">{label} · {english}</legend>
      {value.trim() && <div className="grid gap-2">
        <p className="text-sm [overflow-wrap:anywhere]">{selected?.title || label} · แนบแล้ว / Attached</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setPreview(true)} aria-haspopup="dialog"
            className="festival-button festival-button-secondary px-3 text-sm">ดู{label} · Preview {english}</button>
          <button type="button" onClick={() => onChange("")}
            className="festival-button festival-button-secondary px-3 text-sm">ลบ{label} · Remove {english}</button>
        </div>
      </div>}
      {saved.length > 0 && <label className="grid min-w-0 gap-1 text-sm font-semibold">
        {value ? "เปลี่ยนของแนบ · Replace" : "เลือกของแนบ · Select"} {english}
        <select value={selected?.token ?? ""} onChange={(event) => onChange(event.target.value)} className={inputClass}>
          <option value="" disabled>เลือก{label} · Choose {english}</option>
          {saved.map(({ token, title }) => <option key={token} value={token}>{title || label}</option>)}
        </select>
      </label>}
      <Link href={`/${kind}/new${gift ? "?gift=" + gift : ""}`}
        className="inline-flex min-h-11 items-center text-sm text-[var(--action)]">
        สร้าง{label} · Create {english}
      </Link>
      <details>
        <summary className="cursor-pointer py-1.5 text-sm text-[var(--muted)]">แนบ{label}จากลิงก์เดิม · Use a link</summary>
        <input type="url" aria-label={`ลิงก์${label} · ${english} link`} value={selected ? "" : value}
          onChange={(event) => onChange(event.target.value)} className={inputClass} />
      </details>
      {preview && <ModalDialog aria-labelledby={titleId} onDismiss={() => setPreview(false)} dismissOnBackdrop
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-auto rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4 text-[var(--text)] backdrop:bg-black/70">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id={titleId} className="font-bold">ดู{label} · Preview {english}</h2>
          <button type="button" onClick={() => setPreview(false)} className="festival-button festival-button-secondary px-3 text-sm">ปิด · Close</button>
        </div>
        <GiftDraftAttachments key={value} letter={isLetter ? value : ""} globe={isLetter ? "" : value} />
      </ModalDialog>}
    </fieldset>
  );
}
