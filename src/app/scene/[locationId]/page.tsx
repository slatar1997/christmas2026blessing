import { ExpiredFestival } from "@/components/ui/FestivalRetention";
import { currentFestivalPhase } from "@/lib/server/festivalAccess";
import { publicPage } from "@/lib/siteMetadata";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getSceneAnchorConfig } from "@/config/treeAnchorConfig";
import { getLocation } from "@/config/locations";
import { SceneExperience } from "@/scenes/SceneExperience";

export async function generateMetadata({ params, searchParams }: {
  params: Promise<{ locationId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const location = getLocation((await params).locationId);
  if (!location?.hasScene) return { robots: { index: false, follow: false } };
  const query = await searchParams;
  const metadata = publicPage(`/scene/${location.id}`,
    `ฉากคริสต์มาส ${location.nameTh} · ${location.nameEn}`, `ประดับต้นคริสต์มาสและอ่านคำอวยพรที่${location.nameTh} · Visit the Christmas scene in ${location.nameEn}.`, location.previewImage ?? undefined);
  return query.wish !== undefined || query.mode !== undefined
    ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

export default async function ScenePage({
  params,
  searchParams,
}: {
  params: Promise<{ locationId: string }>;
  searchParams: Promise<{ mode?: string; wish?: string | string[] }>;
}) {
  if (currentFestivalPhase() === "expired") return <ExpiredFestival />;
  const { locationId } = await params;
  const { mode, wish } = await searchParams;
  const location = getLocation(locationId);

  if (!location || !location.hasScene) {
    notFound();
  }

  const initialMode =
    mode === "decorate" || mode === "community" ? mode : "scene";

  return (
    <SceneExperience key={location.id} location={location} anchorConfig={getSceneAnchorConfig(location)} initialMode={initialMode}
      sharedWishId={typeof wish === "string" && wish.length <= 36 ? wish : wish === undefined ? undefined : ""}
      header={<SiteHeader title={"ฉาก" + location.nameTh} countdownLocationId={location.id} />} />
  );
}
