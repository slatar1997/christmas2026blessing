"use client";

import { useEffect, useRef } from "react";
import { createLandingFlightRenderer } from "./landingFlightRenderer";
import { landingFlightVariants, type LandingFlightVariant } from "./landingFlightRig";
import styles from "./landingVillage.module.css";

const flightSeconds = 12;
const wideWindows = [
  [63, 368, 42], [283, 400, 58], [330, 400, 74], [380, 422, 51], [438, 382, 38],
  [509, 433, 58], [570, 437, 66], [617, 463, 78], [727, 461, 68], [790, 442, 37],
];
const portraitWindows = [
  [73, 516, 51], [136, 501, 47], [211, 519, 48], [270, 501, 61], [276, 539, 46],
  [334, 527, 46], [389, 530, 47], [441, 517, 60], [512, 492, 79], [546, 520, 59],
];

function Windows({ portrait }: { portrait?: boolean }) {
  const width = portrait ? 600 : 1000;
  const height = portrait ? 900 : 1000 * 1024 / 1536;
  return (portrait ? portraitWindows : wideWindows).map(([x, y, spread], index) => (
    <span key={x} className={styles.window} style={{ left: `${x / width * 100}%`, top: `${y / height * 100}%`, width: `${spread / width * 100}%` }}>
      <i className={styles.mote} style={{ animationDelay: `${-index * 1.71}s` }} />
      <i className={styles.mote} style={{ animationDelay: `${-index * 2.09 - 2}s` }} />
    </span>
  ));
}

async function loadImage(path: string) {
  const image = new Image();
  image.src = path;
  await image.decode();
  return image;
}

export function LandingBackground() {
  const background = useRef<HTMLImageElement>(null);
  const patch = useRef<HTMLDivElement>(null);
  const flight = useRef<HTMLCanvasElement>(null);
  const lights = useRef<HTMLDivElement>(null);
  const wideLights = useRef<HTMLDivElement>(null);
  const portraitLights = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const image = background.current;
    const canvas = flight.current;
    const sky = patch.current;
    const lighting = lights.current;
    const title = image?.closest("main")?.querySelector("[data-landing-flight-floor]");
    if (!image || !canvas || !sky || !lighting || !title) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const centered = matchMedia("(min-width: 640px)");
    let renderer: ReturnType<typeof createLandingFlightRenderer>;
    let requested: LandingFlightVariant | undefined;
    let ready: LandingFlightVariant | undefined;
    let frame = 0;
    let previous: number | undefined;
    let elapsed = 4;
    let disposed = false;
    let cannotRender = false;
    let sceneWidth = 0;
    let craftWidth = 0;
    let routeBase = 0;
    let rise = 0;

    function pause() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = undefined;
    }

    function draw() {
      if (!canvas) return;
      const progress = (elapsed % flightSeconds) / flightSeconds;
      // Wrap only when the entire canvas is offscreen, including its padding.
      const x = progress * (sceneWidth + craftWidth + 24) - craftWidth - 12;
      const y = routeBase - Math.sin(progress * Math.PI) * rise;
      canvas.style.transform = `translate3d(${x}px,${y}px,0)`;
      renderer?.draw(elapsed);
    }

    function tick(now: number) {
      if (previous !== undefined) elapsed = (elapsed + Math.min(now - previous, 60) / 1000) % 24;
      previous = now;
      draw();
      frame = requestAnimationFrame(tick);
    }

    function layout(source: HTMLImageElement, variant: LandingFlightVariant) {
      if (!canvas || !sky || !lighting || !title) return;
      const [sourceWidth, sourceHeight] = variant.image;
      const [x, y, width, height] = variant.crop;
      const bounds = source.getBoundingClientRect();
      const scale = Math.max(bounds.width / sourceWidth, bounds.height / sourceHeight);
      const left = (bounds.width - sourceWidth * scale) * .5;
      const top = (bounds.height - sourceHeight * scale) * (centered.matches ? .2 : .4);
      Object.assign(lighting.style, {
        left: `${left}px`, top: `${top}px`,
        width: `${sourceWidth * scale}px`, height: `${sourceHeight * scale}px`,
      });
      const portrait = variant.name !== "wide";
      if (wideLights.current) wideLights.current.hidden = portrait;
      if (portraitLights.current) portraitLights.current.hidden = !portrait;
      lighting.hidden = false;

      Object.assign(sky.style, {
        left: `${left + x * scale}px`, top: `${top + y * scale}px`,
        width: `${width * scale}px`, height: `${height * scale}px`,
      });
      sceneWidth = bounds.width;
      const titleTop = title.getBoundingClientRect().top - bounds.top;
      const floor = Math.min(titleTop, top + sourceHeight * scale * (portrait ? .32 : .31));
      const skyTop = Math.min(64, floor * .31);
      const room = Math.max(0, floor - skyTop - 13);
      rise = Math.min(22, room * .17);
      const craftScale = Math.min((room - rise) / height, sceneWidth * (portrait ? .69 : .46) / width);
      craftWidth = width * Math.max(0, craftScale);
      const craftHeight = height * Math.max(0, craftScale);
      routeBase = skyTop + rise + (room - rise - craftHeight) * .50;
      canvas.style.width = `${craftWidth}px`;
      canvas.style.height = `${craftHeight}px`;
      const dpr = Math.min(devicePixelRatio, 1.75);
      const pixelWidth = Math.min(width, Math.max(1, Math.round(craftWidth * dpr)));
      const pixelHeight = Math.min(height, Math.max(1, Math.round(craftHeight * dpr)));
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    }

    function refresh() {
      if (!image || !canvas || !sky || !lighting || disposed) return;
      lighting.toggleAttribute("data-paused", document.hidden);
      const filename = image.currentSrc.split("/").at(-1) as keyof typeof landingFlightVariants;
      const variant = landingFlightVariants[filename];
      if (variant) layout(image, variant);

      if (motion.matches || cannotRender || craftWidth < 64 || ready !== variant) {
        canvas.hidden = true;
        sky.hidden = true;
      }
      if (motion.matches || document.hidden || cannotRender || craftWidth < 64) {
        pause();
        return;
      }
      if (!variant || !image.complete || !image.naturalWidth) return;
      if (ready === variant) {
        draw();
        sky.hidden = false;
        canvas.hidden = false;
        if (!frame) frame = requestAnimationFrame(tick);
        return;
      }
      if (requested === variant) return;
      pause();
      ready = undefined;
      renderer ??= createLandingFlightRenderer(canvas);
      if (!renderer) {
        cannotRender = true;
        return;
      }
      requested = variant;
      const prefix = `/assets/ui/landing-flight-${variant.name}`;
      const skyUrl = prefix + "-sky.webp";
      void Promise.all([loadImage(skyUrl), loadImage(prefix + "-subjects.webp")]).then(([, subjects]) => {
        if (disposed || requested !== variant || cannotRender) return;
        sky.style.backgroundImage = `url("${skyUrl}")`;
        renderer?.prepare(variant, subjects);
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
    observer.observe(title);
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

  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    <picture className="absolute inset-0">
      <source media="(max-width: 660px) and (min-resolution: 2dppx)" srcSet="/assets/ui/christmas-village-portrait-2k.webp" />
      <source media="(max-width: 660px)" srcSet="/assets/ui/christmas-village-portrait.webp" />
      <img ref={background} src="/assets/ui/christmas-village.webp" alt="" fetchPriority="high"
        className="h-full w-full object-cover object-[50%_40%] sm:object-[50%_20%]" />
    </picture>
    <div ref={patch} data-landing-sky-repair className="absolute bg-size-[100%_100%]" hidden />
    <canvas ref={flight} data-landing-flight className="absolute top-0 left-0 will-change-transform" hidden />
    <div className="landing-shade absolute inset-0" />
    <div ref={lights} data-landing-village className={styles.lighting} hidden>
      <div ref={wideLights}><Windows /></div>
      <div ref={portraitLights} hidden><Windows portrait /></div>
    </div>
  </div>;
}
