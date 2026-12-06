import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { CountdownStrip } from "@/components/ui/CountdownStrip";
import { getLocation } from "@/config/locations";
import { FIREWORKS_DURATION_MS, getServerClockSnapshot } from "@/lib/server/time";
import { FireworksShow } from "@/scenes/FireworksShow";
import { readCountdownContext } from "@/scenes/countdownNavigation";

export const dynamic = "force-dynamic";

export default async function CountdownPage({
  params,
  searchParams,
}: {
  params: Promise<{ locationId: string }>;
  searchParams: Promise<{ room?: string; preview?: string; message?: string }>;
}) {
  const { locationId } = await params;
  const location = getLocation(locationId);
  if (!location) notFound();
  const clock = getServerClockSnapshot();
  const { room, preview, message } = await searchParams;
  const context = readCountdownContext(room, preview, message);
  const previewStart = context.previewStart;
  const activePreview = previewStart !== undefined && previewStart <= clock.nowMs + 2000 &&
    clock.nowMs - previewStart < FIREWORKS_DURATION_MS ? previewStart : null;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title={`เคาท์ดาวน์ · ${location.nameTh}`} countdownLocationId={location.id} />
      <main className="relative isolate flex min-h-[calc(100svh-3.5rem)] flex-1 flex-col items-center justify-end overflow-hidden px-4 pb-5 pt-[clamp(14rem,38vh,24rem)] sm:px-6 sm:pb-8">
        <picture className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#254b75] via-[#283d3c] to-[#392f2c]">
          {location.portraitImage && <source media="(orientation: portrait)" srcSet={location.portraitImage} />}
          <img src={location.decorateLandscape?.image ?? location.sceneImage ?? "/assets/scenes/bangkok-landmark-landscape.webp"} alt="" fetchPriority="high"
            className="h-full w-full object-contain" />
        </picture>
        <FireworksShow key={location.id} locationId={location.id} locationName={location.nameTh}
          initialNowMs={clock.nowMs} initialRoom={context.room} initialPreview={activePreview}
          initialMessage={activePreview === null ? "" : context.message ?? ""}>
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
        </FireworksShow>
      </main>
    </div>
  );
}
