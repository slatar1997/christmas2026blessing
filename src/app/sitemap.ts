import type { MetadataRoute } from "next";
import { LOCATIONS } from "@/config/locations";
import { siteUrl } from "@/lib/siteMetadata";
import { currentFestivalPhase } from "@/lib/server/festivalAccess";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const createdScenes = LOCATIONS.filter(location => location.hasScene);
  const paths = ["/", "/activities", "/locations", ...createdScenes.map(({ id }) => `/countdown/${id}`)];
  if (currentFestivalPhase() !== "expired") {
    paths.push("/letters/new", "/globes/new", "/gifts/new", ...createdScenes.map(({ id }) => `/scene/${id}`));
  }
  return paths.map(path => ({ url: new URL(path, siteUrl()).href }));
}
