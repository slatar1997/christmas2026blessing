import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Christmas & Happy New Year 2027",
  description:
    "เว็บเทศกาลคริสต์มาสและปีใหม่ 2027 — เลือกสถานที่ ประดับต้นคริสต์มาส ส่งกล่องของขวัญ และเคาท์ดาวน์พร้อมกันทั่วไทยและทั่วโลก",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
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
