import { restrictFestivalContent } from "@/lib/server/festivalAccess";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/server/supabase";

import { isLetterRequestKey, letterDigest, readLetterFields } from "@/lib/server/letterFields";
import { bodyError, boundedBody, establishLetterOwner, isForeignWrite, letterOwner, LETTER_PRIVATE } from "@/lib/server/letterProtection";
import { wishActor } from "@/lib/server/wishProtection";

export async function POST(req: NextRequest) {
  const restricted = restrictFestivalContent("write");
  if (restricted) return restricted;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "ยังไม่ได้เชื่อมต่อ Supabase (Workflow 3)" },
      { status: 503 }
    );
  }

  if (isForeignWrite(req)) return NextResponse.json({}, { status: 403 });
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return NextResponse.json({}, { status: 415 });
  const owner = letterOwner(req);
  if (!owner) return establishLetterOwner(req);
  let body: Record<string, unknown>;
  try {
    body = await (await boundedBody(req, 8192)).json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new TypeError();
  } catch (error) {
    return bodyError(error);
  }

  const fields = readLetterFields(body);
  if (fields instanceof NextResponse) return fields;
  const key = body.idempotencyKey;
  if (!isLetterRequestKey(key)) return NextResponse.json({ error: "รหัสคำขอไม่ถูกต้อง · Invalid request ID" }, { status: 400, headers: LETTER_PRIVATE });

  const { data, error } = await supabase.rpc("save_protected_letter", {
    p_actor: wishActor(req.headers), p_owner: owner, p_key: key, p_digest: letterDigest(fields), p_data: { ...fields, share_token: crypto.randomBytes(12).toString("base64url") },
  });
  if (!error && data?.status === "saved") {
    return NextResponse.json({ token: data.token }, { status: 201, headers: LETTER_PRIVATE });
  }
  const status = data?.status === "limited" ? 429 : data?.status === "attachment" || data?.status === "conflict" ? 409 : 503;
  const messageText = status === 429 ? "บันทึกถี่เกินไป ลองใหม่ภายหลัง · Too many requests" :
    data?.status === "attachment" ? "รูปแนบหมดอายุหรือใช้ไม่ได้ กรุณาเลือกรูปใหม่ · Replace unavailable photos" :
    status === 409 ? "ข้อมูลคำขอนี้เปลี่ยนไป · Request conflict" : "ระบบบันทึกไม่พร้อม · Service unavailable";
  return NextResponse.json({ error: messageText }, { status, headers: LETTER_PRIVATE });
}
