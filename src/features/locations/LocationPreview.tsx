"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, ImageOff, MapPin, MessageCircle } from "lucide-react";
import { ShareButton } from "@/components/ui/ShareButton";
import type { FestivalLocation } from "@/config/locations";
import { locationArea } from "./locationSearch";

export function LocationThumbnail({ src, name, compact = false }: { src: string | null; name: string; compact?: boolean }) {
  const [status, setStatus] = useState<"loading" | "ready" | "missing">(src ? "loading" : "missing");
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-lg bg-[var(--night)] ${compact ? "h-12 w-16" : "aspect-video max-h-[40svh] w-full"}`}>
      {src && status !== "missing" && <Image
        src={src} unoptimized={!compact || !src.includes("preview")} alt={compact ? "" : `ภาพตัวอย่างฉาก ${name}`} fill loading="lazy"
        sizes={compact ? "64px" : "(min-width: 1024px) 272px, 90vw"}
        className={compact ? "object-cover" : "object-contain"}
        onLoad={() => setStatus("ready")} onError={() => setStatus("missing")}
      />}
      {status !== "ready" && <div className="absolute inset-0 grid place-content-center gap-1 px-1 text-center text-xs text-[var(--muted)]">
        {status === "missing" ? <><ImageOff size={17} className="mx-auto" aria-hidden="true" /><span className={compact ? "sr-only" : undefined}>ไม่มีภาพตัวอย่าง</span></>
          : <span className={compact ? "sr-only" : undefined}>กำลังโหลดภาพ…</span>}
      </div>}
    </div>
  );
}

export function LocationPreview({ location, destination, wishes, expanded, responsiveInitial, onToggle, onEnter }: {
  location: FestivalLocation; destination: string; wishes?: number;
  expanded: boolean; onToggle: () => void; onEnter: () => void;
  responsiveInitial?: boolean;
}) {
  const swipeStart = useRef<number | null>(null);
  const ignoreClick = useRef(false);

  return (
    <aside className="festival-editor-panel text-[var(--text)]" aria-label="ตัวอย่างสถานที่">
      <div className="flex items-center gap-2">
        <MapPin size={18} className="shrink-0 text-[var(--action)]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold leading-snug">{location.nameTh}</h2>
          <p lang="en" className="text-xs text-[var(--muted)]">{location.nameEn}</p>
        </div>
        <div className="min-[960px]:hidden">
          <button type="button" className="festival-icon-button touch-none" aria-expanded={expanded}
            aria-controls="explorer-preview-details" aria-label={expanded ? "พับตัวอย่างสถานที่" : "ขยายตัวอย่างสถานที่"}
            onPointerDown={event => {
              ignoreClick.current = false;
              if (event.pointerType !== "touch") return;
              swipeStart.current = event.clientY;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerCancel={() => { swipeStart.current = null; }}
            onPointerUp={event => {
              const start = swipeStart.current;
              swipeStart.current = null;
              if (start === null) return;
              const movement = event.clientY - start;
              if (Math.abs(movement) < 32) return;
              ignoreClick.current = true;
              if ((movement < 0) !== expanded) onToggle();
            }}
            onClick={() => {
              if (!ignoreClick.current) onToggle();
              ignoreClick.current = false;
            }}>
            <ChevronDown size={20} className={expanded ? "" : responsiveInitial ? "md:rotate-180" : "rotate-180"} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div id="explorer-preview-details" className={`mt-2 space-y-2 ${expanded ? "" : responsiveInitial ? "md:hidden min-[960px]:block" : "hidden min-[960px]:block"}`}>
        <LocationThumbnail key={location.id} src={location.previewImage} name={location.nameTh} />
        <p className="text-xs font-semibold text-[var(--action)]">{locationArea(location)}</p>
        <p className="text-sm leading-snug text-[var(--muted)]">{location.landmark}</p>
        {wishes !== undefined && <p className="flex items-center gap-2 text-xs text-[var(--text)]">
          <MessageCircle size={15} aria-hidden="true" /> {wishes.toLocaleString("th-TH")} คำอวยพรสาธารณะ
        </p>}
        {location.hasScene && <ShareButton key={destination} url={destination} title={location.nameTh} label="แชร์สถานที่ · Share location" />}
      </div>
      {location.hasScene ? <Link id="explorer-enter-location" href={destination} prefetch={false} onClick={onEnter}
        className="festival-button festival-button-primary mt-2 w-full gap-2 px-3 text-sm">
        ไปที่นี่ <ArrowRight size={17} aria-hidden="true" />
      </Link> : <p className="mt-2 text-sm text-[var(--muted)]">ฉากนี้ยังไม่พร้อมเข้าใช้งาน</p>}
    </aside>
  );
}

