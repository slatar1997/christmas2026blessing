import { publicPage } from "@/lib/siteMetadata";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { SnowGlobeWorkshop } from "@/features/globes/SnowGlobeWorkshop";

export const metadata = publicPage("/globes/new", "สร้างลูกแก้วหิมะ · Create a Snow Globe", "จัดฉากฤดูหนาวในลูกแก้วสามมิติ · Build a 3D snow globe.");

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
