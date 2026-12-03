import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getLocation } from "@/config/locations";
import { SceneExperience } from "@/scenes/SceneExperience";

export default async function ScenePage({
  params,
  searchParams,
}: {
  params: Promise<{ locationId: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const { locationId } = await params;
  const { mode } = await searchParams;
  const location = getLocation(locationId);

  if (!location || !location.hasScene) {
    notFound();
  }

  const initialMode =
    mode === "decorate" || mode === "community" ? mode : "scene";

  return (
    <div className="relative h-dvh overflow-hidden bg-[var(--night)]">
      <div className="absolute inset-x-0 top-0 z-40">
        <SiteHeader title={`ฉาก${location.nameTh}`} />
      </div>
      <SceneExperience key={location.id} location={location} initialMode={initialMode} />
    </div>
  );
}
