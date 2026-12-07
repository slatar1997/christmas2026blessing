const wordSegments = new Intl.Segmenter("th", { granularity: "word" });
const graphemeSegments = new Intl.Segmenter("th", { granularity: "grapheme" });

export const PAPER_LAYOUT = {
  bodyLine: 1.68, headingLine: 1.44, signatureLine: 1.55,
  paragraphGap: 8, sectionGap: 18, photoGap: 12, decorationHeight: 104, stickerScale: 1.2,
};

type Line = { text: string; gapAfter: number };
export type LetterPage = { lines: Line[]; first: boolean; last: boolean };

export function wrapLetter(paragraph: string, limit: number, measure: (text: string) => number) {
  const lines: string[] = [];
  let line = "";
  for (const { segment } of wordSegments.segment(paragraph)) {
    if (line && measure(line + segment) > limit) {
      lines.push(line);
      line = "";
    }
    if (measure(segment) <= limit) {
      line += segment;
      continue;
    }
    for (const { segment: glyph } of graphemeSegments.segment(segment)) {
      if (line && measure(line + glyph) > limit) {
        lines.push(line);
        line = "";
      }
      line += glyph;
    }
  }
  lines.push(line);
  return lines;
}

export function paginateLetter(message: string, width: number, measure: (text: string) => number): LetterPage[] {
  const paragraphs = message.replace(/\r\n?/g, "\n").split("\n");
  const lines = paragraphs.flatMap((paragraph, index) => {
    const wrapped = wrapLetter(paragraph, width, measure);
    return wrapped.map((text, row) => ({
      text,
      gapAfter: text.trim() && row === wrapped.length - 1 && paragraphs[index + 1]?.trim()
        ? PAPER_LAYOUT.paragraphGap : 0,
    }));
  });
  const pages: LetterPage[] = [];
  for (let i = 0; i < lines.length; i += 12) {
    const end = Math.min(i + 12, lines.length);
    const pageLines = lines.slice(i, end);
    pageLines[pageLines.length - 1] = { ...pageLines[pageLines.length - 1], gapAfter: 0 };
    pages.push({ lines: message ? pageLines : [], first: i === 0, last: end === lines.length });
  }
  return pages;
}
