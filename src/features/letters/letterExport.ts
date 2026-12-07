import { stickerArtwork, type LetterPaperStyle } from "./letterAppearance";
import type { LetterDecoration } from "./letterCustomization";
import { PAPER_LAYOUT } from "./letterPages";
import type { useLetterPaper } from "./useLetterPaper";

async function loadArtwork(url: string, privatePhoto = false) {
  const source = new URL(url, location.href);
  if (source.origin !== location.origin) throw new Error("Unexpected image source");
  const response = await fetch(source, { cache: privatePhoto ? "no-store" : "default" });
  if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) throw new Error("Unavailable photo");
  const objectUrl = URL.createObjectURL(await response.blob());
  const image = new Image();
  image.src = objectUrl;
  try {
    await image.decode();
    return { image, release: () => URL.revokeObjectURL(objectUrl) };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

export async function downloadLetterPage({ paper, layout, ink, decorations, photos, page }: {
  paper: LetterPaperStyle;
  layout: ReturnType<typeof useLetterPaper>["layout"];
  ink: string;
  decorations: LetterDecoration[];
  photos: string[];
  page: number;
}) {
  const { width, size, inset, photoColumns } = layout;
  const { lines, first, last } = layout.pages[page];
  const names = {
    recipient: first ? layout.recipient : [],
    sender: last ? layout.sender : [],
  };
  const pictureSources = last ? photos : [];
  const headingLine = layout.headingSize * PAPER_LAYOUT.headingLine;
  const bodyLine = size * PAPER_LAYOUT.bodyLine;
  const signatureLine = layout.signatureSize * PAPER_LAYOUT.signatureLine;
  const photoWidth = (width - (photoColumns - 1) * PAPER_LAYOUT.photoGap) / photoColumns;
  const photoHeight = photoWidth * .75;
  const photoRows = Math.ceil(pictureSources.length / photoColumns);
  const sectionHeights = [
    decorations.length && PAPER_LAYOUT.decorationHeight,
    names.recipient.length * headingLine,
    lines.reduce((sum, line) => sum + bodyLine + line.gapAfter, 0),
    names.sender.length * signatureLine,
    photoRows ? photoRows * (photoHeight + PAPER_LAYOUT.photoGap) - PAPER_LAYOUT.photoGap : 0,
  ].filter(Boolean);
  const pageWidth = width + inset * 2;
  const pageHeight = Math.max(188, inset * 2 + sectionHeights.reduce((sum, value) => sum + value, 0) +
    Math.max(0, sectionHeights.length - 1) * PAPER_LAYOUT.sectionGap);
  const ratio = 1080 / pageWidth;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = Math.ceil(pageHeight * ratio);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.scale(ratio, ratio);

  const background = context.createRadialGradient(pageWidth / 2, pageHeight * .36, 12,
    pageWidth / 2, pageHeight * .36, Math.max(pageWidth, pageHeight) * .72);
  background.addColorStop(0, paper.paper);
  background.addColorStop(1, paper.edge);
  context.fillStyle = background;
  context.fillRect(0, 0, pageWidth, pageHeight);
  context.strokeStyle = paper.frame;
  context.lineWidth = .85;
  if (paper.id === "workshop") context.setLineDash([3, 2]);
  context.strokeRect(9, 9, pageWidth - 18, pageHeight - 18);
  context.setLineDash([]);
  if (paper.id !== "minimal") {
    context.globalAlpha = .48;
    context.strokeRect(13, 13, pageWidth - 26, pageHeight - 26);
    context.globalAlpha = 1;
  }

  let y = inset;
  let needGap = false;
  const startSection = () => {
    if (needGap) y += PAPER_LAYOUT.sectionGap;
    needGap = true;
  };
  if (decorations.length) {
    startSection();
    for (const item of decorations) {
      const { image, release } = await loadArtwork(stickerArtwork(item.sticker));
      try {
        context.save();
        context.translate(inset + item.x * width, y + item.y * PAPER_LAYOUT.decorationHeight);
        context.rotate(item.rotation * Math.PI / 180);
        const stickerSize = item.size * PAPER_LAYOUT.stickerScale;
        context.drawImage(image, -stickerSize / 2, -stickerSize / 2, stickerSize, stickerSize);
        context.restore();
      } finally { release(); }
    }
    y += PAPER_LAYOUT.decorationHeight;
  }
  context.fillStyle = ink;
  context.textBaseline = "middle";
  function drawText(text: string, height: number, align: CanvasTextAlign = "left") {
    if (!context) return;
    context.textAlign = align;
    context.fillText(text, align === "right" ? inset + width : inset, y + height / 2);
    y += height;
  }
  if (names.recipient.length) {
    startSection();
    context.font = layout.headingFont;
    names.recipient.forEach(text => drawText(text, headingLine));
  }
  if (lines.length) {
    startSection();
    context.font = layout.bodyFont;
    for (const line of lines) {
      drawText(line.text, bodyLine);
      y += line.gapAfter;
    }
  }
  if (names.sender.length) {
    startSection();
    context.font = layout.signatureFont;
    names.sender.forEach(text => drawText(text, signatureLine, "right"));
  }
  if (pictureSources.length) {
    startSection();
    for (const [index, url] of pictureSources.entries()) {
      const { image, release } = await loadArtwork(url, true);
      try {
        const left = inset + (index % photoColumns) * (photoWidth + PAPER_LAYOUT.photoGap);
        const top = y + Math.floor(index / photoColumns) * (photoHeight + PAPER_LAYOUT.photoGap);
        const scale = Math.min((photoWidth - 12) / image.naturalWidth, (photoHeight - 12) / image.naturalHeight);
        const w = image.naturalWidth * scale;
        const h = image.naturalHeight * scale;
        context.fillStyle = "#fffaf0";
        context.fillRect(left, top, photoWidth, photoHeight);
        context.drawImage(image, left + (photoWidth - w) / 2, top + (photoHeight - h) / 2, w, h);
      } finally { release(); }
    }
  }

  const file = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Export failed")), "image/png"));
  const url = URL.createObjectURL(file);
  const download = document.createElement("a");
  download.href = url;
  download.download = "santa-letter-" + (page + 1) + ".png";
  document.body.append(download);
  download.click();
  download.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 15000);
}
