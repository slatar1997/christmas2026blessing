import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/server/supabase";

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
    const value: unknown = await req.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid body");
    body = value as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "รูปแบบข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const openDay = typeof body.openDay === "string" && body.openDay.trim() ? body.openDay.trim() : null;
  if (openDay && (!/^\d{4}-\d{2}-\d{2}$/.test(openDay) || openDay > "2027-01-01")) {
    return NextResponse.json(
      { error: "ตั้งวันเปิดได้ถึง 1 มกราคม 2027 เท่านั้น" },
      { status: 400 }
    );
  }

  if (openDay) {
    const date = new Date(`${openDay}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== openDay) {
      return NextResponse.json({ error: "วันที่เปิดไม่ถูกต้อง" }, { status: 400 });
    }
  }

  const attachments: { letter_id?: string; globe_id?: string } = {};
  for (const [field, table, column] of [
    ["letterToken", "letters", "letter_id"], ["globeToken", "globes", "globe_id"],
  ] as const) {
    const value = body[field];
    if (value == null || value === "") continue;
    if (typeof value !== "string" || !/^[A-Za-z0-9_-]{12,64}$/.test(value)) {
      return NextResponse.json({ error: "ลิงก์ของแนบไม่ถูกต้อง" }, { status: 400 });
    }
    const item = await supabase.from(table).select("id").eq("share_token", value).maybeSingle();
    if (item.error) return NextResponse.json({ error: "ตรวจสอบของแนบไม่สำเร็จ" }, { status: 503 });
    if (!item.data) return NextResponse.json({ error: "ไม่พบของแนบจากลิงก์นี้" }, { status: 400 });
    attachments[column] = item.data.id;
  }

  const shareToken = crypto.randomBytes(12).toString("base64url");
  const { data, error } = await supabase
    .from("gifts")
    .insert({
      share_token: shareToken,
      ...attachments,
      location_id: typeof body.locationId === "string" ? body.locationId : "bangkok",
      box_shape: body.shape === "wide" ? "wide" : "square",
      paper_color: ["cranberry", "fir", "cream"].includes(String(body.paper))
        ? String(body.paper)
        : "cranberry",
      ribbon_color: ["gold", "ivory", "red"].includes(String(body.ribbon))
        ? String(body.ribbon)
        : "gold",
      sky_name: typeof body.skyName === "string" ? body.skyName.trim().slice(0, 40) || null : null,
      wish_text: typeof body.wishText === "string" ? body.wishText.trim().slice(0, 200) || null : null,
      photo_path: typeof body.photoPath === "string" ? body.photoPath.trim() || null : null,
      song_url: typeof body.songUrl === "string" ? body.songUrl.trim() || null : null,
      open_day: openDay,
    })
    .select("share_token")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "สร้างกล่องของขวัญไม่สำเร็จ" }, { status: 500 });
  }

  return NextResponse.json({ token: data.share_token }, { status: 201 });
}
