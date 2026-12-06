"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useId, useRef, useState, type ReactNode } from "react";
import { Gift, Mail, PackageOpen, TreePine, X } from "lucide-react";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { useReducedMotion } from "@/features/graphics/useReducedMotion";
import { PAPER_PALETTE, RIBBON_PALETTE, type GiftAppearance } from "./giftAppearance";

import styles from "./gift-reveal.module.css";

const GiftBoxScene = dynamic(() => import("./GiftBoxScene"), { ssr: false });

export function GiftBoxPreview({ appearance, openedAt, animating = false, photoUrls = [], letter, globe }: {
  appearance: GiftAppearance;
  openedAt: number | null;
  animating?: boolean;
  photoUrls?: string[];
  letter?: ReactNode;
  globe?: ReactNode;
}) {
  const titleId = useId();
  const [selected, setSelected] = useState<"letter" | "globe" | null>(null);
  const activeAttachment = selected === "letter" ? letter : selected === "globe" ? globe : null;
  const [angle, setAngle] = useState(-0.48);
  const reduced = useReducedMotion();
  const drag = useRef<{ id: number; x: number } | null>(null);
  const moved = useRef(false);
  const reveal = openedAt !== null && !animating;

  return (
    <div className="min-w-0">
      <div className="relative">
      <button type="button" aria-label="หมุนดูโมเดลกล่องของขวัญ 3D" aria-describedby="gift-orbit"
        data-gift-stage
        className="relative mx-auto block h-[clamp(285px,50vw,500px)] w-full cursor-grab touch-pan-y select-none rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--action)] active:cursor-grabbing"
        onClick={(event) => {
          if (event.detail === 0 || !moved.current) setAngle((current) => current + Math.PI / 8);
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          setAngle((current) => current + (event.key === "ArrowLeft" ? -Math.PI : Math.PI) / 8);
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          moved.current = false;
          drag.current = { id: event.pointerId, x: event.clientX };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const current = drag.current;
          if (!current || current.id !== event.pointerId) return;
          const dx = event.clientX - current.x;
          if (!moved.current && Math.abs(dx) < 5) return;
          moved.current = true;
          current.x = event.clientX;
          const turn = dx * Math.PI * 2 / Math.min(520, event.currentTarget.clientWidth);
          setAngle((value) => value + turn);
        }}
        onLostPointerCapture={() => { drag.current = null; }}
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center [[data-gift-stage]:has(canvas)_&]:invisible"
          style={{ color: RIBBON_PALETTE[appearance.ribbon].dot }}>
          <span className="grid h-36 w-36 place-items-center rounded-2xl" style={{ backgroundColor: PAPER_PALETTE[appearance.paper].dot }}>
            {openedAt === null ? <Gift size={74} strokeWidth={1.25} /> : <PackageOpen size={74} strokeWidth={1.25} />}
          </span>
        </span>
        <GiftBoxScene {...appearance} angle={angle} openedAt={openedAt} reduced={reduced} animating={animating} />
      </button>
      {reveal && photoUrls.length > 0 && (
        <div className={styles.polaroids} data-gift-polaroids data-count={photoUrls.length}>
          {photoUrls.map((url, index) => (
            <figure className={styles.polaroid} key={url + index}>
              <div className={styles.photo}>
                <Image src={url} alt={`รูปที่ ${index + 1} ในกล่องของขวัญ`} fill unoptimized className="object-contain" />
              </div>
            </figure>
          ))}
        </div>
      )}
      {reveal && (letter || globe) && (
        <div className={styles.keepsakes} data-gift-keepsakes data-after-photos={photoUrls.length > 0}>
          {letter && <button type="button" aria-haspopup="dialog" onClick={() => setSelected("letter")} className={styles.keepsake} data-item="letter">
            <span className={styles.envelopeMark} aria-hidden="true"><Mail size={22} /></span>
            <span>เปิดจดหมาย</span>
          </button>}
          {globe && <button type="button" aria-haspopup="dialog" onClick={() => setSelected("globe")} className={styles.keepsake} data-item="globe">
            <span className={styles.globeMark} aria-hidden="true"><TreePine size={19} /></span>
            <span>ดูลูกแก้ว</span>
          </button>}
        </div>
      )}
      </div>
      <p id="gift-orbit" className="mt-2 text-center text-sm text-[var(--muted)]">ลากซ้าย–ขวาเพื่อหมุนกล่อง</p>
      {reveal && activeAttachment && (
        <ModalDialog aria-labelledby={titleId} onDismiss={() => setSelected(null)} dismissOnBackdrop
          className={styles.attachmentDialog} data-gift-attachment-dialog={selected}>
          <div className={styles.attachmentHeader}>
            <h2 id={titleId} className="font-bold">{selected === "letter" ? "จดหมายในกล่อง" : "ลูกแก้วหิมะในกล่อง"}</h2>
            <button type="button" onClick={() => setSelected(null)} aria-label="ปิดของแนบ"
              className="grid size-11 shrink-0 place-items-center rounded-lg border border-[var(--border)] hover:border-[var(--action)]">
              <X size={19} aria-hidden="true" />
            </button>
          </div>
          <div className={styles.attachmentBody}>{activeAttachment}</div>
        </ModalDialog>
      )}
    </div>
  );
}
