import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ATTACHMENTS_BUCKET } from "./supabase";

export async function runFestivalCleanup(sb: SupabaseClient, dryRun: boolean) {
  if (dryRun) {
    const { data, error } = await sb.rpc("festival_cleanup_report").abortSignal(AbortSignal.timeout(8000));
    return error ? { status: "failed" as const } : { status: "dry_run" as const, records: data };
  }

  let removedRecords = 0;
  let removedFiles = 0;
  const deadline = performance.now() + 20_000;
  for (let batch = 0; batch < 32 && performance.now() < deadline; batch++) {
    const lease = randomUUID();
    const { data, error } = await sb.rpc("festival_cleanup_batch", { p_lease: lease }).abortSignal(AbortSignal.timeout(4000));
    if (error) return { status: "failed", removedRecords, removedFiles };
    if (data?.status === "records") {
      removedRecords += data.removed;
    } else if (data?.status === "storage") {
      const { error: removed } = await sb.storage.from(ATTACHMENTS_BUCKET).remove(data.paths);
      const { data: count, error: finishError } = await sb.rpc("festival_finish_storage", {
        p_lease: lease, p_success: !removed,
      }).abortSignal(AbortSignal.timeout(4000));
      if (removed || finishError || count !== data.paths.length) return { status: "failed", removedRecords, removedFiles };
      removedFiles += count;
    } else if (["done", "busy", "too_early"].includes(data?.status)) {
      return { status: data.status as "done" | "busy" | "too_early", removedRecords, removedFiles };
    } else {
      return { status: "failed", removedRecords, removedFiles };
    }
  }
  return { status: "pending" as const, removedRecords, removedFiles };
}
