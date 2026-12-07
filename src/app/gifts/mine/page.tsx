import { SiteHeader } from "@/components/ui/SiteHeader";
import { MyGifts } from "@/features/gifts/MyGifts";

export const metadata = { robots: { index: false, follow: false } };

export default function MyGiftsPage() {
  return <div className="min-h-dvh bg-[var(--night)]">
    <SiteHeader title="ของขวัญของฉัน" />
    <MyGifts />
  </div>;
}
