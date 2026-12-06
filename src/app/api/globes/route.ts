import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_SNOW_COLOR, readGlobeLayout, readSnowColor } from "@/features/globes/globeLayout";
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

  const baseStyle = ["bronze", "wood", "gold"].includes(String(body.baseStyle))
    ? String(body.baseStyle)
    : "bronze";
  const objects = readGlobeLayout(body.objects, body.sceneObj);
  const snowColor = readSnowColor(body.snowColor);
  const message =
    typeof body.message === "string" ? body.message.trim().slice(0, 40) || null : null;
  const visibility = body.visibility === "gift_only" ? "gift_only" : "link";

  const shareToken = crypto.randomBytes(12).toString("base64url");
  const { data, error } = await supabase
    .from("globes")
    .insert({
      share_token: shareToken,
      base_style: baseStyle,
      objects_json: snowColor === DEFAULT_SNOW_COLOR ? objects : { objects, snowColor },
      message,
      visibility,
    })
    .select("share_token")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "บันทึกลูกแก้วหิมะไม่สำเร็จ" }, { status: 500 });
  }

  return NextResponse.json({ token: data.share_token }, { status: 201 });
}
