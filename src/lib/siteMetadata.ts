import type { Metadata } from "next";

export const festivalName = "Christmas & Happy New Year 2027";
export const festivalDescription =
  "ส่งต่อความสุขในคืนคริสต์มาส แต่งต้นคริสต์มาส เขียนจดหมายถึงซานต้า ส่งของขวัญให้คนพิเศษ และชวนเพื่อนมาชมพลุเคานต์ดาวน์ปีใหม่ไปด้วยกัน";
const productionOrigin = "https://christmas2026blessing.vercel.app";
const defaultImage = "/assets/ui/christmas-santa-share.jpg";

export function siteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : productionOrigin);
  try {
    const parsed = new URL(value);
    if (["http:", "https:"].includes(parsed.protocol) && !parsed.username && !parsed.password) return new URL(parsed.origin);
  } catch { /* Use the documented public origin for invalid configuration. */ }
  return new URL(productionOrigin);
}

export function publicPage(path: string, title: string, description: string, image = defaultImage): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website", locale: "th_TH", alternateLocale: ["en_US"], siteName: festivalName,
      url: path, title, description, images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
