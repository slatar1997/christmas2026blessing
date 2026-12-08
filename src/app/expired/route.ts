import { expiredDraftPrefixes, wishLockDatabase } from "@/lib/festivalLifecycle";

export function GET(req: Request) {
  const nonce = req.headers.get("x-festival-nonce") ?? "";
  const script = /^[A-Za-z0-9+/]{24}$/.test(nonce) ? `<script nonce="${nonce}">
    for (const getStore of [() => localStorage, () => sessionStorage]) {
      try {
        const storage = getStore();
        const prefixes = ${JSON.stringify(expiredDraftPrefixes)};
        for (const key of Object.keys(storage)) {
          if (prefixes.some(prefix => key.startsWith(prefix))) storage.removeItem(key);
        }
      } catch {}
    }
    if (typeof indexedDB !== "undefined") indexedDB.deleteDatabase(${JSON.stringify(wishLockDatabase)});
  </script>` : "";

  return new Response(`<!doctype html>
<html lang="th">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>ขอบคุณที่ร่วมฉลอง · Christmas &amp; Happy New Year 2027</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
@font-face {font-family:'Noto Sans Thai';src:url('/assets/fonts/noto-sans-thai.woff2') format('woff2');font-weight:100 900;font-display:swap}
@font-face {font-family:'Mountains of Christmas';src:url('/assets/fonts/mountains-of-christmas-regular.woff2') format('woff2');font-weight:400 600;font-display:swap}
@font-face {font-family:'Mountains of Christmas';src:url('/assets/fonts/mountains-of-christmas-bold.woff2') format('woff2');font-weight:700;font-display:swap}
body{margin:0;padding:0 1.5rem;background:#08172e;color:#fff4dc;font:400 1rem/1.6 'Mountains of Christmas','Noto Sans Thai',system-ui,sans-serif}
main{display:grid;align-content:center;min-height:90svh;max-width:44rem;margin:auto;text-align:center}
h1{font-size:clamp(2.5rem,7vw,4.5rem);font-weight:700;line-height:1.05;color:#e8c785;margin:0 0 1.2rem}
p{margin:.35rem 0}.detail{color:#c5cedf;font-size:.92rem}nav{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;margin-top:1.1rem}
a{display:inline-flex;align-items:center;min-height:44px;padding:0 .85rem;color:#08172e;background:#e8c785;border-radius:.65rem;font-weight:600;text-decoration:none}
a+a{background:#172940;color:#fff4dc}a:focus-visible{outline:2px solid #fff4dc;outline-offset:3px}
</style>
<body><main>
<h1 lang="en">Christmas &amp; Happy New Year 2027</h1>
<p>ขอบคุณที่ร่วมฉลองกับเรา</p><p lang="en">Thank you for celebrating with us.</p>
<p class="detail">กิจกรรมและภาพที่อัปโหลดหมดอายุเมื่อวันที่ 9 มกราคม 2570 เวลา 00:00 น. ตามเวลาไทย</p>
<p class="detail" lang="en">Activity content and uploaded photos expired January 9, 2027 at 00:00 Thailand time (UTC+7).</p>
<nav aria-label="กิจกรรม · Activities"><a href="/countdown/bangkok">ชมพลุย้อนหลัง · Replay fireworks</a><a href="/locations">ชมสถานที่ · Explore locations</a></nav>
</main>${script}</body></html>`, {
    status: 410,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
