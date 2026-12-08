import { publicPage } from "@/lib/siteMetadata";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { LocationPicker } from "@/features/locations/LocationPicker";
import { getLocationWishCounts } from "@/lib/server/locationWishCounts";
import { readCountdownContext } from "@/scenes/countdownNavigation";
import { FESTIVAL_SCENE_COUNT } from "@/config/locations";

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<{ mode?: string; room?: string; preview?: string; message?: string }>;
}) {
  const params = await searchParams;
  const metadata = publicPage("/locations", "เลือกสถานที่ · Festival Locations",
    `เลือกฉากจาก ${FESTIVAL_SCENE_COUNT} สถานที่ในไทยและต่างประเทศ · Explore ${FESTIVAL_SCENE_COUNT} Christmas and New Year scenes.`);
  return params.mode || params.room || params.preview || params.message
    ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

export default async function LocationsPage({ searchParams }: {
  searchParams: Promise<{ mode?: string; from?: string; room?: string; preview?: string; message?: string }>;
}) {
  const { mode, from, room, preview, message } = await searchParams;
  const countdown = mode === "countdown" ? readCountdownContext(room, preview, message) : undefined;
  const wishCounts = await getLocationWishCounts().catch(() => null);
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader backHref="/activities" title={countdown ? "เลือกฉากเคาท์ดาวน์" : "Explore Locations"} />
      <main className="flex flex-1 flex-col">
        <LocationPicker initialLocationId={countdown ? from : undefined} countdown={countdown} wishCounts={wishCounts} />
      </main>
    </div>
  );
}
