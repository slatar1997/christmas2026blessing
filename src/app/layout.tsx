import type { Metadata, Viewport } from "next";
import "./globals.css";

function getSiteUrl(): URL {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: "Christmas & Happy New Year 2027",
  description:
    "เว็บเทศกาลคริสต์มาสและปีใหม่ 2027 — เลือกสถานที่ ประดับต้นคริสต์มาส ส่งกล่องของขวัญ และเคาท์ดาวน์พร้อมกันทั่วไทยและทั่วโลก",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    type: "website",
    locale: "th_TH",
    siteName: "Christmas & Happy New Year 2027",
    title: "Christmas & Happy New Year 2027",
    description:
      "เว็บเทศกาลคริสต์มาสและปีใหม่ 2027 — เลือกสถานที่ 85 แห่ง ประดับต้นคริสต์มาส ส่งกล่องของขวัญ และเคาท์ดาวน์พร้อมกัน",
    images: [
      {
        url: "/assets/scenes/bangkok.webp",
        width: 1586,
        height: 992,
        alt: "ต้นคริสต์มาสริมแม่น้ำเจ้าพระยา กรุงเทพมหานคร — Christmas & Happy New Year 2027",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Christmas & Happy New Year 2027",
    description:
      "เลือกสถานที่ 85 แห่ง ประดับต้นคริสต์มาส ส่งกล่องของขวัญ และเคาท์ดาวน์ปีใหม่ 2027 พร้อมกัน",
    images: ["/assets/scenes/bangkok.webp"],
  },
};

export const viewport: Viewport = {
  themeColor: "#10251f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className="min-h-dvh bg-[var(--night)] text-[var(--text)]">
        {children}
      </body>
    </html>
  );
}
