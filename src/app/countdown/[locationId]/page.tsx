import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { CountdownStrip } from "@/components/ui/CountdownStrip";
import { getLocation } from "@/config/locations";
import { getServerClockSnapshot } from "@/lib/server/time";
import { FireworksShow } from "@/scenes/FireworksShow";

export const dynamic = "force-dynamic";

export default async function CountdownPage({
  params,
}: {
  params: Promise<{ locationId: string }>;
}) {
  const { locationId } = await params;
  const location = getLocation(locationId);
  if (!location) notFound();
  const clock = getServerClockSnapshot();

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title={`เคาท์ดาวน์ · ${location.nameTh}`} />
      <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden p-6">
        <Image
          src={location.sceneImage ?? "/assets/scenes/bangkok.webp"}
          alt=""
          fill
          sizes="100vw"
          preload
          className="pointer-events-none object-cover opacity-35"
        />
        <div className="relative z-10 w-full max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--panel)]/95 p-6 shadow-2xl backdrop-blur-md">
          <p className="text-xs font-semibold text-[var(--action)]">
            เวลาอ้างอิงประเทศไทย (Asia/Bangkok · UTC+7)
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[var(--text)] sm:text-3xl">
            เคาท์ดาวน์พร้อมกันที่{location.nameTh}
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            โชว์พลุปีใหม่ 2027 เริ่มอัตโนมัติวันที่ 1 มกราคม 2027 เวลา 00:00 น. นาน 120 วินาที
          </p>
          <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--night)]/80 p-4">
            <CountdownStrip initialNowMs={clock.nowMs} />
          </div>
          <FireworksShow locationId={location.id} locationName={location.nameTh} initialNowMs={clock.nowMs} />
          <div className="mt-5 flex flex-wrap gap-3">
            {location.hasScene && (
              <Link
                href={`/scene/${location.id}`}
                className="inline-flex min-h-11 items-center rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
              >
                เข้าฉาก{location.nameTh}
              </Link>
            )}
            <Link
              href="/locations"
              className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-5 text-sm font-semibold text-[var(--text)] hover:border-[var(--action)]"
            >
              เปลี่ยนสถานที่
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
