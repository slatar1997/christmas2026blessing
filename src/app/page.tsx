import Link from "next/link";
import { CountdownStrip } from "@/components/ui/CountdownStrip";
import { getServerClockSnapshot } from "@/lib/server/time";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const { nowMs } = getServerClockSnapshot();

  return (
    <main className="relative isolate flex min-h-dvh items-end overflow-hidden bg-[var(--night)] px-5 pb-10 pt-16 sm:items-center sm:px-14">
      <picture className="pointer-events-none absolute inset-0 h-full w-full">
        <source
          media="(max-width: 660px)"
          srcSet="/assets/ui/christmas-village-portrait.webp"
        />
        <img
          src="/assets/ui/christmas-village.webp"
          alt="ซานตาคลอสบนรถเลื่อนที่กวางเรนเดียร์ลากเหนือหมู่บ้านหิมะ"
          className="h-full w-full object-cover object-[50%_40%] sm:object-[58%_48%]"
        />
      </picture>

      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10251ff5] via-[#10251f88] to-transparent sm:bg-gradient-to-r sm:from-[#10251fe0] sm:via-[#10251f66] sm:to-transparent"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-2xl">
        <h1
          lang="en"
          className="font-display mb-6 text-5xl font-bold leading-[0.9] text-[var(--text)] drop-shadow-[0_4px_18px_rgba(16,37,31,0.9)] sm:text-7xl md:text-8xl"
        >
          Christmas &amp;
          <br />
          Happy New Year <span className="text-[var(--action)]">2027</span>
        </h1>

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Link
            href="/activities"
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[var(--accent)] px-6 text-base font-bold text-[var(--text)] shadow-lg transition hover:bg-[var(--accent-hover)]"
          >
            เข้าสู่เทศกาล
          </Link>
          <Link
            href="/locations"
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--panel)]/85 px-5 text-sm font-semibold text-[var(--text)] backdrop-blur-xs transition hover:border-[var(--action)] hover:text-[var(--action)]"
          >
            เลือกสถานที่ (85 แห่ง)
          </Link>
        </div>

        <CountdownStrip initialNowMs={nowMs} />
      </div>
    </main>
  );
}
