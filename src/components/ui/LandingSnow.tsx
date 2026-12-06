"use client";

import { useEffect, useRef } from "react";

const flakes = Array.from({ length: 16 }, (_, index) => ({
  left: `${(index * 37 + 11) % 100}%`,
  animationDelay: `${-index * 1.3}s`,
  animationDuration: `${14 + index % 8}s`,
  opacity: 0.29 + (index % 4) * 0.12,
}));

export function LandingSnow() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateVisibility = () => layer.current?.toggleAttribute("data-paused", document.hidden);
    updateVisibility();
    layer.current?.toggleAttribute("data-low-power", navigator.hardwareConcurrency <= 4);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  return (
    <div ref={layer} aria-hidden="true" className="landing-snow pointer-events-none absolute inset-0 overflow-hidden">
      {flakes.map((style, index) => <span key={style.left} style={style} className={index >= 9 ? "hidden sm:block" : undefined} />)}
    </div>
  );
}

