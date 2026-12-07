import { ExpiredFestival } from "@/components/ui/FestivalRetention";
import { currentFestivalPhase } from "@/lib/server/festivalAccess";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getLocation } from "@/config/locations";
import { CommunityWishes } from "@/features/community/CommunityWishes";

export const metadata = { robots: { index: false, follow: false } };

export default async function CommunityPage({
  params,
}: {
  params: Promise<{ locationId: string }>;
}) {
  if (currentFestivalPhase() === "expired") return <ExpiredFestival />;
  const { locationId } = await params;
  const location = getLocation(locationId);
  if (!location) notFound();

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title={`ชุมชนคำอวยพร · ${location.nameTh}`} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-xl">
          <p className="text-xs font-semibold text-[var(--action)]">
            {location.landmark}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[var(--text)]">
            ชุมชนคำอวยพร — {location.nameTh}
          </h2>
          <div className="mt-4">
            <CommunityWishes key={location.id} locationId={location.id} />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {location.hasScene && (
              <Link
                href={`/scene/${location.id}`}
                className="inline-flex min-h-11 items-center rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
              >
                กลับไปที่ต้นไม้
              </Link>
            )}
            <Link
              href="/locations"
              className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-5 text-sm font-semibold text-[var(--text)] hover:border-[var(--action)]"
            >
              เลือกพื้นที่อื่น
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
