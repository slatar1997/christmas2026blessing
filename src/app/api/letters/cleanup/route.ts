import { festivalPhase } from "@/lib/festivalLifecycle";
import { runFestivalCleanup } from "@/lib/server/festivalCleanup";
import { timingSafeEqual } from "node:crypto";
import { ATTACHMENTS_BUCKET, getSupabaseAdmin } from "@/lib/server/supabase";
import { cleanLetterUploads, LETTER_PRIVATE } from "@/lib/server/letterProtection";

export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const supplied = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + (secret ?? ""));
  if (!secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return new Response(null, { status: 401, headers: LETTER_PRIVATE });
  }
  const sb = getSupabaseAdmin();
  if (!sb) return new Response(null, { status: 503, headers: LETTER_PRIVATE });
  const params = new URL(req.url).searchParams;
  const dryRun = params.get("dryRun") === "1";
  const expiredFestival = festivalPhase(Date.now()) === "expired";
  if (!dryRun && !expiredFestival && params.get("festival") === "1") {
    return Response.json({ status: "too_early" }, { status: 403, headers: LETTER_PRIVATE });
  }
  if (dryRun || expiredFestival) {
    const result = await runFestivalCleanup(sb, dryRun);
    const status = result.status === "failed" ? 503 : result.status === "too_early" ? 403 :
      result.status === "pending" || result.status === "busy" ? 202 : 200;
    if (status === 503) console.error("Festival cleanup batch failed");
    return Response.json(result, { status, headers: LETTER_PRIVATE });
  }
  const cleaned = await cleanLetterUploads(sb);
  if (!cleaned) return new Response(null, { status: 503, headers: LETTER_PRIVATE });
  const expired = await sb.rpc("claim_expired_gift_uploads");
  if (expired.error) return new Response(null, { status: 503, headers: LETTER_PRIVATE });
  const paths = (expired.data ?? []) as string[];
  if (paths.length) {
    const removed = await sb.storage.from(ATTACHMENTS_BUCKET).remove(paths);
    if (removed.error) return new Response(null, { status: 503, headers: LETTER_PRIVATE });
    const cleared = await sb.from("gift_uploads").delete().in("path",paths).is("gift_id",null);
    if (cleared.error) return new Response(null, { status: 503, headers: LETTER_PRIVATE });
  }
  return new Response(null, { status: 204, headers: LETTER_PRIVATE });
}

