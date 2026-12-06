import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getSceneAnchorConfig } from "@/config/treeAnchorConfig";
import { getLocation } from "@/config/locations";
import { SceneExperience } from "@/scenes/SceneExperience";

export default async function ScenePage({
  params,
  searchParams,
}: {
  params: Promise<{ locationId: string }>;
  searchParams: Promise<{ mode?: string; wish?: string | string[] }>;
}) {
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
