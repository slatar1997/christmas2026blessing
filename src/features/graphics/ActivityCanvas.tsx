"use client";

import { Canvas, useThree, type CanvasProps } from "@react-three/fiber";
import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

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

export function ActivityCanvas({ children, className, ...props }: CanvasProps) {
  const [lost, setLost] = useState(false);
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
  if (lost) return null;
  return (
    <CanvasBoundary>
      <Canvas
        {...props}
        aria-hidden="true"
        className={className}
        dpr={[1, 1.5]}
        frameloop={hidden ? "never" : props.frameloop}
      >
        <ContextWatcher onLost={() => setLost(true)} />
        {children}
      </Canvas>
    </CanvasBoundary>
  );
}
