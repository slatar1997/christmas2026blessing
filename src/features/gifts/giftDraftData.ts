export type GiftDraftAttachmentsData = {
  letter: {
    paperStyle: string;
    envelopeStyle: string;
    senderName: string | null;
    recipientName: string | null;
    message: string;
    photoUrls: string[];
    customization?: unknown;
    sticker: string | null;
    songUrl: string | null;
  } | null;
  globe: { baseStyle: "bronze" | "wood" | "gold"; objects: unknown; message: string | null } | null;
};

const tokenPattern = /^[A-Za-z0-9_-]{12,64}$/;

export function isGiftAttachmentToken(value: unknown): value is string {
  return typeof value === "string" && tokenPattern.test(value);
}

export function readGiftAttachmentToken(value: string, kind: "letters" | "globes", origin: string) {
  const input = value.trim();
  if (!input) return null;
  if (isGiftAttachmentToken(input)) return input;

  try {
    const url = new URL(input, origin);
    const parts = url.pathname.replace(/\/$/, "").split("/");
    if (url.origin === origin && parts.length === 3 && parts[1] === kind && isGiftAttachmentToken(parts[2])) {
      return parts[2];
    }
  } catch {
    // Invalid URLs use the same message as links to a different website.
  }
  throw new Error("ใช้ลิงก์จดหมายหรือลูกแก้วจากเว็บไซต์นี้ · Use a letter or globe link from this site");
}
