
import type { FestivalLocation } from "./locations";
import { TREE_ANCHOR_COUNT, TREE_ANCHOR_MAX, type TreeAnchor } from "./tree";
import { getSceneVariants } from "@/scenes/sceneFraming";
import calibration from "./treeAnchorCalibration.json";

const limits: Record<string, number> = calibration.limits;
const points: Record<string, number[][]> = calibration.images;

function calibratedCapacity(locationId: string, variants: ReturnType<typeof getSceneVariants>) {
  if (!variants.length) return TREE_ANCHOR_COUNT;
  const available = Math.min(...variants.map(({ image }) => points[image]?.length ?? 0));
  return Math.min(TREE_ANCHOR_COUNT + 4 * Math.floor(available / 4), limits[locationId] ?? TREE_ANCHOR_MAX);
}

export function getSceneAnchorLimit(location: FestivalLocation) {
  return calibratedCapacity(location.id, getSceneVariants(location));
}

export function getSceneAnchorConfig(location: FestivalLocation) {
  const variants = getSceneVariants(location);
  const cap = calibratedCapacity(location.id, variants);
  const images: Record<string, TreeAnchor[]> = {};
  for (const { image } of variants) {
    images[image] = (points[image] ?? []).slice(0, cap - TREE_ANCHOR_COUNT).map(([x, y]) => [x, y]);
  }
  return { cap, images };
}

