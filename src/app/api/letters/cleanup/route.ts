import { timingSafeEqual } from "node:crypto";
import { ATTACHMENTS_BUCKET, getSupabaseAdmin } from "@/lib/server/supabase";
import { cleanLetterUploads, LETTER_PRIVATE } from "@/lib/server/letterProtection";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const supplied = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + (secret ?? ""));
  if (!secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return new Response(null, { status: 401, headers: LETTER_PRIVATE });
  }
  const sb = getSupabaseAdmin();
  const cleaned = sb && await cleanLetterUploads(sb);
  if (!cleaned || !sb) return new Response(null, { status: 503, headers: LETTER_PRIVATE });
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

