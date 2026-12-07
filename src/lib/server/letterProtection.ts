import { FESTIVAL_DATA_END_MS } from "@/lib/festivalLifecycle";
import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ATTACHMENTS_BUCKET } from "./supabase";

export const LETTER_PRIVATE = { "Cache-Control": "private, no-store" };
export function allowsLetterAttachment(row: { visibility?: string | null; draft_owner?: string | null }, owner: string | null) {
  if (row.visibility === "private") return false;
  if (row.draft_owner) return row.draft_owner === owner;
  return row.visibility === "link" || row.visibility === "public";
}

export const LETTER_TOKEN = /^[A-Za-z0-9_-]{12,64}$/;

function ownerCookie(req: NextRequest, scope: "letter" | "globe" | "gift") {
  return ((req.nextUrl.protocol === "https:" || process.env.VERCEL === "1") ? "__Host-" : "") + "christmas-" + scope + "-owner";
}

export function letterOwner(req: NextRequest, scope: "letter" | "globe" | "gift" = "letter") {
  const value = req.cookies.get(ownerCookie(req, scope))?.value;
  return value && /^[\w-]{43}$/.test(value) ? createHash("sha256").update(value).digest("hex") : null;
}

export function establishLetterOwner(req: NextRequest, scope: "letter" | "globe" | "gift" = "letter") {
  const response = NextResponse.json({ code: "owner_cookie" }, { status: 428, headers: LETTER_PRIVATE });
  response.cookies.set(ownerCookie(req, scope), randomBytes(32).toString("base64url"), {
    httpOnly: true, sameSite: "strict", secure: (req.nextUrl.protocol === "https:" || process.env.VERCEL === "1"), path: "/", maxAge: Math.max(0, Math.floor((FESTIVAL_DATA_END_MS - Date.now()) / 1000)),
  });
  return response;
}

export function isForeignWrite(req: NextRequest) {
  const site = req.headers.get("sec-fetch-site");
  const origin = req.headers.get("origin");
  if (site === "cross-site" || site === "same-site") return true;
  if (origin === null) return false;

  // Next may build nextUrl with the bind hostname. Browsers send the requested host.
  const host = req.headers.get("host");
  if (!host) return origin !== req.nextUrl.origin;
  try {
    return origin !== new URL((process.env.VERCEL === "1" ? "https:" : req.nextUrl.protocol) + "//" + host).origin;
  } catch {
    return true;
  }
}

export class BodyLimitError extends Error {}

export async function boundedBody(req: Request, max: number) {
  if (Number(req.headers.get("content-length")) > max) throw new BodyLimitError();
  const reader = req.body?.getReader();
  if (!reader) throw new TypeError("Missing request body");
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) {
        void reader.cancel().catch(() => {});
        throw new BodyLimitError();
      }
      chunks.push(new Uint8Array(value));
    }
  } finally {
    reader.releaseLock();
  }
  return new Response(new Blob(chunks), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } });
}

export const bodyError = (error: unknown) => NextResponse.json(
  { error: error instanceof BodyLimitError ? "ข้อมูลใหญ่เกินกำหนด · Request too large" : "รูปแบบข้อมูลไม่ถูกต้อง · Invalid request" },
  { status: error instanceof BodyLimitError ? 413 : 400, headers: LETTER_PRIVATE },
);

export function matchesImageType(file: Buffer, type: string) {
  if (type === "image/jpeg") return file.length >= 4 && file[0] === 255 && file[1] === 216 && file[2] === 255;
  if (type === "image/png") return file.length >= 24 && file.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) &&
    file.toString("ascii",12,16) === "IHDR";
  if (type === "image/webp") return file.length >= 20 && file.toString("ascii",0,4) === "RIFF" &&
    file.toString("ascii",8,12) === "WEBP" && ["VP8 ", "VP8L", "VP8X"].includes(file.toString("ascii",12,16)) &&
    file.readUInt32LE(4) === file.length - 8;
  return false;
}

export async function cleanLetterUploads(supabase: SupabaseClient) {
  for (let batch = 0; batch < 16; batch++) {
    const { data, error } = await supabase.rpc("claim_expired_letter_uploads");
    if (error) return false;
    const paths = (data ?? []) as string[];
    if (!paths.length) return true;
    const removed = await supabase.storage.from(ATTACHMENTS_BUCKET).remove(paths);
    if (removed.error) return false;
    const cleared = await supabase.from("letter_uploads").delete().in("path", paths).is("letter_id", null);
    if (cleared.error) return false;
  }
  return true;
}

