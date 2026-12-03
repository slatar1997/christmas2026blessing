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

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 1200) {
    return NextResponse.json(
      { error: "ข้อความจดหมายต้องยาว 1–1200 ตัวอักษร" },
      { status: 400 }
    );
  }

  const visibility = ["link", "public", "gift_only"].includes(String(body.visibility))
    ? String(body.visibility)
    : "link";

  const shareToken = crypto.randomBytes(12).toString("base64url");
  const { data, error } = await supabase
    .from("letters")
    .insert({
      share_token: shareToken,
      paper_style: ["cream", "parchment", "snow"].includes(String(body.paperStyle))
        ? String(body.paperStyle)
        : "cream",
      envelope_style: ["cranberry", "fir", "gold"].includes(String(body.envelopeStyle))
        ? String(body.envelopeStyle)
        : "cranberry",
      sender_name:
        typeof body.senderName === "string"
          ? body.senderName.trim().slice(0, 40) || null
          : null,
      recipient_name:
        typeof body.recipientName === "string"
          ? body.recipientName.trim().slice(0, 40) || null
          : null,
      message,
      photo_path:
        typeof body.photoPath === "string" ? body.photoPath.trim() || null : null,
      visibility,
    })
    .select("share_token")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "บันทึกจดหมายไม่สำเร็จ" }, { status: 500 });
  }

  return NextResponse.json({ token: data.share_token }, { status: 201 });
}
