"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, Menu, X } from "lucide-react";
import { useState } from "react";
import { ACTIVITIES } from "@/config/activities";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { HeaderMusicSlot } from "@/components/ui/HomeMusicPlayer";

interface SiteHeaderProps {
  title: string;
  countdownLocationId?: string;
  backHref?: string;
}

export function SiteHeader({ title, countdownLocationId, backHref }: SiteHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--night)]/95 px-3 backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 shrink-0 items-center gap-1">
        {backHref && <Link href={backHref} aria-label="ย้อนกลับไปหน้ากิจกรรม" title="ย้อนกลับไปหน้ากิจกรรม" className="festival-icon-button shrink-0">
          <ChevronLeft size={18} aria-hidden="true" />
          <span aria-hidden="true" className="text-[var(--action)] sm:hidden">✦</span>
        </Link>}
        <Link
          href="/"
          className={`font-display min-h-11 min-w-11 items-center gap-1.5 text-lg font-bold text-[var(--text)] sm:text-xl ${backHref ? "hidden sm:flex" : "flex"}`}
          aria-label="กลับหน้าแรก"
        >
          <span className="text-[var(--action)]" aria-hidden="true">
            ✦
          </span>
          <span lang="en" className="hidden sm:inline">
            Christmas &amp; New Year{" "}
            <span className="text-[var(--action)]">2027</span>
          </span>
        </Link>
        </div>

        <h1
          tabIndex={-1}
          className="truncate text-center text-sm font-bold text-[var(--text)] sm:text-base"
        >
          {title}
        </h1>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <HeaderMusicSlot />
          {pathname !== "/activities" && !backHref && (
            <Link
              href="/activities"
              className="festival-button festival-button-secondary px-2.5 text-xs sm:px-3 sm:text-sm"
            >
              กิจกรรม
            </Link>
          )}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="เมนู"
            aria-expanded={open}
            aria-controls="festival-menu"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#be656e] bg-[var(--accent)] px-3 text-xs font-bold text-[var(--text)] transition hover:bg-[var(--accent-hover)] sm:text-sm"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span className={backHref ? "hidden sm:inline" : undefined}>เมนู</span>
          </button>
        </div>
      </header>

      {open && (
        <ModalDialog
          id="festival-menu"
          aria-label="เมนูเทศกาล"
          onDismiss={() => setOpen(false)}
          dismissOnBackdrop
          className="fixed inset-y-0 right-0 left-auto m-0 h-dvh rounded-l-[var(--radius-modal)] max-h-none w-full max-w-sm overflow-y-auto border-l border-[var(--border)] bg-[var(--panel)] p-5 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-xs"
        >
          <div className="flex items-center justify-between pb-3">
            <h2 className="text-lg font-bold text-[var(--text)]">เมนูเทศกาล</h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="ปิดเมนู" title="ปิดเมนู"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--raised)] text-[var(--text)] hover:border-[var(--action)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-1" aria-label="เมนูหลัก">
            {ACTIVITIES.map(({ href, shortTitle: label }) => {
              const destination = countdownLocationId && href === "/countdown/bangkok"
                ? `/countdown/${countdownLocationId}`
                : href;
              const active = pathname === destination;
              return (
                <Link
                  key={href}
                  href={destination}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[var(--raised)] text-[var(--action)]"
                      : "text-[var(--text)] hover:bg-[var(--raised)]"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </ModalDialog>
      )}
    </>
  );
}
