import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { OrnamentArt } from "@/features/community/OrnamentArt";
import type { PublicWish } from "@/features/community/wishes";
import styles from "./ornament-effects.module.css";

const submittedAt = new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok",
});

export function useOrnamentWishPreview(enabled: boolean) {
  const [target, setTarget] = useState<HTMLButtonElement | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    pending.current = null;
    setTarget(null);
  }, []);

  function open(button: HTMLButtonElement, delay = 0) {
    if (!enabled) return;
    window.clearTimeout(timer.current);
    pending.current = button;
    if (delay === 0) setTarget(button);
    else timer.current = window.setTimeout(() => {
      if (button.isConnected) setTarget(button);
    }, delay);
  }

  function leave(button: HTMLButtonElement) {
    if (pending.current === button) close();
    else setTarget(previous => previous === button ? null : previous);
  }

  useEffect(() => {
    if (!enabled) queueMicrotask(close);
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !pending.current) return;
      event.preventDefault();
      close();
    }
    window.addEventListener("keydown", escape, true);
    return () => {
      window.clearTimeout(timer.current);
      pending.current = null;
      window.removeEventListener("keydown", escape, true);
    };
  }, [enabled, close]);

  return { target: enabled && target?.isConnected ? target : null, open, leave, close };
}

export function OrnamentWishPreview({ id, wish, count, anchor }: {
  id: string;
  wish: PublicWish;
  count: number;
  anchor: HTMLButtonElement;
}) {
  const card = useRef<HTMLDivElement | null>(null);
  const date = new Date(wish.created_at);

  useLayoutEffect(() => {
    const tip = card.current;
    const stage = tip?.offsetParent;
    if (!tip || !(stage instanceof HTMLElement)) return;
    function position() {
      if (!tip || !stage || !anchor.isConnected) return;
      const bounds = stage.getBoundingClientRect();
      const branch = anchor.getBoundingClientRect();
      const width = tip.offsetWidth;
      const height = tip.offsetHeight;
      const margin = 12;
      const gap = 8;
      const clamp = (value: number, limit: number) => Math.max(margin, Math.min(value, limit - margin));
      const right = branch.right - bounds.left + gap;
      const left = branch.left - bounds.left - width - gap;
      let x = right;
      let y = branch.top - bounds.top + (branch.height - height) / 2;
      if (right + width + margin > bounds.width) {
        if (left >= margin) x = left;
        else {
          x = branch.left - bounds.left + (branch.width - width) / 2;
          const below = branch.bottom - bounds.top + gap;
          const above = branch.top - bounds.top - height - gap;
          y = below + height + margin <= bounds.height ? below : above;
          if (y < margin) {
            tip.style.visibility = "hidden";
            return;
          }
        }
      }
      tip.style.left = `${clamp(x, bounds.width - width)}px`;
      tip.style.top = `${clamp(y, bounds.height - height)}px`;
      tip.style.visibility = "visible";
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(stage);
    observer.observe(tip);
    return () => observer.disconnect();
  }, [anchor, wish.id]);

  return <div id={id} ref={card} role="tooltip" data-wish-preview={wish.id} className={styles.preview}>
    <div className="mb-2 flex items-center gap-2">
      <span className="size-8 shrink-0"><OrnamentArt value={wish.ornament_type} /></span>
      <div className="min-w-0">
        <p className="text-xs font-bold text-[#ffda9a]" dir="auto">{wish.sender_name || "ไม่ระบุชื่อ · Anonymous"}</p>
        {!Number.isNaN(date.getTime()) && <time className="text-[.67rem] text-[#ecdcc3]" dateTime={wish.created_at}>{submittedAt.format(date)} น.</time>}
      </div>
    </div>
    <p className="whitespace-pre-wrap text-sm leading-relaxed" dir="auto">{wish.message}</p>
    <p className="mt-2 border-t border-[#edc57b40] pt-2 text-[.68rem] text-[#f5d598]">{count} คำอวยพรบนกิ่ง · {count} on this branch</p>
    <p className="text-[.68rem] text-[#ecdcc3]">กดเพื่อเปิดอ่าน · Open wish reader</p>
  </div>;
}
