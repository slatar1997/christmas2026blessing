import "server-only";
import { getSupabaseAdmin } from "@/lib/server/supabase";

const batchSize = 500;

export async function getLocationWishCounts() {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const counts: Record<string, number> = Object.create(null);
  const signal = AbortSignal.timeout(3500);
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

