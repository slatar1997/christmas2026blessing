import { FESTIVAL_DATA_END_MS } from "@/lib/festivalLifecycle";
import { restrictFestivalContent } from "@/lib/server/festivalAccess";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getLocation } from "@/config/locations";
import { getSceneAnchorLimit } from "@/config/treeAnchorConfig";
import { type PublicWish, type TreeSnapshot, type WishesPage } from "@/features/community/wishes";
import { getOrnamentVariant } from "@/features/community/ornaments";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { isForeignWrite } from "@/lib/server/letterProtection";
import { isReportReason, readWishPayload, wishActor, wishContentIssue, wishFingerprint } from "@/lib/server/wishProtection";
import { readCountdownTree } from "@/lib/server/countdownTree";
import { FIREWORKS_END_MS, NEW_YEAR_2027_MS } from "@/lib/server/time";

export const dynamic = "force-dynamic";

const PUBLIC_COLUMNS = "id, location_id, anchor_index, ornament_type, sender_name, message, created_at";
const NO_STORE = { headers: { "Cache-Control": "no-store" } };
const UUID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const OWNER_TOKEN = /^[A-Za-z0-9_-]{43}$/u;

function ownerCookie(req: NextRequest) {
  const secure = req.nextUrl.protocol === "https:" || process.env.VERCEL === "1";
  return {
    name: secure ? "__Host-christmas-wish-owner" : "christmas-wish-owner",
    secure,
    path: secure ? "/" : "/api/wishes",
    httpOnly: true,
    sameSite: "strict" as const,
    maxAge: Math.max(0, Math.floor((FESTIVAL_DATA_END_MS - Date.now()) / 1000)),
  };
}

function wishOwner(req: NextRequest) {
  const token = req.cookies.get(ownerCookie(req).name)?.value ?? "";
  return OWNER_TOKEN.test(token) ? createHash("sha256").update(token).digest("hex") : null;
}

const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;

function isMissingRpcError(error: { code?: string } | null): boolean {
  return error?.code === "PGRST202";
}

async function readTreeFallback(
  supabase: SupabaseClient,
  locationId: string,
  capacity: number,
  pivot: string,
  keep: string[]
): Promise<{ wishes: PublicWish[]; totalHangs: number } | null> {
  const maxSlots = Math.min(capacity, 32);
  const [countRes, keepRes] = await Promise.all([
    supabase
      .from("wishes")
      .select("id", { count: "exact", head: true })
      .eq("location_id", locationId)
      .eq("is_public", true),
    keep.length > 0 && maxSlots > 0
      ? supabase
          .from("wishes")
          .select(PUBLIC_COLUMNS)
          .eq("location_id", locationId)
          .eq("is_public", true)
          .in("id", keep)
      : Promise.resolve({ data: [] as PublicWish[], error: null }),
  ]);

  if (countRes.error || keepRes.error) return null;

  const totalHangs = countRes.count ?? 0;
  if (maxSlots <= 0 || totalHangs === 0) {
    return { wishes: [], totalHangs };
  }

  const preferredByAnchor = new Map<number, PublicWish>();
  const keepMap = new Map<string, PublicWish>();
  for (const row of (keepRes.data ?? []) as PublicWish[]) {
    keepMap.set(row.id, row);
  }
  for (const id of keep) {
    const wish = keepMap.get(id);
    if (wish && wish.anchor_index >= 0 && wish.anchor_index < maxSlots && !preferredByAnchor.has(wish.anchor_index)) {
      preferredByAnchor.set(wish.anchor_index, wish);
    }
  }

  const normalizedPivot = pivot.toLowerCase();
  const missingSlots: number[] = [];
  for (let slot = 0; slot < maxSlots; slot += 1) {
    if (!preferredByAnchor.has(slot)) {
      missingSlots.push(slot);
    }
  }

  const slotSelections = await Promise.all(
    missingSlots.map(async (slot): Promise<{ slot: number; wish: PublicWish | null; failed?: boolean }> => {
      const afterRes = await supabase
        .from("wishes")
        .select(PUBLIC_COLUMNS)
        .eq("location_id", locationId)
        .eq("is_public", true)
        .eq("anchor_index", slot)
        .gte("id", normalizedPivot)
        .order("id", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (afterRes.error) return { slot, wish: null, failed: true };
      if (afterRes.data) return { slot, wish: afterRes.data as PublicWish };

      const firstRes = await supabase
        .from("wishes")
        .select(PUBLIC_COLUMNS)
        .eq("location_id", locationId)
        .eq("is_public", true)
        .eq("anchor_index", slot)
        .order("id", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (firstRes.error) return { slot, wish: null, failed: true };
      return { slot, wish: (firstRes.data as PublicWish | null) ?? null };
    })
  );

  if (slotSelections.some((item) => item.failed)) return null;

  const selectedByAnchor = new Map<number, PublicWish>(preferredByAnchor);
  for (const { slot, wish } of slotSelections) {
    if (wish) selectedByAnchor.set(slot, wish);
  }

  const wishes: PublicWish[] = [];
  for (let slot = 0; slot < maxSlots; slot += 1) {
    const chosen = selectedByAnchor.get(slot);
    if (chosen) wishes.push(chosen);
  }

  return { wishes, totalHangs: Math.max(totalHangs, wishes.length) };
}

function readCursor(cursor: string) {
  if (cursor.length > 128 || !/^[\w-]+$/.test(cursor)) return null;
  const [at, id, extra] = Buffer.from(cursor, "base64url").toString("utf8").split("/");
  if (extra !== undefined || !TIMESTAMP.test(at) || !UUID.test(id ?? "") || !Number.isFinite(Date.parse(at))) return null;
  return { at, id };
}

export async function GET(req: NextRequest) {
  const expired = restrictFestivalContent();
  if (expired) return expired;
  const params = req.nextUrl.searchParams;
  if (params.get("view") === "mine") {
    const owner = wishOwner(req);
    if (!owner) return NextResponse.json({ wishes: [], nextCursor: null }, NO_STORE);
    const before = params.get("cursor");
    if (before !== null && !UUID.test(before)) return writeError("ตำแหน่งรายการไม่ถูกต้อง", 400);
    const supabase = getSupabaseAdmin();
    if (!supabase) return writeError("ระบบคำอวยพรยังไม่พร้อม", 503);
    const { data, error } = await supabase.rpc("read_owned_wishes", { p_owner_hash: owner, p_before: before });
    if (error || !Array.isArray(data)) return writeError("โหลดคำอวยพรของฉันไม่สำเร็จ", 503);
    const wishes = data.slice(0, 24);
    return NextResponse.json({ wishes, nextCursor: data.length > 24 ? wishes.at(-1)?.id : null }, NO_STORE);
  }
  const locationId = params.get("locationId") ?? "bangkok";
  const location = getLocation(locationId);
  if (!location) {
    return NextResponse.json({ error: "ไม่พบสถานที่" }, { status: 404 });
  }

  const view = params.get("view");
  if (view === "countdown-tree") {
    if (!location.hasScene) return writeError("ไม่พบฉาก", 404);
    const now = Date.now();
    if (now >= NEW_YEAR_2027_MS && now < FIREWORKS_END_MS) return new NextResponse(null, { status: 204, ...NO_STORE });
    const snapshot = await readCountdownTree(location);
    const expiredAfterRead = restrictFestivalContent();
    if (expiredAfterRead) return expiredAfterRead;
    if (!snapshot) return writeError("โหลดข้อมูลต้นไม้ไม่สำเร็จ", 503);
    const ttl = Math.max(0, Math.floor((snapshot.expiresAt - Date.now()) / 1000));
    const headers: Record<string, string> = { "Cache-Control": "no-store" };
    if (ttl > 0 && params.toString() === new URLSearchParams({ view, locationId }).toString()) {
      headers["Vercel-CDN-Cache-Control"] = `public, s-maxage=${ttl}, must-revalidate, stale-while-revalidate=0, stale-if-error=0`;
    }
    return NextResponse.json(snapshot, { headers });
  }

  const supabase = getSupabaseAdmin();
  if (view === "tree") {
    if (!supabase) {
      return NextResponse.json<TreeSnapshot>({ configured: false, wishes: [], growth: null }, NO_STORE);
    }

    const capacity = getSceneAnchorLimit(location);
    const pivotParam = params.get("seed");
    const pivot = pivotParam && UUID.test(pivotParam) ? pivotParam : randomUUID();
    const keep = (params.get("keep") ?? "").split(",", Math.max(capacity * 2 + 1, 32)).filter((id) => UUID.test(id));
    const { data, error } = await supabase.rpc("read_community_tree", {
      p_location_id: locationId,
      p_capacity: capacity,
      p_pivot: pivot,
      p_keep: keep,
    });

    type TreeData = { wishes: PublicWish[]; totalHangs: number; branchCounts?: TreeSnapshot["branchCounts"]; growth?: TreeSnapshot["growth"] };
    let treeData: TreeData | null = null;
    if (!error && data) {
      treeData = data as TreeData;
    } else if (isMissingRpcError(error)) {
      treeData = await readTreeFallback(supabase, locationId, capacity, pivot, keep);
    }

    if (!treeData) {
      return NextResponse.json({ error: "โหลดข้อมูลต้นไม้ไม่สำเร็จ" }, { status: 500 });
    }

    const { wishes, growth, branchCounts } = treeData;
    return NextResponse.json<TreeSnapshot>({
      configured: true,
      wishes,
      branchCounts,
      growth: growth ?? null,
    }, NO_STORE);
  }

  const anchorParam = params.get("anchorIndex");
  const anchorIndex = anchorParam === null ? null : Number(anchorParam);
  if (anchorParam !== null && (!/^\d+$/.test(anchorParam) || anchorIndex! >= getSceneAnchorLimit(location))) {
    return NextResponse.json({ error: "จุดแขวนไม่ถูกต้อง" }, { status: 400 });
  }

  if (view === "visible") {
    const ids = [...new Set((params.get("ids") ?? "").split(","))];
    if (ids.length > 40 || ids.some(id => !UUID.test(id))) {
      return writeError("รายการคำอวยพรไม่ถูกต้อง", 400);
    }
    if (!supabase) return writeError("ระบบคำอวยพรยังไม่พร้อม", 503);
    let visible = supabase.from("wishes").select(PUBLIC_COLUMNS)
      .eq("location_id", locationId).eq("is_public", true).in("id", ids);
    if (anchorIndex !== null) visible = visible.eq("anchor_index", anchorIndex);
    const { data, error } = await visible;
    if (error) return writeError("โหลดคำอวยพรไม่สำเร็จ", 503);
    return NextResponse.json({ wishes: data }, NO_STORE);
  }

  if (view === "wish" || view === "random" || view === "neighbor") {
    if (!supabase) return writeError("ระบบคำอวยพรยังไม่พร้อม", 503);
    const id = params.get("id") ?? "";
    if (view !== "random" && !UUID.test(id)) return writeError("ไม่พบคำอวยพรนี้", 404);
    const publicRows = () => {
      const query = supabase.from("wishes").select(PUBLIC_COLUMNS).eq("location_id", locationId).eq("is_public", true);
      return anchorIndex === null ? query : query.eq("anchor_index", anchorIndex);
    };
    if (view === "random") {
      const pivot = randomUUID();
      const exclude = params.get("exclude") ?? "";
      const picks = () => UUID.test(exclude) ? publicRows().neq("id", exclude) : publicRows();
      let result = await picks().gte("id", pivot).order("id").limit(1).maybeSingle();
      if (!result.error && !result.data) result = await picks().order("id").limit(1).maybeSingle();
      if (result.error) return writeError("โหลดคำอวยพรไม่สำเร็จ", 503);
      return NextResponse.json({ wish: result.data }, NO_STORE);
    }
    const result = await publicRows().eq("id", id).maybeSingle();
    if (result.error) return writeError("โหลดคำอวยพรไม่สำเร็จ", 503);
    if (!result.data) return writeError("ไม่พบคำอวยพรนี้", 404);
    if (view === "wish") return NextResponse.json({ wish: result.data }, NO_STORE);

    const direction = params.get("direction");
    if (direction !== "next" && direction !== "previous") return writeError("ทิศทางไม่ถูกต้อง", 400);
    const newer = direction === "previous";
    const op = newer ? "gt" : "lt";
    const { created_at: at, anchor_index: branch } = result.data;
    const neighbor = await publicRows().eq("anchor_index", branch)
      .or("created_at." + op + "." + at + ",and(created_at.eq." + at + ",id." + op + "." + id + ")")
      .order("created_at", { ascending: newer }).order("id", { ascending: newer }).limit(1).maybeSingle();
    if (neighbor.error) return writeError("โหลดคำอวยพรไม่สำเร็จ", 503);
    return NextResponse.json({ wish: neighbor.data }, NO_STORE);
  }

  const encodedCursor = params.get("cursor");
  const cursor = encodedCursor === null ? null : readCursor(encodedCursor);
  if (encodedCursor !== null && !cursor) {
    return NextResponse.json({ error: "ตำแหน่งรายการคำอวยพรไม่ถูกต้อง" }, { status: 400 });
  }
  if (!supabase) {
    return NextResponse.json<WishesPage>({ configured: false, wishes: [], nextCursor: null }, NO_STORE);
  }

  const pageSize = view === "activity" ? 15 : view === "history" || anchorIndex !== null ? 24 : 100;
  let query = supabase
    .from("wishes")
    .select(PUBLIC_COLUMNS)
    .eq("location_id", locationId)
    .eq("is_public", true)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (anchorIndex !== null) query = query.eq("anchor_index", anchorIndex);
  if (cursor) {
    query = query.or(`created_at.lt.${cursor.at},and(created_at.eq.${cursor.at},id.lt.${cursor.id})`);
  }

  const { data, error } = await query.limit(pageSize + 1);
  if (error) {
    return NextResponse.json({ error: "โหลดคำอวยพรไม่สำเร็จ" }, { status: 500 });
  }

  const wishes = data.slice(0, pageSize);
  const last = wishes.at(-1);
  const nextCursor = view !== "activity" && last && data.length > pageSize
    ? Buffer.from(`${last.created_at}/${last.id}`).toString("base64url")
    : null;
  return NextResponse.json<WishesPage>({ configured: true, wishes, nextCursor }, NO_STORE);
}

function writeError(error: string, status: number, retryAfter?: number, code?: string) {
  return NextResponse.json({ error, code }, {
    status,
    headers: { "Cache-Control": "no-store", ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}) },
  });
}

const CONTENT_ERRORS = {
  markup: "กรุณาใช้ข้อความธรรมดา โดยไม่ใส่แท็ก HTML",
  privacy: "กรุณานำเบอร์โทร อีเมล หรือข้อมูลส่วนตัวออกก่อนส่ง",
  link: "กรุณานำลิงก์ที่ไม่ปลอดภัยหรือลิงก์ย่อออกก่อนส่ง",
  abuse: "กรุณาปรับข้อความให้สุภาพและเหมาะกับพื้นที่สาธารณะ",
} as const;

async function reportWish(supabase: SupabaseClient, actor: string, body: Record<string, unknown>) {
  if (typeof body.wishId !== "string" || !UUID.test(body.wishId) || !isReportReason(body.reason)) {
    return writeError("กรุณาเลือกเหตุผลในการรายงานที่ถูกต้อง", 400);
  }
  const { data, error } = await supabase.rpc("report_public_wish", {
    p_actor: actor,
    p_wish_id: body.wishId,
    p_reason: body.reason,
  });
  if (error || !data) return writeError("ยังส่งรายงานไม่ได้ กรุณาลองใหม่ภายหลัง", 503);
  switch (data.status) {
    case "reported": return NextResponse.json({ reported: true }, { status: 201, ...NO_STORE });
    case "duplicate": return writeError("คุณรายงานคำอวยพรนี้แล้ว", 409);
    case "not_found": return writeError("คำอวยพรนี้ไม่เปิดให้รายงานแล้ว", 404);
    case "rate_limited": return writeError("ส่งรายงานถี่เกินไป กรุณารอสักครู่แล้วลองใหม่", 429, data.retry_after);
    default: return writeError("กรุณาตรวจข้อมูลรายงานแล้วลองใหม่", 400);
  }
}

function readWishContent(body: Record<string, unknown>) {
  const senderName = typeof body.senderName === "string" ? body.senderName.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if ((body.senderName != null && typeof body.senderName !== "string") || senderName.length > 40 || /[\r\n\t]/u.test(senderName)) {
    return { error: writeError("ชื่อผู้ส่งต้องอยู่ในบรรทัดเดียวและยาวไม่เกิน 40 ตัวอักษร", 400) };
  }
  if (!message || message.length > 140) return { error: writeError("คำอวยพรต้องยาว 1–140 ตัวอักษร", 400) };
  const issue = wishContentIssue(message) ?? wishContentIssue(senderName);
  if (issue) return { error: writeError(CONTENT_ERRORS[issue], 422) };
  return { senderName: senderName || null, message };
}

async function manageWish(req: NextRequest, supabase: SupabaseClient, actor: string, body: Record<string, unknown>) {
  const owner = wishOwner(req);
  if (!owner || typeof body.wishId !== "string" || !UUID.test(body.wishId)) {
    return writeError("ไม่พบคำอวยพรที่จัดการได้ · Wish unavailable", 404);
  }
  const content = body.action === "edit" ? readWishContent(body) : { senderName: null, message: null, error: undefined };
  if (content.error) return content.error;
  const { data, error } = await supabase.rpc("manage_owned_wish", {
    p_action: body.action,
    p_wish_id: body.wishId,
    p_owner_hash: owner,
    p_actor: createHash("sha256").update("wish-edit:" + actor).digest("hex"),
    p_fingerprint: content.message ? wishFingerprint(content.message) : null,
    p_sender_name: content.senderName,
    p_message: content.message,
  });
  if (error || !data) return writeError("บันทึกการเปลี่ยนแปลงไม่สำเร็จ · Could not save changes", 503);
  switch (data.status) {
    case "edited":
    case "deleted":
      return NextResponse.json({ status: data.status, visibility: data.visibility }, NO_STORE);
    case "not_found":
      return writeError("ไม่พบคำอวยพรที่จัดการได้ · Wish unavailable", 404);
    case "rate_limited":
    case "repeated":
      return writeError("แก้ไขถี่เกินไป กรุณารอสักครู่ · Try again later", 429, data.retry_after);
    default:
      return writeError("กรุณาตรวจข้อมูลคำอวยพร · Check your wish", 400);
  }
}

export async function POST(req: NextRequest) {
  const expired = restrictFestivalContent();
  if (expired) return expired;
  if (isForeignWrite(req)) {
    return writeError("กรุณาส่งคำขอจากหน้าเว็บเทศกาล", 403);
  }
  if (req.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return writeError("กรุณาส่งข้อมูลคำขอในรูปแบบ JSON", 415);
  }
  const body = await readWishPayload(req);
  if (!body || (body.action !== undefined && !["report", "edit", "delete"].some(action => action === body.action))) {
    return writeError("รูปแบบข้อมูลไม่ถูกต้องหรือข้อความยาวเกินกำหนด", 400);
  }

  const restricted = restrictFestivalContent(body.action === "delete" ? "read" : "write");
  if (restricted) return restricted;
  const supabase = getSupabaseAdmin();
  const actor = wishActor(req.headers);
  if (!supabase || !actor) return writeError("ระบบคำอวยพรยังไม่พร้อม กรุณาลองใหม่ภายหลัง", 503);
  if (body.action === "report") return reportWish(supabase, actor, body);
  if (body.action === "edit" || body.action === "delete") return manageWish(req, supabase, actor, body);

  const locationId = typeof body.locationId === "string" ? body.locationId : "";
  const location = getLocation(locationId);
  const anchorIndex = body.anchorIndex;
  const ornamentType = typeof body.ornamentType === "string" && getOrnamentVariant(body.ornamentType) ? body.ornamentType : null;
  const idempotencyKey = body.idempotencyKey;

  if (!location?.hasScene) return writeError("รหัสสถานที่ไม่ถูกต้อง", 400);
  if (typeof anchorIndex !== "number" || !Number.isInteger(anchorIndex) || anchorIndex < 0 || anchorIndex >= getSceneAnchorLimit(location)) {
    return writeError("จุดแขวนไม่ถูกต้อง", 400);
  }
  if (!ornamentType) return writeError("ประเภทของประดับไม่ถูกต้อง", 400);
  const content = readWishContent(body);
  if (content.error) return content.error;
  const { message, senderName } = content;

  let owner: string | null = null;
  if (body.manage === true) {
    owner = wishOwner(req);
    if (!owner) {
      // The outbox establishes the credential under its existing cross-tab lock before any write.
      const response = writeError("กำลังเตรียมสิทธิ์จัดการคำอวยพร", 428, undefined, "owner_cookie");
      const { name, ...options } = ownerCookie(req);
      response.cookies.set(name, randomBytes(32).toString("base64url"), options);
      return response;
    }
  }
  const args = {
    p_actor: actor,
    p_fingerprint: wishFingerprint(message),
    p_location_id: locationId,
    p_anchor_index: anchorIndex,
    p_ornament_type: ornamentType,
    p_sender_name: senderName,
    p_message: message,
    p_idempotency_key: idempotencyKey,
  };
  const { data, error } = owner
    ? await supabase.rpc("submit_owned_wish", { ...args, p_owner_hash: owner })
    : await supabase.rpc("submit_protected_wish", args);

  // A missing migration must fail closed. The old direct insert path would bypass moderation.
  if (error || !data) return writeError("ระบบยังบันทึกคำอวยพรไม่ได้ กรุณาลองใหม่ภายหลัง", 503);
  switch (data.status) {
    case "saved":
      return NextResponse.json({ wish: data.wish as PublicWish }, { status: 201, ...NO_STORE });
    case "anchor_locked":
      return writeError("กิ่งนี้ยังล็อกอยู่ เลือกกิ่งอื่นเพื่อแขวน · This branch is locked", 409, undefined, "anchor_locked");
    case "conflict":
      return writeError("คำขอนี้ถูกใช้ไปแล้วหรือคำอวยพรไม่แสดงสาธารณะ", 409);
    case "repeated":
      return writeError("พบคำอวยพรข้อความเดิมหลายครั้ง ลองเขียนข้อความใหม่หรือรอสักครู่", 429, data.retry_after, "repeated");
    case "rate_limited":
      return writeError("แขวนคำอวยพรถี่เกินไป กรุณารอสักครู่แล้วลองใหม่", 429, data.retry_after, "rate_limited");
    default:
      return writeError("กรุณาตรวจข้อมูลคำอวยพรแล้วลองใหม่", 400);
  }
}
