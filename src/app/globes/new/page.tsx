import { SiteHeader } from "@/components/ui/SiteHeader";
import { SnowGlobeWorkshop } from "@/features/globes/SnowGlobeWorkshop";

export default function NewGlobePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="สร้างลูกแก้วหิมะ" />
      <main className="flex flex-1 flex-col">
        <SnowGlobeWorkshop />
      </main>
    </div>
  );
}
