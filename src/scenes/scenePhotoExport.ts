
import { getOrnamentVariant } from "@/features/community/ornaments";

type Box = { x: number; y: number; width: number; height: number };
type Effect = { kind: string; box: Box; color: string; opacity: number };
type Artwork = NonNullable<ReturnType<typeof getOrnamentVariant>>["artwork"];

const LEGACY_SPRITE = "/assets/ui/ornaments.webp";

function localBox(g: DOMRect, stage: DOMRect): Box {
  return { x: g.left - stage.left, y: g.top - stage.top, width: g.width, height: g.height };
}

function loadPhotoAsset(src: string): Promise<HTMLImageElement> {
  let url: URL;
  try { url = new URL(src, window.location.href); } catch { return Promise.reject(new Error("Invalid scene asset")); }
  if (url.origin !== window.location.origin || !["https:", "http:"].includes(url.protocol)) {
    return Promise.reject(new Error("Scene asset is cross-origin"));
  }
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = window.setTimeout(() => reject(new Error("Scene asset timed out")), 9000);
    image.onload = () => { clearTimeout(timer); resolve(image); };
    image.onerror = () => { clearTimeout(timer); reject(new Error("Scene asset could not be decoded")); };
    image.src = url.href;
  });
}

function transparentTint(color: string) {
  if (/^#[\da-f]{6,8}$/i.test(color)) return color.slice(0, 7) + "00";
  const channels = color.match(/[\d.]+/g)?.slice(0, 3);
  return channels?.length === 3 ? "rgba(" + channels.join(",") + ",0)" : "transparent";
}

function ovalGlow(ctx: CanvasRenderingContext2D, box: Box, color: string, opacity: number) {
  if (!box.width || !box.height) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(box.x + box.width / 2, box.y + box.height / 2);
  ctx.scale(box.width / 2, box.height / 2);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, color);
  gradient.addColorStop(.34, color);
  gradient.addColorStop(1, transparentTint(color));
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function drawEffects(ctx: CanvasRenderingContext2D, effects: Effect[]) {
  for (const { kind, box, color, opacity } of effects) {
    const { x, y, width, height } = box;
    if (kind === "ornament-glow") {
      ovalGlow(ctx, box, "#ffd78c45", opacity);
      continue;
    }
    if (kind === "ground" || kind === "canopy") {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ovalGlow(ctx, box, kind === "ground" ? "#b75b28a0" : "#e7993a65", opacity);
      ctx.restore();
      continue;
    }
    if (kind === "halo") {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ovalGlow(ctx, box, "#fff1c5", opacity * .73);
      ctx.restore();
      continue;
    }
    if (kind === "ray-h" || kind === "ray-v") {
      const ray = ctx.createLinearGradient(x, y, kind === "ray-h" ? x + width : x, kind === "ray-v" ? y + height : y);
      ray.addColorStop(0, "transparent");
      ray.addColorStop(.5, "#fff6dce9");
      ray.addColorStop(1, "transparent");
      ctx.globalAlpha = opacity;
      ctx.fillStyle = ray;
      ctx.fillRect(x, y, width, height);
      ctx.globalAlpha = 1;
      continue;
    }
    const visibleColor = color === "rgba(0, 0, 0, 0)" ? "#fff6dc" : color;
    const margin = kind === "snow" ? 2 : kind === "light" ? 7 : 4;
    ovalGlow(ctx, { x: x - margin, y: y - margin, width: width + margin * 2, height: height + margin * 2 },
      visibleColor, opacity * (kind === "snow" ? .38 : .48));
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = visibleColor;
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function effectSnapshot(viewport: HTMLElement, stage: DOMRect) {
  const effects: Effect[] = [];
  for (const node of viewport.querySelectorAll<HTMLElement>("[data-photo-effect]")) {
    const kind = node.dataset.photoEffect;
    if (!kind) continue;
    const box = localBox(node.getBoundingClientRect(), stage);
    if (box.width <= 0 || box.height <= 0 || box.x > stage.width || box.y > stage.height ||
        box.x + box.width < 0 || box.y + box.height < 0) continue;
    const css = getComputedStyle(node);
    if (css.visibility === "hidden" || css.display === "none") continue;
    let opacity = Number(css.opacity);
    if (kind.startsWith("ray-") || kind === "halo" || kind === "core") {
      if (node.parentElement) opacity *= Number(getComputedStyle(node.parentElement).opacity);
    }
    if (opacity > 0) effects.push({ kind, box, opacity, color: css.backgroundColor });
  }
  return effects;
}

function snapshotPublicOrnaments(frame: HTMLElement, stage: DOMRect) {
  return [...frame.querySelectorAll<HTMLElement>("[data-photo-public][data-ornament-display]")].flatMap(node => {
    const artwork = getOrnamentVariant(node.dataset.ornamentDisplay)?.artwork;
    const art = node.querySelector<HTMLElement>("[data-photo-art]");
    const hanger = node.querySelector<HTMLElement>("[data-photo-hanger]");
    if (!artwork || !art) return [];
    return [{
      artwork, box: localBox(art.getBoundingClientRect(), stage),
      hanger: hanger ? localBox(hanger.getBoundingClientRect(), stage) : null,
    }];
  });
}

function drawOrnament(ctx: CanvasRenderingContext2D, asset: HTMLImageElement, artwork: Artwork, box: Box) {
  ctx.save();
  ctx.shadowColor = "#0009";
  ctx.shadowBlur = 2;
  ctx.shadowOffsetY = 2;
  if ("sprite" in artwork) {
    const width = asset.naturalWidth / 2;
    const height = asset.naturalHeight / 2;
    const [x, y] = artwork.sprite.split(" ").map(value => Number.parseFloat(value) / 100);
    ctx.drawImage(asset, x * width, y * height, width, height, box.x, box.y, box.width, box.height);
  } else {
    ctx.drawImage(asset, box.x, box.y, box.width, box.height);
  }
  ctx.restore();
}

export async function exportScenePhoto(viewport: HTMLElement): Promise<Blob> {
  if (!viewport.closest('[data-photo-mode="true"]')) throw new Error("Photo mode is required");
  const frame = viewport.querySelector<HTMLElement>("[data-scene-frame]");
  const image = frame?.querySelector<HTMLImageElement>("[data-photo-background]");
  const stage = viewport.getBoundingClientRect();
  if (!frame || !image || stage.width < 1 || stage.height < 1) throw new Error("Scene is not ready");

  // Capture one layout snapshot. Only scene art, public ornament layers and known effects are read.
  const scene = localBox(image.getBoundingClientRect(), stage);
  const base = image.currentSrc || image.src;
  const ornaments = snapshotPublicOrnaments(frame, stage);
  const effects = effectSnapshot(viewport, stage);
  const masks = [...frame.querySelectorAll("clipPath ellipse")].map(ellipse => ({
    cx: Number(ellipse.getAttribute("cx")), cy: Number(ellipse.getAttribute("cy")),
    rx: Number(ellipse.getAttribute("rx")), ry: Number(ellipse.getAttribute("ry")),
  }));

  const canvas = document.createElement("canvas");
  const scale = Math.min(window.devicePixelRatio || 1, 2, 2560 / Math.max(stage.width, stage.height),
    Math.sqrt(4000000 / (stage.width * stage.height)));
  canvas.width = Math.max(1, Math.round(stage.width * scale));
  canvas.height = Math.max(1, Math.round(stage.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx || typeof canvas.toBlob !== "function") throw new Error("Canvas export is unavailable");
  ctx.setTransform(canvas.width / stage.width, 0, 0, canvas.height / stage.height, 0, 0);
  ctx.imageSmoothingQuality = "high";

  const assets = new Map<string, Promise<HTMLImageElement>>();
  const assetFor = (src: string) => {
    const current = assets.get(src) ?? loadPhotoAsset(src);
    assets.set(src, current);
    return current;
  };
  const [backgroundImage, figures] = await Promise.all([
    assetFor(base),
    Promise.all(ornaments.map(async ornament => ({
      ...ornament, asset: await assetFor("sprite" in ornament.artwork ? LEGACY_SPRITE : ornament.artwork.path),
    }))),
  ]);

  const backdrop = ctx.createLinearGradient(0, 0, 0, stage.height);
  backdrop.addColorStop(0, "#254b75");
  backdrop.addColorStop(.5, "#283d3c");
  backdrop.addColorStop(1, "#392f2c");
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, stage.width, stage.height);
  // Match the stage image's object-contain, including subpixel differences in asset aspect.
  const contentScale = Math.min(scene.width / backgroundImage.naturalWidth, scene.height / backgroundImage.naturalHeight);
  const contentWidth = backgroundImage.naturalWidth * contentScale;
  const contentHeight = backgroundImage.naturalHeight * contentScale;
  const paintBackground = () => ctx.drawImage(backgroundImage,
    scene.x + (scene.width - contentWidth) / 2, scene.y + (scene.height - contentHeight) / 2, contentWidth, contentHeight);
  paintBackground();
  drawEffects(ctx, effects.filter(effect => effect.kind !== "snow"));
  for (const ornament of figures) {
    if (ornament.hanger) {
      const { x, y, width, height } = ornament.hanger;
      ctx.fillStyle = "#d4aa62";
      ctx.fillRect(x, y, width, height);
    }
    drawOrnament(ctx, ornament.asset, ornament.artwork, ornament.box);
  }
  if (masks.length > 0) {
    ctx.save();
    ctx.beginPath();
    for (const { cx, cy, rx, ry } of masks) {
      if (rx <= 0 || ry <= 0) continue;
      ctx.moveTo(scene.x + (cx + rx) * scene.width, scene.y + cy * scene.height);
      ctx.ellipse(scene.x + cx * scene.width, scene.y + cy * scene.height, rx * scene.width, ry * scene.height, 0, 0, Math.PI * 2);
    }
    ctx.clip();
    paintBackground();
    ctx.restore();
  }
  drawEffects(ctx, effects.filter(effect => effect.kind === "snow"));

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG encoding failed")), "image/png");
  });
}

