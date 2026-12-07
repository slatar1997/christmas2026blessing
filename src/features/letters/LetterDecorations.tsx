"use client";

import { useState, type PointerEvent } from "react";
import Image from "next/image";
import { LETTER_STICKERS, stickerArtwork, stampArtwork } from "./letterAppearance";
import { LETTER_FONTS, LETTER_INKS, LETTER_SEALS, LETTER_STAMPS, MAX_DECORATIONS, SEAL_NAMES, SEAL_COLOR_NAMES, STAMP_NAMES, readLetterCustomization, type LetterCustomization, type LetterDecoration } from "./letterCustomization";
import { PAPER_LAYOUT } from "./letterPages";
import styles from "./letter.module.css";

export function DecorationBand({ items, selected, onSelect, onMove }: {
  items: LetterDecoration[];
  selected?: number;
  onSelect?: (index: number) => void;
  onMove?: (index: number, x: number, y: number) => void;
}) {
  if (!items.length) return null;
  function move(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const bounds = event.currentTarget.parentElement?.getBoundingClientRect();
    if (bounds) onMove?.(index, (event.clientX-bounds.left)/bounds.width, (event.clientY-bounds.top)/bounds.height);
  }
  return <div className={styles.decorationBand} aria-label={onMove ? "จัดวางสติกเกอร์ · Arrange stickers" : undefined} aria-hidden={!onMove || undefined}>
    {items.map((item, index) => {
      const design = LETTER_STICKERS.find(sticker => sticker.id === item.sticker);
      if (!design) return null;
      const position = { left: item.x * 100 + "%", top: item.y * 100 + "%", "--sticker-size": item.size * PAPER_LAYOUT.stickerScale + "px",
        transform: "translate(-50%, -50%) rotate(" + item.rotation + "deg)" } as React.CSSProperties;
      const artwork = <Image unoptimized src={stickerArtwork(design.id)} width={item.size} height={item.size} draggable={false} alt="" />;
      return onMove ? <button key={index} type="button" className={styles.dragSticker} style={position}
        aria-label={design.label + " " + (index + 1)} aria-pressed={selected === index}
        onPointerDown={event => { onSelect?.(index); event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerMove={event => move(event,index)} onClick={() => onSelect?.(index)}>{artwork}</button>
        : <span key={index} className={styles.placedSticker} style={position}>{artwork}</span>;
    })}
  </div>;
}

export function LetterDecorations({ value, onChange }: {
  value: LetterCustomization;
  onChange: (next: LetterCustomization) => void;
}) {
  const [selected, setSelected] = useState(0);
  const items = value.decorations;
  const index = Math.min(selected, items.length - 1);
  const current = items[index];
  const selectClass = "min-h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--night)] px-2";
  const set = <K extends keyof LetterCustomization>(key: K, next: LetterCustomization[K]) =>
    onChange(readLetterCustomization({ ...value, [key]: next }) ?? value);
  const update = (i: number, patch: Partial<LetterDecoration>) =>
    set("decorations", items.map((item, order) => order === i ? { ...item, ...patch } : item));
  return <fieldset className="space-y-3 border-t border-[var(--border)] pt-3">
    <legend className="px-1 text-sm font-bold text-[var(--action)]">รายละเอียดจดหมาย · Letter details</legend>
    <div className="grid grid-cols-2 gap-2 text-xs">
      <label>แบบอักษร · Font<select className={selectClass} value={value.font} onChange={e => set("font",e.target.value as LetterCustomization["font"])}>{Object.entries(LETTER_FONTS).map(([id,font]) => <option key={id} value={id}>{font.label}</option>)}</select></label>
      <label>สีหมึก · Ink<select className={selectClass} value={value.ink} onChange={e => set("ink",e.target.value as LetterCustomization["ink"])}>{Object.entries(LETTER_INKS).map(([id,ink]) => <option key={id} value={id}>{ink.label}</option>)}</select></label>
      <label>ตราครั่ง · Wax seal<select className={selectClass} value={value.seal} onChange={e => set("seal",e.target.value as LetterCustomization["seal"])}>{Object.entries(SEAL_NAMES).map(([id,label]) => <option key={id} value={id}>{LETTER_SEALS[id as keyof typeof LETTER_SEALS]} {label}</option>)}</select></label>
      <label>สีครั่ง · Seal color<select className={selectClass} value={value.sealColor} onChange={e => set("sealColor",e.target.value as LetterCustomization["sealColor"])}>{Object.entries(SEAL_COLOR_NAMES).map(([id,label]) => <option key={id} value={id}>{label}</option>)}</select></label>
    </div>
    <div role="group" aria-label="แสตมป์ · Stamp" className="text-xs">
      <span className="font-semibold">แสตมป์ · Stamp</span>
      <div className={styles.artPicker}>
        {Object.entries(STAMP_NAMES).map(([id, label]) => {
          const stamp = id as LetterCustomization["stamp"];
          return <button key={id} type="button" className={styles.artOption} aria-label={label} title={label}
            aria-pressed={value.stamp === stamp} onClick={() => set("stamp", stamp)}>
            {stamp === "none" ? <span>{label}</span> : <Image unoptimized src={stampArtwork(LETTER_STAMPS[stamp])} width={36} height={44} alt="" />}
          </button>;
        })}
      </div>
    </div>
    <details className="rounded-lg border border-[var(--border)] px-3 text-xs">
      <summary className="cursor-pointer py-3 font-semibold">เพิ่มสติกเกอร์ · Add sticker ({items.length}/{MAX_DECORATIONS})</summary>
      <div className={styles.artPicker + " pb-3"}>
        {LETTER_STICKERS.map(item => <button key={item.id} type="button" className={styles.artOption}
          aria-label={item.label} title={item.label} disabled={items.length >= MAX_DECORATIONS}
          onClick={() => {
            setSelected(items.length);
            set("decorations", [...items, { sticker: item.id, x: .18 + (items.length % 6) * .12,
              y: items.length < 6 ? .32 : .68, size: 22, rotation: 0 }]);
          }}>
          <Image unoptimized src={stickerArtwork(item.id)} width={36} height={36} draggable={false} alt="" />
        </button>)}
      </div>
    </details>
    <DecorationBand items={items} selected={index} onSelect={setSelected} onMove={(i,x,y) => update(i,{ x,y })} />
    {current && <div className="grid grid-cols-2 gap-2 text-xs">
      <label className="col-span-2">สติกเกอร์ที่เลือก · Selected sticker<select className={selectClass} value={index} onChange={e => setSelected(Number(e.target.value))}>{items.map((item,i)=><option key={i} value={i}>{i+1}. {LETTER_STICKERS.find(d=>d.id===item.sticker)?.label}</option>)}</select></label>
      {([["x","แนวนอน · Horizontal",.12,.88,.01],["y","แนวตั้ง · Vertical",.25,.75,.01],["size","ขนาด · Size",16,32,1],["rotation","หมุน · Rotation",-180,180,1]] as const)
        .map(([field,label,min,max,step]) => <label key={field}>{label}<input className="block min-h-11 w-full" type="range" min={min} max={max} step={step} value={current[field]} onChange={e=>update(index,{[field]:Number(e.target.value)})}/></label>)}
      <button className="festival-button festival-button-secondary col-span-2 min-h-11" type="button" onClick={() => set("decorations",items.filter((_,i)=>i!==index))}>เอาสติกเกอร์ออก · Remove sticker</button>
    </div>}
  </fieldset>;
}
