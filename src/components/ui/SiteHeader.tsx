"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { ShareButton } from "@/components/ui/ShareButton";
import { SoundToggle } from "@/components/ui/SoundToggle";

interface SiteHeaderProps {
  title: string;
}

const NAV_SECTIONS = [
  {
    label: "สถานที่",
    links: [
      { href: "/scene/bangkok", text: "ฉากกรุงเทพมหานคร" },
      { href: "/locations", text: "เลือกสถานที่ (85 แห่ง)" },
    ],
  },
  {
    label: "กิจกรรมคริสต์มาส",
    links: [
      { href: "/scene/bangkok?mode=decorate", text: "ประดับต้นคริสต์มาส" },
      { href: "/letters/new", text: "เขียนจดหมายซานต้า" },
      { href: "/globes/new", text: "สร้างลูกแก้วหิมะ" },
      { href: "/gifts/new", text: "สร้างกล่องของขวัญ" },
      { href: "/community/bangkok", text: "ชุมชนคำอวยพร" },
    ],
  },
  {
    label: "ปีใหม่ 2027",
    links: [
      { href: "/countdown/bangkok", text: "เคาท์ดาวน์และโชว์พลุ 2027" },
    ],
  },
];

export function SiteHeader({ title }: SiteHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--night)]/95 px-3 backdrop-blur-md sm:px-6">
        <Link
          href="/"
          className="font-display flex items-center gap-1.5 text-lg font-bold text-[var(--text)] sm:text-xl"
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

        <h1
          tabIndex={-1}
          className="truncate text-center text-sm font-bold text-[var(--text)] sm:text-base"
        >
          {title}
        </h1>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <SoundToggle />
          <ShareButton title={title} />
          {pathname !== "/activities" && (
            <Link
              href="/activities"
              className="inline-flex min-h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-2.5 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--action)] sm:px-3 sm:text-sm"
            >
              กิจกรรม
            </Link>
          )}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="festival-menu"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#be656e] bg-[var(--accent)] px-3 text-xs font-bold text-[var(--text)] transition hover:bg-[var(--accent-hover)] sm:text-sm"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>เมนู</span>
          </button>
        </div>
      </header>

      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <aside
            id="festival-menu"
            role="dialog"
            aria-modal="true"
            aria-label="เมนูเทศกาล"
            className="flex h-full w-full max-w-sm flex-col overflow-y-auto border-l border-[var(--border)] bg-[var(--panel)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3">
              <h2 className="text-lg font-bold text-[var(--text)]">เมนูเทศกาล</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="ปิดเมนู"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--raised)] text-[var(--text)] hover:border-[var(--action)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-4" aria-label="เมนูหลัก">
              <Link
                href="/activities"
                onClick={() => setOpen(false)}
                className="rounded-xl bg-[var(--raised)] px-3.5 py-2.5 text-sm font-semibold text-[var(--action)] hover:bg-[var(--raised)]/80"
              >
                เลือกกิจกรรมทั้งหมด
              </Link>
              {NAV_SECTIONS.map((section) => (
                <section
                  key={section.label}
                  className="border-t border-[var(--border)] pt-3"
                >
                  <h3 className="mb-1.5 px-2 text-xs font-semibold text-[var(--muted)]">
                    {section.label}
                  </h3>
                  <div className="flex flex-col gap-1">
                    {section.links.map((item) => {
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                            active
                              ? "bg-[var(--raised)] text-[var(--action)]"
                              : "text-[var(--text)] hover:bg-[var(--raised)]"
                          }`}
                        >
                          {item.text}
                        </Link>
                      );
                    })}
                  </div>
                </section>
              ))}
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
