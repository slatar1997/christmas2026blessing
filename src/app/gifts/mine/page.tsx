import { isGiftAttachmentToken } from "@/features/gifts/giftDraftData";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { MyGifts } from "@/features/gifts/MyGifts";

export const metadata = { robots: { index: false, follow: false } };

export default async function MyGiftsPage({ searchParams }: {
  searchParams: Promise<{ edit?: string; gift?: string }>;
}) {
  const { edit, gift } = await searchParams;
  const initialEditing = isGiftAttachmentToken(edit);
  const token = initialEditing ? edit : isGiftAttachmentToken(gift) ? gift : "";
  return <div className="min-h-dvh bg-[var(--night)]">
    <SiteHeader title="ของขวัญของฉัน" />
    <MyGifts key={token + ":" + initialEditing} initialToken={token} initialEditing={initialEditing} />
  </div>;
}
