import { restrictFestivalContent } from "@/lib/server/festivalAccess";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { readGiftAppearance } from "@/features/gifts/giftAppearance";
import { GIFT_PHOTO_LIMIT, isGiftPhotoPath, isLegacyPhotoPath } from "@/features/gifts/giftPhotos";
import { readSongAttachment } from "@/lib/songAttachment";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { bodyError, boundedBody, establishLetterOwner, isForeignWrite, LETTER_PRIVATE, LETTER_TOKEN, letterOwner } from "@/lib/server/letterProtection";
import { isLetterRequestKey, letterDigest } from "@/lib/server/letterFields";
import { wishActor } from "@/lib/server/wishProtection";
import { readGiftPhotoPaths } from "@/features/gifts/giftPhotos";

const reply = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: LETTER_PRIVATE });
const unavailable = () => reply({ error: "ระบบของขวัญไม่พร้อม · Gift service unavailable" }, 503);
const missing = () => reply({ error: "ไม่พบของขวัญ · Gift unavailable" }, 404);
const invalid = (error = "ข้อมูลไม่ถูกต้อง · Invalid gift details") => reply({ error }, 400);

export async function GET(req: NextRequest) {
  const expired = restrictFestivalContent();
  if (expired) return expired;
  const owner = letterOwner(req, "gift");
  const token = req.nextUrl.searchParams.get("token");
  if (!owner) return token ? missing() : reply({ gifts: [], more: false });
  const sb = getSupabaseAdmin();
  if (!sb) return unavailable();
  if (token !== null) {
    if (!LETTER_TOKEN.test(token)) return missing();
    const result = await sb.from("gifts").select("share_token,box_shape,paper_color,ribbon_color,sender_name,sky_name,wish_text,photo_path,song_url,open_day,visibility,letter_id,globe_id,revision")
      .eq("share_token",token).eq("draft_owner",owner).is("deleted_at",null).maybeSingle();
    if (result.error) return unavailable();
    if (!result.data) return missing();
    const { letter_id, globe_id, photo_path, ...gift } = result.data;
    const [letter, globe] = await Promise.all([
      letter_id ? sb.from("letters").select("share_token").eq("id",letter_id).in("visibility",["link","public","gift_only"]).is("deleted_at",null).maybeSingle() : null,
      globe_id ? sb.from("globes").select("share_token").eq("id",globe_id).in("visibility",["link","gift_only"]).is("deleted_at",null).maybeSingle() : null,
    ]);
    if (letter?.error || globe?.error) return unavailable();
    return reply({ gift: { ...gift, photos: readGiftPhotoPaths(photo_path), letterToken: letter?.data?.share_token, globeToken: globe?.data?.share_token } });
  }
  const page = Number(req.nextUrl.searchParams.get("page") ?? 0);
  if (!Number.isInteger(page) || page < 0 || page > 1000) return invalid();
  const { data, error } = await sb.from("gifts").select("share_token,sky_name,sender_name,open_day,visibility,revision")
    .eq("draft_owner",owner).is("deleted_at",null).order("created_at",{ascending:false}).order("id",{ascending:false})
    .range(page * 12, page * 12 + 12);
  return error ? unavailable() : reply({ gifts: data.slice(0,12), more: data.length > 12 });
}

export async function POST(req: NextRequest) {
  const expired = restrictFestivalContent("read");
  if (expired) return expired;
  if (isForeignWrite(req)) return reply({}, 403);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({}, 415);
  let body: Record<string, unknown>;
  try {
    body = await (await boundedBody(req, 8192)).json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new TypeError();
  } catch (error) { return bodyError(error); }
  const action = body.action ?? "create";
  const restricted = restrictFestivalContent(action === "delete" ? "read" : "write");
  if (restricted) return restricted;
  const { token, idempotencyKey, draftId, revision } = body;
  if (!isLetterRequestKey(idempotencyKey) || (action !== "create" && action !== "edit" && action !== "delete")) return invalid();
  if (action !== "create" && (typeof token !== "string" || !LETTER_TOKEN.test(token))) return missing();
  if (action !== "create" && (typeof revision !== "number" || !Number.isInteger(revision) || revision < 0 || revision > 2_147_483_646)) return invalid();
  if (action !== "delete" && !isLetterRequestKey(draftId)) return invalid();
  const owner = letterOwner(req,"gift");
  if (!owner) return action === "create" ? establishLetterOwner(req,"gift") : missing();

  let fields: Record<string, unknown> = { revision };
  if (action !== "delete") {
    const { openDay, photoPaths, visibility, letterToken, globeToken, songUrl } = body;
    if (openDay !== null && openDay !== undefined) {
      if (typeof openDay !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(openDay) || openDay > "2027-01-01") return invalid("วันเปิดไม่ถูกต้อง · Invalid opening date");
      const date = new Date(openDay + "T00:00:00Z");
      if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== openDay) return invalid("วันเปิดไม่ถูกต้อง · Invalid opening date");
    }
    const photos = photoPaths ?? [];
    if (!Array.isArray(photos) || photos.length > GIFT_PHOTO_LIMIT || new Set(photos).size !== photos.length ||
      !photos.every(path => isGiftPhotoPath(path) || (action === "edit" && isLegacyPhotoPath(path)))) return invalid("รูปแนบไม่ถูกต้อง · Invalid photos");
    if (visibility !== undefined && visibility !== "link" && visibility !== "private") return invalid();
    const validToken = (value: unknown) => value == null || (typeof value === "string" && LETTER_TOKEN.test(value));
    if (!validToken(letterToken) || !validToken(globeToken)) return invalid("ลิงก์ของแนบไม่ถูกต้อง · Invalid attachments");
    const song = readSongAttachment(songUrl);
    if (songUrl && !song) return invalid("ลิงก์เพลงไม่ถูกต้อง · Invalid music link");
    const readText = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0,max) || null : null;
    fields = {
      revision, ...readGiftAppearance(body.shape,body.paper,body.ribbon), photos, visibility: visibility ?? "link",
      location: "bangkok", message: readText(body.wishText,200), recipient: readText(body.skyName,40),
      sender: readText(body.senderName,40), song: song?.value ?? null, openDay: action === "create" ? openDay ?? null : null,
      ...(letterToken !== undefined && { letter: letterToken }), ...(globeToken !== undefined && { globe: globeToken }),
    };
  }
  const sb = getSupabaseAdmin();
  if (!sb) return unavailable();
  const { data, error } = await sb.rpc("write_protected_gift", {
    p_actor: wishActor(req.headers), p_owner: owner, p_key: idempotencyKey, p_digest: letterDigest([action,token ?? null,draftId ?? null,fields]),
    p_action: action, p_token: action === "create" ? crypto.randomBytes(12).toString("base64url") : token,
    p_draft: action === "delete" ? null : draftId, p_letter_owner: letterOwner(req,"letter"), p_globe_owner: letterOwner(req,"globe"),
    p_data: fields,
  });
  if (error) return unavailable();
  if (data?.status === "saved") return reply({ token: data.token }, action === "create" ? 201 : 200);
  if (data?.status === "missing") return missing();
  if (data?.status === "limited") return reply({ error: "บันทึกถี่เกินไป · Too many requests" },429);
  if (data?.status === "conflict") return reply({ error: "ข้อมูลเปลี่ยนแล้ว กรุณาเปิดใหม่ · Gift changed. Reopen it before editing." },409);
  if (data?.status === "photos") return reply({ error: "รูปแนบใช้ไม่ได้ กรุณาเลือกรูปใหม่ · Replace unavailable photos" },409);
  if (data?.status === "attachments") return reply({ error: "เปิดใช้ของแนบไม่ได้ · Attachment unavailable" },409);
  return unavailable();
}
