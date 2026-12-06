import type { FestivalLocation } from "./locations";

export const TREE_ANCHOR_COUNT = 12;
export const TREE_ANCHOR_MAX = 32;
export type TreeAnchor = readonly [x: number, y: number];

// Array indices are saved in wishes.anchor_index. Extend by appending IDs and their normalized coordinates.
const DEFAULT_TREE_ANCHORS = [
  [0.46, 0.21], [0.62, 0.33], [0.36, 0.39], [0.52, 0.49],
  [0.73, 0.56], [0.26, 0.65], [0.53, 0.76], [0.77, 0.85],
  [0.5, 0.11], [0.49, 0.35], [0.31, 0.52], [0.66, 0.47],
] as const;

export function getTreeAnchors(location: FestivalLocation) {
  return location.ornamentAnchorPoints ?? DEFAULT_TREE_ANCHORS;
}
