"use client";

import Link from "next/link";
import { stageGiftAttachment } from "@/lib/client/workshopDraft";
import { rememberGiftItem, type GiftItemKind } from "./giftLibrary";

export function GiftAttachLink({ kind, token, gift, title, className }: {
  kind: GiftItemKind;
  token: string;
  gift?: string;
  title?: string;
  className?: string;
}) {
  return <Link href={gift ? "/gifts/mine?edit=" + gift : "/gifts/new"} className={className}
    onClick={() => {
      if (title !== undefined) rememberGiftItem(kind, token, title);
      stageGiftAttachment(kind === "letters" ? "letterLink" : "globeLink", token, gift);
    }}>
    แนบกับร่างของขวัญ · Attach to gift draft
  </Link>;
}
