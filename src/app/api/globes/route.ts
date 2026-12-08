import { restrictFestivalContent } from "@/lib/server/festivalAccess";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { GLOBE_FLOOR_RADIUS, maxGlobeScale, GLOBE_BASES, GLOBE_LIMIT, readGlobeLayout, readSnowColor } from "@/features/globes/globeLayout";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { bodyError, boundedBody, establishLetterOwner, isForeignWrite, LETTER_PRIVATE, LETTER_TOKEN, letterOwner } from "@/lib/server/letterProtection";
import { isLetterRequestKey, letterDigest } from "@/lib/server/letterFields";
import { wishActor } from "@/lib/server/wishProtection";

const reply = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: LETTER_PRIVATE });
const missing = () => reply({ error: "ไม่พบลูกแก้ว · Globe unavailable" }, 404);
const unavailable = () => reply({ error: "ระบบลูกแก้วไม่พร้อม · Globe service unavailable" }, 503);

export async function GET(req: NextRequest) {
  const expired = restrictFestivalContent();
  if (expired) return expired;
  const owner = letterOwner(req, "globe");
  const token = req.nextUrl.searchParams.get("token");
  if (!owner) return token ? missing() : reply({ globes: [], more: false });
  const sb = getSupabaseAdmin();
  if (!sb) return unavailable();
  if (token !== null) {
    if (!LETTER_TOKEN.test(token)) return missing();
    const { data, error } = await sb.from("globes").select("share_token,base_style,objects_json,message,visibility")
      .eq("draft_owner", owner).eq("share_token", token).is("deleted_at", null).maybeSingle();
    return error ? unavailable() : data ? reply({ globe: data }) : missing();
  }
  const page = Number(req.nextUrl.searchParams.get("page") ?? 0);
  if (!Number.isInteger(page) || page < 0 || page > 1000) return reply({}, 400);
  const { data, error } = await sb.from("globes").select("share_token,message,base_style,visibility")
    .eq("draft_owner", owner).is("deleted_at", null).order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(page * 12, page * 12 + 12);
  return error ? unavailable() : reply({ globes: data.slice(0, 12), more: data.length > 12 });
}

export async function POST(req: NextRequest) {
  const expired = restrictFestivalContent("read");
  if (expired) return expired;
  if (isForeignWrite(req)) return reply({}, 403);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({}, 415);
  let body: Record<string, unknown>;
  try {
    body = await (await boundedBody(req, 6144)).json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new TypeError();
  } catch (error) { return bodyError(error); }
  const { idempotencyKey, token } = body;
  const action = body.action ?? "create";
  const restricted = restrictFestivalContent(action === "delete" ? "read" : "write");
  if (restricted) return restricted;
  if (!isLetterRequestKey(idempotencyKey) || (action !== "create" && action !== "edit" && action !== "delete")) return reply({}, 400);
  if (action !== "create" && (typeof token !== "string" || !LETTER_TOKEN.test(token))) return missing();
  const owner = letterOwner(req, "globe");
  if (!owner) return action === "create" ? establishLetterOwner(req, "globe") : missing();

  let input = {};
  if (action !== "delete") {
    const { objects, snowColor, message, baseStyle, visibility } = body;
    if (!Array.isArray(objects) || objects.length > GLOBE_LIMIT ||
      !GLOBE_BASES.some(base => base.id === baseStyle) ||
      typeof snowColor !== "string" || !/^#[0-9a-f]{6}$/i.test(snowColor) ||
      typeof message !== "string" || message.length > 40 ||
      !["link", "gift_only", "private"].some(option => option === visibility)) return reply({ error: "ข้อมูลลูกแก้วไม่ถูกต้อง · Invalid globe details" }, 400);
    if (objects.some(item => !item || typeof item !== "object" ||
      typeof item.key !== "string" || !/^[a-z0-9-]{1,48}$/.test(item.key) ||
      ![item.x, item.z, item.yaw, item.scale].every(Number.isFinite) ||
      Math.hypot(item.x, item.z) > GLOBE_FLOOR_RADIUS + 1e-8 || Math.abs(item.yaw) > 180 || item.scale < 0)) {
      return reply({ error: "ตำแหน่งวัตถุไม่ถูกต้อง · Invalid placement" }, 400);
    }
    const layout = readGlobeLayout(objects);
    if (layout.length !== objects.length || layout.some(object => object.scale > maxGlobeScale(object) + 1e-8)) {
      return reply({ error: "ชิ้นงานอยู่นอกลูกแก้ว · Piece outside the globe" }, 400);
    }
    input = { base: baseStyle, appearance: { objects: layout, snowColor: readSnowColor(snowColor) }, engraving: message.trim() || null, visibility };
  }
  const sb = getSupabaseAdmin();
  if (!sb) return unavailable();
  const { data, error } = await sb.rpc("write_snow_globe", {
    p_actor: wishActor(req.headers), p_owner: owner, p_key: idempotencyKey,
    p_digest: letterDigest([action, token ?? null, input]), p_action: action,
    p_token: action === "create" ? crypto.randomBytes(12).toString("base64url") : token, p_data: input,
  });
  if (error) return unavailable();
  if (data?.status === "saved") return reply({ token: data.token }, action === "create" ? 201 : 200);
  if (data?.status === "missing") return missing();
  if (data?.status === "limited") return reply({ error: "บันทึกถี่เกินไป · Too many requests" }, 429);
  if (data?.status === "conflict") return reply({ error: "คำขอซ้ำมีข้อมูลต่างกัน · Request conflict" }, 409);
  return unavailable();
}
