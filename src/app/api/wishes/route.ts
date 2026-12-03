import { NextRequest, NextResponse } from "next/server";
import { getLocation } from "@/config/locations";
import { getSupabaseAdmin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const locationId = req.nextUrl.searchParams.get("locationId") ?? "bangkok";
  if (!getLocation(locationId)) {
    return NextResponse.json({ error: "ไม่พบสถานที่" }, { status: 404 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { configured: false, wishes: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data, error } = await supabase
    .from("wishes")
    .select("id, location_id, anchor_index, ornament_type, sender_name, message, created_at")
    .eq("location_id", locationId)
    .eq("is_public", true)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: "โหลดคำอวยพรไม่สำเร็จ" }, { status: 500 });
  }

  return NextResponse.json(
    { configured: true, wishes: data ?? [] },
    { headers: { "Cache-Control": "no-store" } }
  );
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
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "รูปแบบข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const locationId = String(body.locationId ?? "");
  const anchorIndex = Number(body.anchorIndex);
  const ornamentType = String(body.ornamentType ?? "");
  const senderName = typeof body.senderName === "string" ? body.senderName.trim().slice(0, 40) : null;
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const idempotencyKey =
    typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim().slice(0, 64) : null;

  if (!getLocation(locationId)) {
    return NextResponse.json({ error: "รหัสสถานที่ไม่ถูกต้อง" }, { status: 400 });
  }
  if (!Number.isInteger(anchorIndex) || anchorIndex < 0 || anchorIndex >= 32) {
    return NextResponse.json({ error: "จุดแขวนไม่ถูกต้อง" }, { status: 400 });
  }
  if (!["cranberry", "starlight", "evergreen", "bell"].includes(ornamentType)) {
    return NextResponse.json({ error: "ประเภทของประดับไม่ถูกต้อง" }, { status: 400 });
  }
  if (!message || message.length > 140) {
    return NextResponse.json({ error: "คำอวยพรต้องยาว 1–140 ตัวอักษร" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("wishes")
    .upsert(
      {
        location_id: locationId,
        anchor_index: anchorIndex,
        ornament_type: ornamentType,
        sender_name: senderName || null,
        message,
        is_public: true,
        idempotency_key: idempotencyKey,
      },
      { onConflict: "idempotency_key" }
    )
    .select("id, location_id, anchor_index, ornament_type, sender_name, message, created_at")
    .single();

  if (error) {
    return NextResponse.json({ error: "บันทึกคำอวยพรไม่สำเร็จ" }, { status: 500 });
  }

  return NextResponse.json({ wish: data }, { status: 201 });
}
