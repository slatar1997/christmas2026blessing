import { publicPage } from "@/lib/siteMetadata";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { GiftWorkshop } from "@/features/gifts/GiftWorkshop";

export const metadata = publicPage("/gifts/new", "สร้างกล่องของขวัญ · Create a Christmas Gift", "ห่อกล่องของขวัญและตั้งวันเปิด · Customize a Christmas gift box and set its opening date.");

export default function NewGiftPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="กล่องของขวัญ" />
      <main className="flex flex-1 flex-col">
        <GiftWorkshop />
      </main>
    </div>
  );
}
