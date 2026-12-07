"use client";

import { Canvas, useFrame, useThree, type CanvasProps } from "@react-three/fiber";
import { Component, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import type { GraphicsQuality } from "./GraphicsQuality";

const qualityCaps = { auto: 1, low: .65, medium: 1, high: 1.5 };

function ResolutionController({ quality }: { quality: GraphicsQuality }) {
  const setDpr = useThree(state => state.setDpr);
  const perf = useRef({ mean: .017, age: 0 });
  useEffect(() => {
    setDpr(Math.min(window.devicePixelRatio || 1, qualityCaps[quality]));
    perf.current = { mean: .017, age: 0 };
  }, [quality, setDpr]);

  useFrame(({ gl }, delta) => {
    if (quality !== "auto") return;
    const state = perf.current;
    state.mean += (Math.min(delta, .09) - state.mean) * .08;
    state.age += delta;
    const active = gl.getPixelRatio();
    if (state.age >= 1.1 && state.mean > .035 && active > .57) {
      setDpr(active > .82 ? .82 : active > .66 ? .66 : .56);
      state.age = 0;
    } else if (state.age >= 5 && state.mean < .018 && active < Math.min(devicePixelRatio || 1, 1.35)) {
      setDpr(Math.min(active + .18, devicePixelRatio || 1, 1.35));
      state.age = 0;
    }
  });
  return null;
}

class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function ContextWatcher({ onLost }: { onLost: () => void }) {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    canvas.addEventListener("webglcontextlost", onLost);
    return () => canvas.removeEventListener("webglcontextlost", onLost);
  }, [canvas, onLost]);
  return null;
}

function subscribeVisibility(update: () => void) {
  document.addEventListener("visibilitychange", update);
  return () => document.removeEventListener("visibilitychange", update);
}

export function ActivityCanvas({ children, className, dpr = [1, 1.5], quality, ...props }: CanvasProps & { quality?: GraphicsQuality }) {
  const [lost, setLost] = useState(false);
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
  if (lost) return null;
  return (
    <CanvasBoundary>
      <Canvas
        {...props}
        aria-hidden="true"
        className={className}
        dpr={quality ? qualityCaps[quality] : dpr}
        frameloop={hidden ? "never" : props.frameloop}
      >
        <ContextWatcher onLost={() => setLost(true)} />
        {quality && <ResolutionController quality={quality} />}
        {children}
      </Canvas>
    </CanvasBoundary>
  );
}
