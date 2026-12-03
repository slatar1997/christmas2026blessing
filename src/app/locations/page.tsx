import { SiteHeader } from "@/components/ui/SiteHeader";
import { LocationPicker } from "@/features/locations/LocationPicker";

export default function LocationsPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="เลือกสถานที่" />
      <main className="flex flex-1 flex-col">
        <LocationPicker />
      </main>
    </div>
  );
}
