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
    body = await req.json();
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

  const shareToken = crypto.randomBytes(12).toString("base64url");
  const { data, error } = await supabase
    .from("gifts")
    .insert({
      share_token: shareToken,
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
