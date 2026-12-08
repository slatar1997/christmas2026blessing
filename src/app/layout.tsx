import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getServerClockSnapshot } from "@/lib/server/time";
import { connection } from "next/server";
import { FestivalRetention } from "@/components/ui/FestivalRetention";
import { festivalDescription, festivalName, siteUrl } from "@/lib/siteMetadata";
import { FestivalMusic } from "@/components/ui/HomeMusicPlayer";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: festivalName,
  description: festivalDescription,
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    type: "website",
    locale: "th_TH",
    siteName: festivalName,
    title: festivalName,
    description: festivalDescription,
    images: [
      {
        url: "/assets/ui/christmas-santa-share.jpg",
        width: 1200,
        height: 800,
        type: "image/jpeg",
        alt: "ซานตาคลอสบนรถเลื่อนกวางเรนเดียร์เหนือหมู่บ้านหิมะ",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: festivalName,
    description: festivalDescription,
    images: ["/assets/ui/christmas-santa-share.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#08172e",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();
  return (
    <html lang="th">
      <body className="min-h-dvh bg-[var(--night)] text-[var(--text)]">
        <FestivalMusic><FestivalRetention initialNow={getServerClockSnapshot().nowMs}>{children}</FestivalRetention></FestivalMusic>
      </body>
    </html>
  );
}
