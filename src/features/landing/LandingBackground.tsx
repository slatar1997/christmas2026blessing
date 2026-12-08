"use client";

import { useEffect, useRef } from "react";
import { createLandingFlightRenderer } from "./landingFlightRenderer";
import { landingFlightVariants, type LandingFlightVariant } from "./landingFlightRig";

async function loadLayer(path: string) {
  const image = new Image();
  image.src = path;
  await image.decode();
  return image;
}

export function LandingBackground() {
  const background = useRef<HTMLImageElement>(null);
  const flight = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const image = background.current;
    const canvas = flight.current;
    if (!image || !canvas) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const centered = matchMedia("(min-width: 640px)");
    let renderer: ReturnType<typeof createLandingFlightRenderer>;
    let requested: LandingFlightVariant | undefined;
    let ready: LandingFlightVariant | undefined;
    let frame = 0;
    let previous: number | undefined;
    let elapsed = 0;
    let disposed = false;
    let cannotRender = false;

    function pause() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = undefined;
    }

    function tick(now: number) {
      if (previous !== undefined) elapsed = (elapsed + Math.min(now - previous, 60) / 1000) % 8;
      previous = now;
      renderer?.draw(elapsed);
      frame = requestAnimationFrame(tick);
    }

    function position(layer: HTMLCanvasElement, source: HTMLImageElement, variant: LandingFlightVariant) {
      const [sourceWidth, sourceHeight] = variant.image;
      const [x, y, width, height] = variant.crop;
      const { width: viewWidth, height: viewHeight } = source.getBoundingClientRect();
      const scale = Math.max(viewWidth / sourceWidth, viewHeight / sourceHeight);
      const left = (viewWidth - sourceWidth * scale) * .5 + x * scale;
      const top = (viewHeight - sourceHeight * scale) * (centered.matches ? .5 : .4) + y * scale;
      layer.style.left = `${left}px`;
      layer.style.top = `${top}px`;
      layer.style.width = `${width * scale}px`;
      layer.style.height = `${height * scale}px`;
      const dpr = Math.min(devicePixelRatio, 1.75, 1 / scale);
      const pixelWidth = Math.max(1, Math.round(width * scale * dpr));
      const pixelHeight = Math.max(1, Math.round(height * scale * dpr));
      if (layer.width !== pixelWidth) layer.width = pixelWidth;
      if (layer.height !== pixelHeight) layer.height = pixelHeight;
    }

    function refresh() {
      if (!image || !canvas || disposed) return;
      if (motion.matches || cannotRender) canvas.hidden = true;
      if (motion.matches || document.hidden || cannotRender) {
        pause();
        return;
      }
      if (!image.complete || !image.naturalWidth || !image.currentSrc) return;
      const filename = new URL(image.currentSrc).pathname.split("/").at(-1) as keyof typeof landingFlightVariants;
      const variant = landingFlightVariants[filename];
      if (!variant) return;
      if (ready === variant) {
        position(canvas, image, variant);
        renderer?.draw(elapsed);
        canvas.hidden = false;
        if (!frame) frame = requestAnimationFrame(tick);
        return;
      }
      if (requested === variant) return;
      pause();
      canvas.hidden = true;
      ready = undefined;
      renderer ??= createLandingFlightRenderer(canvas);
      if (!renderer) {
        cannotRender = true;
        return;
      }
      requested = variant;
      const prefix = `/assets/ui/landing-flight-${variant.name}`;
      void Promise.all([loadLayer(prefix + "-sky.webp"), loadLayer(prefix + "-subjects.webp")])
        .then(([sky, subjects]) => {
          if (disposed || requested !== variant || cannotRender) return;
          renderer?.prepare(variant, sky, subjects);
          ready = variant;
          refresh();
        }).catch(() => {
          // The original picture remains visible if either optional layer fails.
        });
    }

    function contextLost(event: Event) {
      event.preventDefault();
      cannotRender = true;
      refresh();
    }

    const observer = new ResizeObserver(refresh);
    observer.observe(image);
    image.addEventListener("load", refresh);
    canvas.addEventListener("webglcontextlost", contextLost);
    motion.addEventListener("change", refresh);
    centered.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    refresh();

    return () => {
      disposed = true;
      pause();
      observer.disconnect();
      image.removeEventListener("load", refresh);
      canvas.removeEventListener("webglcontextlost", contextLost);
      motion.removeEventListener("change", refresh);
      centered.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      renderer?.dispose();
    };
  }, []);

  return <div aria-hidden="true" className="pointer-events-none absolute inset-0">
    <picture className="absolute inset-0">
      <source media="(max-width: 660px) and (min-resolution: 2dppx)" srcSet="/assets/ui/christmas-village-portrait-2k.webp" />
      <source media="(max-width: 660px)" srcSet="/assets/ui/christmas-village-portrait.webp" />
      <img ref={background} src="/assets/ui/christmas-village.webp" alt="" fetchPriority="high"
        className="h-full w-full object-cover object-[50%_40%] sm:object-center" />
    </picture>
    <canvas ref={flight} data-landing-flight className="absolute" hidden />
  </div>;
}
