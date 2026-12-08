import "server-only";
import { createHash } from "node:crypto";
import { getSceneAnchorLimit } from "@/config/treeAnchorConfig";
import type { FestivalLocation } from "@/config/locations";
import { getOrnamentVariant } from "@/features/community/ornaments";
import type { CountdownTreeSnapshot, TreeSnapshot } from "@/features/community/wishes";
import { FESTIVAL_DATA_END_MS } from "@/lib/festivalLifecycle";
import { NEW_YEAR_2027_MS } from "./time";
import { getSupabaseAdmin } from "./supabase";

const CACHE_TTL_MS = 60_000;
const cache = new Map<string, CountdownTreeSnapshot>();
const pending = new Map<string, Promise<CountdownTreeSnapshot | null>>();

async function loadSnapshot(location: FestivalLocation) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const startedAt = Date.now();
  const capacity = getSceneAnchorLimit(location);
  const hex = createHash("sha256").update(location.id).digest("hex");
  const pivot = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32)].join("-");
  const { data, error } = await supabase.rpc("read_community_tree", {
    p_location_id: location.id,
    p_capacity: capacity,
    p_pivot: pivot,
    p_keep: [],
  });
  if (error || !Array.isArray(data?.wishes)) return null;
  const tree = data as TreeSnapshot;
  const ornaments = new Map<number, string>();
  for (const { anchor_index, ornament_type } of tree.wishes) {
    if (Number.isInteger(anchor_index) && anchor_index >= 0 && anchor_index < capacity && getOrnamentVariant(ornament_type)) {
      ornaments.set(anchor_index, ornament_type);
    }
  }
  const level = tree.growth?.level ?? 1;
  const snapshot: CountdownTreeSnapshot = {
    ornaments: Array.from(ornaments, ([anchor, type]) => ({ anchor, type })),
    level: Number.isInteger(level) && level >= 1 && level <= 6 ? level : 1,
    expiresAt: Math.min(startedAt + CACHE_TTL_MS, startedAt < NEW_YEAR_2027_MS ? NEW_YEAR_2027_MS : FESTIVAL_DATA_END_MS),
  };
  if (snapshot.expiresAt <= Date.now()) return null;
  cache.set(location.id, snapshot);
  return snapshot;
}

export async function readCountdownTree(location: FestivalLocation) {
  const cached = cache.get(location.id);
  if (cached && cached.expiresAt > Date.now()) return cached;
  const inFlight = pending.get(location.id);
  if (inFlight) return inFlight;
  const request = loadSnapshot(location).finally(() => pending.delete(location.id));
  pending.set(location.id, request);
  return request;
}
