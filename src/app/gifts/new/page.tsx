import { SiteHeader } from "@/components/ui/SiteHeader";
import { GiftWorkshop } from "@/features/gifts/GiftWorkshop";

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
