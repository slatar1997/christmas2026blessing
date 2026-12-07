"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { paginateLetter, wrapLetter } from "./letterPages";

const fallback = { width: 260, inset: 22, size: 16, epoch: 0 };

export function useLetterPaper(active: boolean, family: string, message: string, recipient: string, sender: string) {
  const paper = useRef<HTMLElement>(null);
  const [metrics, setMetrics] = useState(fallback);
  useEffect(() => {
    const element = paper.current;
    if (!active || !element) return;
    let cancelled = false;
    let epoch = 0;
    function update() {
      if (!element || cancelled) return;
      const css = getComputedStyle(element);
      const inset = parseFloat(css.paddingInlineStart);
      const width = element.clientWidth - inset - parseFloat(css.paddingInlineEnd);
      const size = parseFloat(css.fontSize);
      if (width <= 0 || size <= 0) return;
      setMetrics(old => old.width === width && old.size === size && old.inset === inset && old.epoch === epoch
        ? old : { width, size, inset, epoch });
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    const sample = message + recipient + sender;
    void Promise.allSettled([document.fonts.load("400 16px " + family, sample), document.fonts.load("600 24px " + family, sample)])
      .then(() => { epoch += 1; update(); });
    return () => { cancelled = true; observer.disconnect(); };
  }, [active, family, message, recipient, sender]);

  const layout = useMemo(() => {
    const { width, size, inset } = metrics;
    const headingSize = size * 1.42;
    const signatureSize = size * .95;
    const bodyFont = "400 " + size + "px " + family;
    const headingFont = "600 " + headingSize + "px " + family;
    const signatureFont = "600 " + signatureSize + "px " + family;
    const canvas = metrics === fallback ? null : document.createElement("canvas").getContext("2d");
    function measure(font: string, text: string) {
      if (!canvas) return text.length * size * .66;
      canvas.font = font;
      return canvas.measureText(text).width;
    }
    // Reserve two pixels for subpixel differences between inline layout and Canvas metrics.
    const available = width - 2;
    return {
      width, size, inset, headingSize, signatureSize, bodyFont, headingFont, signatureFont,
      pages: paginateLetter(message, available, text => measure(bodyFont, text)),
      recipient: recipient ? wrapLetter(recipient, available, text => measure(headingFont, text)) : [],
      sender: sender ? wrapLetter(sender, available, text => measure(signatureFont, text)) : [],
      photoColumns: width >= 360 ? 2 : 1,
    };
  }, [family, message, metrics, recipient, sender]);
  return { paper, layout };
}
