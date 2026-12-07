import { restrictFestivalContent } from "@/lib/server/festivalAccess";
import { NextRequest, NextResponse } from "next/server";
import { LETTER_COLUMNS } from "@/features/letters/letterAppearance";
import type { OwnedLetter, OwnedLetterSummary } from "@/features/letters/letterOwned";
import { boundedBody, bodyError, isForeignWrite, LETTER_PRIVATE, LETTER_TOKEN, letterOwner } from "@/lib/server/letterProtection";
import { isLetterRequestKey, letterDigest, readLetterFields } from "@/lib/server/letterFields";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { wishActor } from "@/lib/server/wishProtection";

const reply = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: LETTER_PRIVATE });
const unavailable = () => reply({ error: "เปิดจดหมายของฉันชั่วคราวไม่ได้ · My Letters is temporarily unavailable" }, 503);
const missing = () => reply({ error: "ไม่พบจดหมายในเบราว์เซอร์นี้ · Letter unavailable in this browser" }, 404);
const pageSize = 12;

export async function GET(req: NextRequest) {
  const expired = restrictFestivalContent();
  if (expired) return expired;
  const owner = letterOwner(req);
  const token = req.nextUrl.searchParams.get("token");
  if (!owner) return token ? missing() : reply({ letters: [], more: false });
  const supabase = getSupabaseAdmin();
  if (!supabase) return unavailable();
  if (token !== null) {
    if (!LETTER_TOKEN.test(token)) return missing();
    const { data, error } = await supabase.from("letters").select(`${LETTER_COLUMNS},visibility`)
      .eq("share_token", token).eq("draft_owner", owner).is("deleted_at", null).maybeSingle();
    if (error) return unavailable();
    if (!data) return missing();
    const letter: OwnedLetter = {
      token, paperStyle: data.paper_style, envelopeStyle: data.envelope_style,
      senderName: data.sender_name, recipientName: data.recipient_name, message: data.message,
      photoPath: data.photo_path, secondPhotoPath: data.second_photo_path, sticker: data.sticker,
      songUrl: data.song_url, visibility: data.visibility, customization: data.customization,
    };
    return reply({ letter });
  }
  const page = Number(req.nextUrl.searchParams.get("page") ?? "0");
  if (!Number.isSafeInteger(page) || page < 0 || page > 1000) return reply({}, 400);
  const { data, error } = await supabase.from("letters").select("share_token,recipient_name,visibility,created_at")
    .eq("draft_owner", owner).is("deleted_at", null).order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(page * pageSize, (page + 1) * pageSize);
  if (error) return unavailable();
  const letters: OwnedLetterSummary[] = data.slice(0, pageSize).map(letter => ({
    token: letter.share_token, recipient: letter.recipient_name, visibility: letter.visibility, created: letter.created_at,
  }));
  return reply({ letters, more: data.length > pageSize });
}

export async function POST(req: NextRequest) {
  const expired = restrictFestivalContent("read");
  if (expired) return expired;
  if (isForeignWrite(req)) return reply({}, 403);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({}, 415);
  const owner = letterOwner(req);
  if (!owner) return missing();
  let body: Record<string, unknown>;
  try {
    body = await (await boundedBody(req, 8192)).json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new TypeError();
  } catch (error) { return bodyError(error); }
  const { token, action, idempotencyKey } = body;
  const restricted = restrictFestivalContent(action === "delete" ? "read" : "write");
  if (restricted) return restricted;
  if (typeof token !== "string" || !LETTER_TOKEN.test(token)) return missing();
  if ((action !== "edit" && action !== "delete") || !isLetterRequestKey(idempotencyKey)) return reply({}, 400);
  const fields = action === "edit" ? readLetterFields(body, true) : {};
  if (fields instanceof NextResponse) return fields;
  const supabase = getSupabaseAdmin();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("manage_owned_letter", {
    p_actor: wishActor(req.headers), p_owner: owner, p_token: token, p_key: idempotencyKey,
    p_digest: letterDigest([action, token, fields]), p_action: action, p_data: fields,
  });
  if (error) return unavailable();
  if (data === "saved") return reply({ token });
  if (data === "missing") return missing();
  if (data === "limited") return reply({ error: "แก้ไขถี่เกินไป ลองใหม่ภายหลัง · Too many requests" }, 429);
  if (data === "attachment") return reply({ error: "รูปแนบใช้ไม่ได้ กรุณาเลือกใหม่ · Replace unavailable photos" }, 409);
  if (data === "conflict") return reply({ error: "ข้อมูลคำขอเปลี่ยนไป · Request conflict" }, 409);
  return unavailable();
}
