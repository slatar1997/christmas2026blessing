import type { CSSProperties } from "react";
import type { EffectQuality } from "./scenePreferences";
import styles from "./ornament-effects.module.css";

const PARTICLES: Record<EffectQuality, number> = { low: 0, medium: 1, high: 2 };
const BURST: Record<EffectQuality, number> = { low: 0, medium: 4, high: 8 };

export function OrnamentSparkles({ anchor, quality, reducedMotion }: {
  anchor: number;
  quality: EffectQuality;
  reducedMotion: boolean;
}) {
  const count = reducedMotion ? 0 : PARTICLES[quality];
  return <span className={styles.sparkles} data-ornament-effects={anchor} data-effect-quality={quality} aria-hidden="true">
    <span className={styles.glow} data-photo-effect="ornament-glow"
      style={{ animationDelay: `${-(anchor * 73 % 460) / 100}s` }} />
    {Array.from({ length: count }, (_, index) => {
      const phase = (anchor * 37 + index * 47) % 101;
      return <span key={index} className={styles.mote} data-photo-effect="ornament-mote" style={{
        left: (index === 0 ? 5 + phase % 18 : 74 + phase % 19) + "%",
        top: 24 + phase % 48 + "%",
        animationDelay: `${-phase / 23}s`, animationDuration: `${3.55 + phase / 75}s`,
      }} />;
    })}
  </span>;
}

export function OrnamentBurst({ quality, reducedMotion }: { quality: EffectQuality; reducedMotion: boolean }) {
  const count = reducedMotion ? 0 : BURST[quality];
  return <span className={styles.burst} aria-hidden="true">
    <span className={styles.ring} />
    {Array.from({ length: count }, (_, index) => {
      const angle = index * 2.4 + .6;
      const distance = 16 + (index * 9 % 19);
      return <span key={index} className={styles.ember} style={{
        "--ember-x": `${Math.cos(angle) * distance}px`, "--ember-y": `${Math.sin(angle) * distance}px`,
        animationDelay: `${index * 21}ms`,
      } as CSSProperties} />;
    })}
  </span>;
}
