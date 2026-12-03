import { NextResponse } from "next/server";
import { getServerClockSnapshot } from "@/lib/server/time";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(getServerClockSnapshot(), {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
