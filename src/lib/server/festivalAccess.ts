import "server-only";
import { NextResponse } from "next/server";
import { festivalPhase } from "@/lib/festivalLifecycle";

export function currentFestivalPhase() {
  return festivalPhase(Date.now());
}

export function restrictFestivalContent(operation: "read" | "write" = "read") {
  const phase = currentFestivalPhase();
  if (phase === "expired") return NextResponse.json({
    code: "festival_expired", error: "ข้อมูลกิจกรรมหมดอายุแล้ว · Festival content has expired",
  }, { status: 410, headers: { "Cache-Control": "private, no-store" } });
  if (phase === "retention" && operation === "write") return NextResponse.json({
    code: "festival_read_only", error: "ปิดการสร้างและแก้ไขแล้ว · Festival content is read-only",
  }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
  return null;
}
