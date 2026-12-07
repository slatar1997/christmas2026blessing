export function letterPhotoLinks(scope: "letter" | "gift" | "preview" | "owner", token: string, first: string | null, second: string | null) {
  return [first, second].flatMap((path, index) => path
    ? ["/api/letters/photo?" + new URLSearchParams({ [scope]: token, slot: String(index + 1) })] : []);
}
