export const BASE_FONT_SIZE = 120;
const fontWeight = 700;
const families = { thai: "Noto Sans Thai", latin: "Mountains of Christmas" } as const;
type Script = keyof typeof families;
type TextRun = { text: string; script: Script };
const thaiCharacter = /\p{Script=Thai}/u;
const latinCharacter = /[\p{Script=Latin}0-9]/u;

function textRuns(text: string): TextRun[] {
  const characters = typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter("th", { granularity: "grapheme" }).segment(text), item => item.segment)
    : text.match(/\P{M}\p{M}*|\p{M}+/gu) ?? [];
  let script: Script = thaiCharacter.test(characters.find(part => thaiCharacter.test(part) || latinCharacter.test(part)) ?? "")
    ? "thai" : "latin";
  const runs: TextRun[] = [];
  for (const part of characters) {
    if (thaiCharacter.test(part)) script = "thai";
    else if (latinCharacter.test(part)) script = "latin";
    const previous = runs.at(-1);
    if (previous?.script === script) previous.text += part;
    else runs.push({ text: part, script });
  }
  return runs;
}

export function loadFireworkFonts(text: string) {
  return Promise.all([
    document.fonts.load(`${fontWeight} ${BASE_FONT_SIZE}px "${families.latin}"`, text || "HAPPY NEW YEAR 2027"),
    document.fonts.load(`${fontWeight} ${BASE_FONT_SIZE}px "${families.thai}"`, text || "สวัสดีปีใหม่"),
  ]);
}

export function fireworkTypography(text: string, context: CanvasRenderingContext2D) {
  const font = (script: Script, size: number) => `${fontWeight} ${size}px "${families[script]}"`;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.font = font("latin", BASE_FONT_SIZE);
  const cap = context.measureText("HAPPY NEW YEAR 2027");
  const inkHeight = cap.actualBoundingBoxAscent + cap.actualBoundingBoxDescent;
  const runs = textRuns(text);
  const fonts = Object.fromEntries((["thai", "latin"] as const).map(script => {
    const sample = runs.filter(run => run.script === script).map(run => run.text).join(" ").trim();
    context.font = font(script, BASE_FONT_SIZE);
    const raw = context.measureText(sample || (script === "thai" ? "สวัสดีปีใหม่" : "HAPPY NEW YEAR 2027"));
    const height = raw.actualBoundingBoxAscent + raw.actualBoundingBoxDescent;
    const size = BASE_FONT_SIZE * Math.min(1.32, Math.max(.72, inkHeight / Math.max(1, height)));
    const value = font(script, size);
    context.font = value;
    const ink = context.measureText(sample || (script === "thai" ? "สวัสดีปีใหม่" : "HAPPY NEW YEAR"));
    return [script, { value, baseline: (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2 }];
  })) as Record<Script, { value: string; baseline: number }>;

  function measure(line: string) {
    let advance = 0;
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    const measuredRuns = textRuns(line).map(run => {
      const { value, baseline } = fonts[run.script];
      context.font = value;
      const ink = context.measureText(run.text);
      const x = advance;
      if (run.text.trim()) {
        left = Math.min(left, x - ink.actualBoundingBoxLeft);
        right = Math.max(right, x + ink.actualBoundingBoxRight);
        top = Math.min(top, baseline - ink.actualBoundingBoxAscent);
        bottom = Math.max(bottom, baseline + ink.actualBoundingBoxDescent);
      }
      advance += ink.width;
      return { text: run.text, font: value, x, baseline };
    });
    return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top), runs: measuredRuns };
  }

  return { inkHeight, measure };
}

type WrappedText = { lines: string[]; width: number };

function balanceLines(text: string, cuts: number[], measureWidth: (line: string) => number, fullWidth: number, limit: number) {
  const breaks = [0, ...cuts, text.length];
  const last = breaks.length - 1;
  const widths = breaks.map((start, index) => breaks.slice(index + 1).map(
    end => measureWidth(text.slice(start, end).trim()),
  ));
  let narrowest: WrappedText = { lines: [text], width: fullWidth };

  for (let count = 2; count <= Math.min(3, last); count++) {
    const target = fullWidth / count;
    type Layout = { cost: number; width: number; cuts: number[] };
    let previous: (Layout | undefined)[] = [{ cost: 0, width: 0, cuts: [0] }];
    for (let row = 1; row <= count; row++) {
      const current: (Layout | undefined)[] = [];
      for (let end = row; end <= last - (count - row); end++) {
        for (let start = row - 1; start < end; start++) {
          const prefix = previous[start];
          if (!prefix) continue;
          const lineWidth = widths[start][end - start - 1];
          const width = Math.max(prefix.width, lineWidth);
          const insidePhrase = start > 0 && !/\s/u.test(text[breaks[start] - 1]);
          const cost = prefix.cost + (lineWidth - target) ** 2 + (insidePhrase ? (target * .65) ** 2 : 0);
          const best = current[end];
          const overflow = Math.max(0, width - limit);
          const bestOverflow = best ? Math.max(0, best.width - limit) : Infinity;
          if (!best || overflow < bestOverflow || (overflow === bestOverflow && cost < best.cost)) {
            current[end] = { cost, width, cuts: [...prefix.cuts, end] };
          }
        }
      }
      previous = current;
    }
    const balanced = previous[last];
    if (!balanced) continue;
    const layout = {
      lines: balanced.cuts.slice(1).map((end, row) => text.slice(breaks[balanced.cuts[row]], breaks[end]).trim()),
      width: balanced.width,
    };
    if (layout.width <= limit) return layout;
    if (layout.width < narrowest.width) narrowest = layout;
  }
  return narrowest;
}

export function layoutFireworkText(text: string, measureWidth: (line: string) => number, comfortableWidth: number) {
  if (text.includes("\n")) return text.split("\n");
  // The canvas can scale a slightly wider line. Use that room to keep greetings together.
  const limit = comfortableWidth * 1.3;
  const fullWidth = measureWidth(text);
  if (fullWidth <= comfortableWidth) return [text];

  const greetings = Array.from(text.matchAll(/\b(?:happy\s+)?new\s+year\b(?:\s+\d{4}\b)?|(?:สวัสดี|(?:สุขสันต์)?วัน)?ปีใหม่(?:\s+\d{4}\b)?/giu));
  const canBreak = (index: number) => index > 0 && index < text.length
    && !greetings.some(({ index: start, 0: phrase }) => index > start && index < start + phrase.length)
    && !/^[ๆฯ\p{Pe}\p{Pf}.,!?;:]/u.test(text.slice(index))
    && !/[\p{Ps}\p{Pi}]\s*$/u.test(text.slice(0, index));

  const spaces = Array.from(text.matchAll(/\s+/gu), ({ index, 0: gap }) => index + gap.length).filter(canBreak);
  const bySpaces = balanceLines(text, spaces, measureWidth, fullWidth, limit);
  if (bySpaces.width <= limit || typeof Intl.Segmenter !== "function" || !thaiCharacter.test(text)) return bySpaces.lines;

  // Unspaced Thai clauses can wrap at dictionary boundaries. Never fall back to
  // breaking Latin words or arbitrary Thai character clusters.
  const words = Array.from(new Intl.Segmenter("th", { granularity: "word" }).segment(text.replaceAll("ๆ", " ")))
    .filter(({ isWordLike }) => isWordLike);
  const thaiCuts = words.flatMap(({ index }, i) => {
    const previous = words[i - 1];
    return previous && previous.index + previous.segment.length === index &&
      thaiCharacter.test(text[index - 1]) && thaiCharacter.test(text[index]) &&
      !/^(ความ|การ|และ|หรือ|แต่|กับ)$/u.test(previous.segment) && canBreak(index) ? [index] : [];
  });
  if (!thaiCuts.length) return bySpaces.lines;
  const cuts = [...spaces, ...thaiCuts].sort((a, b) => a - b);
  return balanceLines(text, cuts, measureWidth, fullWidth, limit).lines;
}
