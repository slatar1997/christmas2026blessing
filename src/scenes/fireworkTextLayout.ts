export const MASK_LINE_WIDTH = 690;
export const BASE_FONT_SIZE = 120;
const MIN_COMFORTABLE_FONT_SIZE = 76;

export function layoutFireworkText(text: string, context: CanvasRenderingContext2D) {
  if (text.includes('\n')) {
    const lines = text.split('\n');
    return { lines, width: Math.max(...lines.map((line) => context.measureText(line).width)) };
  }
  // Treat repetition marks as boundaries during segmentation, then keep them attached in the original text.
  const words = typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter("th", { granularity: "word" }).segment(text.replaceAll("ๆ", " ")))
        .filter(({ isWordLike, segment }) => isWordLike || /^[\p{Ps}\p{Pi}]$/u.test(segment))
    : Array.from(text.matchAll(/\S+/gu), ({ index, 0: segment }) => ({ index, segment }));
  const boundaries = words.filter(({ index }, position) => {
    const previous = words[position - 1];
    const afterThaiPrefix = previous && /^(ความ|การ)$/u.test(previous.segment)
      && previous.index + previous.segment.length === index;
    return index > 0 && !afterThaiPrefix && !/^[ๆฯ]/u.test(text.slice(index))
      && !/[\p{Ps}\p{Pi}]\s*$/u.test(text.slice(0, index));
  });
  const comfortableWidth = MASK_LINE_WIDTH * BASE_FONT_SIZE / MIN_COMFORTABLE_FONT_SIZE;
  const fullWidth = context.measureText(text).width;
  // Long unbroken words need emergency wrapping. Keep combining marks with
  // their letters and leave short one-word messages on one line.
  const cuts = boundaries.length === 0 && fullWidth > comfortableWidth && typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter("th", { granularity: "grapheme" }).segment(text), ({ index }) => index).slice(1)
    : boundaries.map(({ index }) => index);
  const breaks = [0, ...cuts, text.length];
  const last = breaks.length - 1;
  const widths = breaks.map((start, index) => breaks.slice(index + 1).map(
    (end) => context.measureText(text.slice(start, end).trim()).width,
  ));
  let result = { lines: [text], width: fullWidth };

  for (let count = 2; count <= Math.min(3, last) && result.width > comfortableWidth; count++) {
    const target = fullWidth / count;
    type Layout = { cost: number; width: number; cuts: number[] };
    let previous: (Layout | undefined)[] = [{ cost: 0, width: 0, cuts: [0] }];
    for (let row = 1; row <= count; row++) {
      const current: (Layout | undefined)[] = [];
      for (let end = row; end <= last - (count - row); end++) {
        for (let start = row - 1; start < end; start++) {
          const prefix = previous[start];
          if (!prefix) continue;
          const width = widths[start][end - start - 1];
          const insidePhrase = start > 0 && !/\s/u.test(text[breaks[start] - 1]);
          const cost = prefix.cost + (width - target) ** 2 + (insidePhrase ? (target * 0.58) ** 2 : 0);
          const best = current[end];
          if (!best || cost < best.cost) {
            current[end] = { cost, width: Math.max(width, prefix.width), cuts: [...prefix.cuts, end] };
          }
        }
      }
      previous = current;
    }
    const balanced = previous[last];
    if (balanced && balanced.width < result.width) {
      result = {
        lines: balanced.cuts.slice(1).map((end, row) => text.slice(breaks[balanced.cuts[row]], breaks[end]).trim()),
        width: balanced.width,
      };
    }
  }
  return result;
}

