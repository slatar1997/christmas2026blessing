import { festivalPhase } from "@/lib/festivalLifecycle";
import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const nonce = randomBytes(18).toString("base64");
  const development = process.env.NODE_ENV === "development";
  const supabaseOrigins = new Set<string>();
  for (const value of [process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_URL]) {
    try {
      const url = new URL(value ?? "");
      if (!["https:", "http:"].includes(url.protocol)) continue;
      supabaseOrigins.add(url.origin);
      supabaseOrigins.add(url.origin.replace(/^http/, "ws"));
    } catch { /* No connection origin configured. */ }
  }
  const origins = [...supabaseOrigins].join(" ");
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://www.youtube.com${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${origins}`,
    "font-src 'self'",
    `connect-src 'self' ${origins}${development ? " ws: wss:" : ""}`,
    "media-src 'self' https: blob:",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  headers.set("x-festival-nonce", nonce);
  const festivalExpired = festivalPhase(Date.now()) === "expired";
  const expired = festivalExpired &&
    /^\/(letters|globes|gifts|scene|community)(\/|$)/.test(request.nextUrl.pathname);
  const response = expired
    ? NextResponse.rewrite(new URL("/expired", request.url), { request: { headers } })
    : NextResponse.next({ request: { headers } });
  if (expired) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  if (festivalExpired) {
    for (const scope of ["wish", "letter", "globe", "gift"]) {
      for (const prefix of ["", "__Host-"]) {
        const name = `${prefix}christmas-${scope}-owner`;
        if (request.cookies.has(name)) {
          response.cookies.set(name, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "strict", secure: !!prefix });
        }
      }
    }
  }
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: ["/((?!api/|_next/|assets/|map/|favicon\\.svg|robots\\.txt|sitemap\\.xml).*)"],
};
