import { publicPage } from "@/lib/siteMetadata";
import Link from "next/link";
import { Suspense } from "react";
import { FestivalCounters, FestivalCountersWithData } from "@/components/ui/FestivalCounters";
import { ArrowRight, TreePine } from "lucide-react";
import { CountdownStrip } from "@/components/ui/CountdownStrip";
import { HeaderMusicSlot } from "@/components/ui/HomeMusicPlayer";
import { LandingSnow } from "@/components/ui/LandingSnow";
import { getServerClockSnapshot } from "@/lib/server/time";

export const dynamic = "force-dynamic";

export const metadata = publicPage("/", "คริสต์มาสและปีใหม่ · Christmas & Happy New Year 2027", "ประดับต้นคริสต์มาสและฉลองปีใหม่ใน 96 ฉาก · Decorate Christmas trees and count down to New Year 2027.");

export default function HomePage() {
  return (
    <main className="landing relative isolate flex min-h-dvh flex-col overflow-clip bg-[var(--night)] px-4 sm:px-8">
      <picture className="pointer-events-none absolute inset-0">
        <source media="(max-width: 660px) and (min-resolution: 2dppx)" srcSet="/assets/ui/christmas-village-portrait-2k.webp" />
        <source media="(max-width: 660px)" srcSet="/assets/ui/christmas-village-portrait.webp" />
        <img
          src="/assets/ui/christmas-village.webp"
          alt=""
          fetchPriority="high"
          className="h-full w-full object-cover object-[50%_40%] sm:object-center"
        />
      </picture>
      <div className="landing-shade pointer-events-none absolute inset-0" aria-hidden="true" />
      <LandingSnow />

      <header className="relative z-20 flex items-center justify-between gap-2 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <span lang="en" className="flex min-h-11 items-center gap-2 font-display text-lg font-bold text-[var(--action)] sm:text-xl">
          <TreePine size={18} aria-hidden="true" />
          Christmas 2026
        </span>
        <HeaderMusicSlot />
      </header>

      <section className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-4 py-7 text-center sm:gap-5 sm:py-10">
        <h1 lang="en" className="font-display font-bold leading-[0.98]">
          <span className="block text-[clamp(2.6rem,8.6vw,6.25rem)] text-[var(--action)]">Merry Christmas</span>
          <span className="mt-2 block text-[clamp(1.55rem,4.5vw,3.5rem)] text-[var(--text)]">&amp; Happy New Year 2027</span>
        </h1>
        <div>
          <p lang="en" className="font-display text-lg font-bold text-[var(--text)] sm:text-2xl">A little magic, a wish, a memory.</p>
          <p className="mt-0.5 text-sm text-[var(--text)]">มนตร์เล็ก ๆ คำอวยพร และความทรงจำ</p>
        </div>

        <CountdownStrip initialNowMs={getServerClockSnapshot().nowMs} presentation="cards" />

        <Link href="/activities" className="festival-button festival-button-primary gap-2 px-5">
          <span lang="en">Explore the Festival</span>
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>

      <div className="relative mx-auto w-full max-w-3xl pb-[calc(env(safe-area-inset-bottom)+1rem)] sm:pb-6">
        <Suspense fallback={<FestivalCounters />}>
          <FestivalCountersWithData />
        </Suspense>
      </div>
    </main>
  );
}

