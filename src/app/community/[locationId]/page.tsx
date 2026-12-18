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
      <SiteHeader title="ชุมชนคำอวยพร" />
      <main className="festival-container w-full max-w-3xl flex-1 py-8">
        <div className="festival-section-heading border-b border-[var(--line)] pb-4">
          <div>
            <h2>{location.nameTh}</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{location.landmark}</p>
          </div>
          {location.hasScene && <Link href={`/scene/${location.id}`} prefetch={false}>กลับไปที่ต้นไม้</Link>}
        </div>
        <CommunityWishes key={location.id} locationId={location.id} />
        <Link href="/locations" prefetch={false} className="festival-button festival-button-secondary mt-5 text-sm">
          เลือกพื้นที่อื่น
        </Link>
      </main>
    </div>
  );
}
