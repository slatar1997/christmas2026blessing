
import Image from "next/image";
import { getOrnamentVariant, ORNAMENT_SPRITE } from "./ornaments";

export function OrnamentArt({ value, className = "" }: { value: string; className?: string }) {
  const item = getOrnamentVariant(value);
  if (!item) return null;
  if ("sprite" in item.artwork) {
    return <span aria-hidden="true" className={"block size-full " + className} style={{
      backgroundImage: `url(${ORNAMENT_SPRITE})`, backgroundSize: "200% 200%", backgroundPosition: item.artwork.sprite,
    }} />;
  }
  return <Image src={item.artwork.path} alt="" width={256} height={256} unoptimized draggable={false}
    className={"block size-full object-contain " + className} />;
}

