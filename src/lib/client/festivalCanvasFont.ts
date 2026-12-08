const fontFamilies = '"Mountains of Christmas", "Noto Sans Thai"';

export function festivalTitleFont(size: number) {
  return `700 ${size}px ${fontFamilies}`;
}

export async function loadFestivalTitleFonts() {
  const faces = await Promise.all([
    document.fonts.load('700 120px "Mountains of Christmas"', "Happy New Year 2027"),
    document.fonts.load('700 120px "Noto Sans Thai"', "สวัสดีปีใหม่"),
  ]);
  if (faces.some(family => family.length === 0)) throw new Error("Festival title font unavailable");
}
