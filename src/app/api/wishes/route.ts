import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getLocation } from "@/config/locations";
import { getTreeAnchors } from "@/config/tree";
import { getTreeGrowth, WISH_ORNAMENT_TYPES, type PublicWish, type TreeSnapshot, type WishesPage } from "@/features/community/wishes";
import { getSupabaseAdmin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

const PUBLIC_COLUMNS = "id, location_id, anchor_index, ornament_type, sender_name, message, created_at";
const NO_STORE = { headers: { "Cache-Control": "no-store" } };
const UUID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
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

async function hangWishFallback(
  supabase: SupabaseClient,
  params: {
    locationId: string;
    anchorIndex: number;
    ornamentType: string;
    senderName: string | null;
    message: string;
    idempotencyKey: string | null;
  }
): Promise<{ wish?: PublicWish; conflict?: boolean; failed?: boolean }> {
  const { data, error } = await supabase
    .from("wishes")
    .insert({
      location_id: params.locationId,
      anchor_index: params.anchorIndex,
      ornament_type: params.ornamentType,
      sender_name: params.senderName,
      message: params.message,
      idempotency_key: params.idempotencyKey,
    })
    .select(PUBLIC_COLUMNS)
    .single();

  if (!error && data) {
    return { wish: data as PublicWish };
  }

  if (error?.code === "23505" && params.idempotencyKey) {
    const { data: existing, error: fetchError } = await supabase
      .from("wishes")
      .select(`${PUBLIC_COLUMNS}, is_public`)
      .eq("idempotency_key", params.idempotencyKey)
      .maybeSingle();

    if (fetchError || !existing || !existing.is_public) {
      return { conflict: true };
    }
    if (
      existing.location_id !== params.locationId ||
      existing.anchor_index !== params.anchorIndex ||
      existing.ornament_type !== params.ornamentType ||
      (existing.sender_name ?? null) !== params.senderName ||
      existing.message !== params.message
    ) {
      return { conflict: true };
    }
    const wish: PublicWish = {
      id: existing.id,
      location_id: existing.location_id,
      anchor_index: existing.anchor_index,
      ornament_type: existing.ornament_type,
      sender_name: existing.sender_name,
      message: existing.message,
      created_at: existing.created_at,
    };
    return { wish };
  }

  return { failed: true };
}

function readCursor(cursor: string) {
  if (cursor.length > 128 || !/^[\w-]+$/.test(cursor)) return null;
  const [at, id, extra] = Buffer.from(cursor, "base64url").toString("utf8").split("/");
  if (extra !== undefined || !TIMESTAMP.test(at) || !UUID.test(id ?? "") || !Number.isFinite(Date.parse(at))) return null;
  return { at, id };
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const locationId = params.get("locationId") ?? "bangkok";
  const location = getLocation(locationId);
  if (!location) {
    return NextResponse.json({ error: "ไม่พบสถานที่" }, { status: 404 });
  }

  const supabase = getSupabaseAdmin();
  const view = params.get("view");
  if (view === "tree") {
    if (!supabase) {
      return NextResponse.json<TreeSnapshot>({ configured: false, wishes: [], growth: null }, NO_STORE);
    }

    const capacity = getTreeAnchors(location).length;
    const pivotParam = params.get("seed");
    const pivot = pivotParam && UUID.test(pivotParam) ? pivotParam : randomUUID();
    const keep = (params.get("keep") ?? "").split(",", Math.max(capacity * 2 + 1, 32)).filter((id) => UUID.test(id));
    const { data, error } = await supabase.rpc("read_community_tree", {
      p_location_id: locationId,
      p_capacity: capacity,
      p_pivot: pivot,
      p_keep: keep,
    });

    let treeData: { wishes: PublicWish[]; totalHangs: number } | null = null;
    if (!error && data) {
      treeData = data as { wishes: PublicWish[]; totalHangs: number };
    } else if (isMissingRpcError(error)) {
      treeData = await readTreeFallback(supabase, locationId, capacity, pivot, keep);
    }

    if (!treeData) {
      return NextResponse.json({ error: "โหลดข้อมูลต้นไม้ไม่สำเร็จ" }, { status: 500 });
    }

    const { wishes, totalHangs } = treeData;
    return NextResponse.json<TreeSnapshot>({
      configured: true,
      wishes,
      growth: getTreeGrowth(capacity, wishes.length, totalHangs),
    }, NO_STORE);
  }

  const encodedCursor = params.get("cursor");
  const cursor = encodedCursor === null ? null : readCursor(encodedCursor);
  if (encodedCursor !== null && !cursor) {
    return NextResponse.json({ error: "ตำแหน่งรายการคำอวยพรไม่ถูกต้อง" }, { status: 400 });
  }
  if (!supabase) {
    return NextResponse.json<WishesPage>({ configured: false, wishes: [], nextCursor: null }, NO_STORE);
  }

  const pageSize = view === "history" ? 24 : 100;
  let query = supabase
    .from("wishes")
    .select(PUBLIC_COLUMNS)
    .eq("location_id", locationId)
    .eq("is_public", true)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (cursor) {
    query = query.or(`created_at.lt.${cursor.at},and(created_at.eq.${cursor.at},id.lt.${cursor.id})`);
  }

  const { data, error } = await query.limit(pageSize + 1);
  if (error) {
    return NextResponse.json({ error: "โหลดคำอวยพรไม่สำเร็จ" }, { status: 500 });
  }

  const wishes = data.slice(0, pageSize);
  const last = wishes.at(-1);
  const nextCursor = last && data.length > pageSize
    ? Buffer.from(`${last.created_at}/${last.id}`).toString("base64url")
    : null;
  return NextResponse.json<WishesPage>({ configured: true, wishes, nextCursor }, NO_STORE);
}

export async function POST(req: NextRequest) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "ยังไม่ได้เชื่อมต่อ Supabase (Workflow 3)" },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    const input: unknown = await req.json();
    if (input === null || typeof input !== "object" || Array.isArray(input)) throw new TypeError();
    body = input as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "รูปแบบข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const locationId = typeof body.locationId === "string" ? body.locationId : "";
  const location = getLocation(locationId);
  const anchorIndex = body.anchorIndex;
  const ornamentType = WISH_ORNAMENT_TYPES.find((type) => type === body.ornamentType);
  const senderName = typeof body.senderName === "string" ? body.senderName.trim().slice(0, 40) : null;
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const idempotencyKey =
    typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : null;

  if (!location?.hasScene) {
    return NextResponse.json({ error: "รหัสสถานที่ไม่ถูกต้อง" }, { status: 400 });
  }
  if (typeof anchorIndex !== "number" || !Number.isInteger(anchorIndex) || anchorIndex < 0 || anchorIndex >= getTreeAnchors(location).length) {
    return NextResponse.json({ error: "จุดแขวนไม่ถูกต้อง" }, { status: 400 });
  }
  if (!ornamentType) {
    return NextResponse.json({ error: "ประเภทของประดับไม่ถูกต้อง" }, { status: 400 });
  }
  if (!message || message.length > 140) {
    return NextResponse.json({ error: "คำอวยพรต้องยาว 1–140 ตัวอักษร" }, { status: 400 });
  }
  if (idempotencyKey !== null && (!idempotencyKey || idempotencyKey.length > 64)) {
    return NextResponse.json({ error: "รหัสคำขอไม่ถูกต้อง" }, { status: 400 });
  }

  const { data, error } = await supabase
    .rpc("hang_community_wish", {
      p_location_id: locationId,
      p_anchor_index: anchorIndex,
      p_ornament_type: ornamentType,
      p_sender_name: senderName || null,
      p_message: message,
      p_idempotency_key: idempotencyKey,
    });

  if (isMissingRpcError(error)) {
    const fallback = await hangWishFallback(supabase, {
      locationId,
      anchorIndex,
      ornamentType,
      senderName: senderName || null,
      message,
      idempotencyKey,
    });
    if (fallback.conflict) {
      return NextResponse.json({ error: "รหัสคำขอนี้ถูกใช้ไปแล้ว" }, { status: 409 });
    }
    if (!fallback.wish) {
      return NextResponse.json({ error: "บันทึกคำอวยพรไม่สำเร็จ" }, { status: 500 });
    }
    return NextResponse.json({ wish: fallback.wish }, { status: 201 });
  }

  if (error) {
    return NextResponse.json({ error: "บันทึกคำอวยพรไม่สำเร็จ" }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "รหัสคำขอนี้ถูกใช้ไปแล้ว" }, { status: 409 });
  }

  return NextResponse.json({ wish: data as PublicWish }, { status: 201 });
}
