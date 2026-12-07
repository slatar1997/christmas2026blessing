export type GiftItemKind = "letters" | "globes";
export type GiftItem = { token: string; title: string };

const tokenPattern = /^[A-Za-z0-9_-]{12,64}$/;
const storageKey = (kind: GiftItemKind) => `christmas:gift-library:${kind}`;
export const GIFT_LIBRARY_CHANGED = "christmas:gift-library-changed";

export function giftLibrarySnapshot(kind: GiftItemKind) {
  try {
    return window.localStorage.getItem(storageKey(kind)) ?? "[]";
  } catch {
    return "[]";
  }
}

export function readGiftLibrary(raw: string): GiftItem[] {
  try {
    const items: unknown = JSON.parse(raw);
    if (!Array.isArray(items)) return [];
    return items.filter((item): item is GiftItem =>
      item && typeof item.token === "string" && tokenPattern.test(item.token) && typeof item.title === "string"
    );
  } catch {
    return [];
  }
}

export function rememberGiftItem(kind: GiftItemKind, token: string, title: string) {
  const item = { token, title: title.trim().replace(/\s+/g, " ").slice(0, 64) };
  const previous = readGiftLibrary(giftLibrarySnapshot(kind)).filter((saved) => saved.token !== token);
  try {
    window.localStorage.setItem(storageKey(kind), JSON.stringify([item, ...previous].slice(0, 30)));
    window.dispatchEvent(new Event(GIFT_LIBRARY_CHANGED));
  } catch {
    // Sharing still works when browser storage is unavailable.
  }
}

export function forgetGiftItem(kind: GiftItemKind, token: string) {
  try {
    const items = readGiftLibrary(giftLibrarySnapshot(kind)).filter(item => item.token !== token);
    window.localStorage.setItem(storageKey(kind), JSON.stringify(items));
    window.dispatchEvent(new Event(GIFT_LIBRARY_CHANGED));
  } catch {
    // The server still validates every attachment.
  }
}
