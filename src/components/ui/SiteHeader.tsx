"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, Gift, Mail, MapPin, Menu, Snowflake, Sparkles, TreePine, X } from "lucide-react";
import { useState } from "react";
import { ACTIVITIES, FESTIVAL_EXPERIENCE } from "@/config/activities";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { HeaderMusicSlot } from "@/components/ui/HomeMusicPlayer";

const activityIcons = { tree: TreePine, locations: MapPin, letter: Mail, globe: Snowflake, gift: Gift, countdown: Sparkles };
const workshopRoutes = /^\/(activities|letters|globes|gifts)(\/|$)/;

interface SiteHeaderProps {
  title?: string;
  countdownLocationId?: string;
  backHref?: string;
}

export function SiteHeader({ title, countdownLocationId, backHref }: SiteHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function isSection(section: typeof FESTIVAL_EXPERIENCE[number]["section"]) {
    if (section === "scene") return /^\/(scene|community)(\/|$)/.test(pathname);
    if (section === "workshops") return workshopRoutes.test(pathname);
    return pathname === "/locations";
  }

  return (
    <>
      <header className="festival-header">
        <div className="festival-header-inner">
          <div className="festival-header-brand">
            {backHref && <Link href={backHref} aria-label="ย้อนกลับไปหน้ากิจกรรม" className="festival-icon-button shrink-0">
              <ChevronLeft size={19} aria-hidden="true" />
            </Link>}
            <Link href="/" className="festival-brand" aria-label="หน้าแรกเทศกาล" aria-current={pathname === "/" ? "page" : undefined}>
              <Sparkles size={19} aria-hidden="true" />
              <span lang="en">Christmas <span>2026</span></span>
            </Link>
          </div>

          <nav className="festival-primary-nav" aria-label="เส้นทางหลัก">
            {FESTIVAL_EXPERIENCE.map(({ href, title: label, section }) => (
              <Link key={href} href={href} prefetch={false} aria-current={isSection(section) ? "location" : undefined}>
                {label}
              </Link>
            ))}
          </nav>

          {title && <h1 tabIndex={-1} className="festival-page-title">{title}</h1>}
          <div className="festival-header-actions">
            <HeaderMusicSlot />
            <button type="button" className="festival-icon-button festival-menu-trigger" onClick={() => setOpen(true)}
              aria-label="เมนู" aria-expanded={open} aria-controls={open ? "festival-menu" : undefined}>
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <ModalDialog id="festival-menu" aria-labelledby="festival-menu-title" onDismiss={() => setOpen(false)} dismissOnBackdrop
          className="festival-menu">
          <div className="flex items-center justify-between gap-4">
            <h2 id="festival-menu-title" className="text-lg">เมนูเทศกาล</h2>
            <button type="button" className="festival-icon-button" aria-label="ปิดเมนู" onClick={() => setOpen(false)}>
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="เมนูหลัก">
            <ul className="festival-menu-primary">
              {FESTIVAL_EXPERIENCE.map(({ href, title: label, section }) => (
                <li key={href}>
                  <Link href={href} prefetch={false} onClick={() => setOpen(false)} aria-current={isSection(section) ? "location" : undefined}>
                    {label}<ChevronRight size={17} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="festival-menu-activities">
              {ACTIVITIES.filter(({ id }) => id !== "locations").map(({ href, title: label, id }) => {
                const destination = countdownLocationId && id === "countdown" ? `/countdown/${countdownLocationId}` : href;
                const base = destination.split("?")[0];
                const Icon = activityIcons[id];
                const active = pathname === base || (id === "countdown" && pathname.startsWith("/countdown/"));
                return (
                  <li key={href}><Link href={destination} prefetch={false} onClick={() => setOpen(false)} aria-current={active ? "location" : undefined}>
                    <Icon size={18} aria-hidden="true" /><span>{label}</span><ChevronRight size={17} aria-hidden="true" />
                  </Link></li>
                );
              })}
            </ul>
          </nav>
        </ModalDialog>
      )}
    </>
  );
}
