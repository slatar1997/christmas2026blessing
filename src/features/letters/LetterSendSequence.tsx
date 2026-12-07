"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ENVELOPE_STYLES } from "./letterAppearance";
import { LETTER_SEALS, SEAL_COLORS, type LetterCustomization } from "./letterCustomization";
import styles from "./letter.module.css";

export function LetterSendSequence({ envelope, appearance, children }: {
  envelope: string;
  appearance: LetterCustomization;
  children: ReactNode;
}) {
  const [complete, setComplete] = useState(false);
  const [play, setPlay] = useState(0);
  const colors = ENVELOPE_STYLES.find(item => item.id === envelope) ?? ENVELOPE_STYLES[0];
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stopMotion = () => { if (motion.matches) setComplete(true); };
    stopMotion();
    motion.addEventListener("change", stopMotion);
    const fallback = window.setTimeout(() => setComplete(true), 1880);
    return () => {
      window.clearTimeout(fallback);
      motion.removeEventListener("change", stopMotion);
    };
  }, [play]);
  return <div className="grid justify-items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--night)] p-4">
    <div key={play} className={styles.sendStage} data-complete={complete}
      style={{ "--light": colors.light, "--mid": colors.mid, "--dark": colors.dark } as CSSProperties} aria-hidden="true">
      <span className={styles.sendBack} />
      <span className={styles.sendSheet} />
      <span className={styles.sendPocket} />
      <span className={styles.sendFlap} />
      <span className={styles.sendSeal} style={{ "--wax": SEAL_COLORS[appearance.sealColor] } as CSSProperties}
        onAnimationEnd={() => setComplete(true)}>{LETTER_SEALS[appearance.seal]}</span>
    </div>
    {complete ? <>
      <div className="w-full" role="status">{children}</div>
      <button type="button" className="min-h-11 text-sm text-[var(--action)]" onClick={() => { setComplete(false); setPlay(value => value + 1); }}>
        เล่นการปิดซองอีกครั้ง · Replay sealing
      </button>
    </> : <button type="button" className="min-h-11 text-sm text-[var(--action)]" onClick={() => setComplete(true)}>
      ข้าม · Skip sealing
    </button>}
  </div>;
}
