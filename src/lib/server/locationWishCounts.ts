import "server-only";
import { currentFestivalPhase } from "@/lib/server/festivalAccess";
import { unstable_cache } from "next/cache";
import { getSupabaseAdmin } from "@/lib/server/supabase";

const batchSize = 500;

async function readCounts() {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const signal = AbortSignal.timeout(3500);
  const aggregate = await supabase.rpc("read_location_public_wish_counts").abortSignal(signal);
  if (!aggregate.error && aggregate.data && typeof aggregate.data === "object" && !Array.isArray(aggregate.data)) {
    return aggregate.data as Record<string, number>;
  }
  // Keep the existing explorer usable while a deployment still has the previous schema.
  if (aggregate.error?.code !== "PGRST202" && aggregate.error?.code !== "42883") {
    throw new Error("Location wish counts unavailable");
  }

  const counts: Record<string, number> = Object.create(null);
  for (let start = 0; start < 20_000; start += batchSize) {
    const { data, error } = await supabase.from("wishes")
      .select("location_id")
      .eq("is_public", true)
      .order("id")
      .range(start, start + batchSize - 1)
      .abortSignal(signal);
    if (error || !data) throw new Error("Location wish counts unavailable");
    for (const row of data) counts[row.location_id] = (counts[row.location_id] ?? 0) + 1;
    if (data.length < batchSize) return { ...counts };
  }
  throw new Error("Location wish counts exceeded the explorer read limit");
}



const cached = unstable_cache(readCounts, ["festival-public-location-counts"], { revalidate: 60 });
let countsInFlight: ReturnType<typeof readCounts> | undefined;

export function getLocationWishCounts() {
  if (currentFestivalPhase() === "expired") return Promise.resolve(null);
  return countsInFlight ??= cached().finally(() => { countsInFlight = undefined; });
}
