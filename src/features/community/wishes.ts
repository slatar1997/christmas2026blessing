export const WISH_ORNAMENT_TYPES = ["cranberry", "starlight", "evergreen", "bell"] as const;

export interface PublicWish {
  id: string;
  location_id: string;
  anchor_index: number;
  ornament_type: string;
  sender_name: string | null;
  message: string;
  created_at: string;
}

export interface TreeGrowth {
  capacity: number;
  occupiedAnchors: number;
  totalHangs: number;
  level: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface TreeGrowthStage {
  level: TreeGrowth["level"];
  title: string;
  description: string;
}

export const TREE_GROWTH_STAGES: Record<TreeGrowth["level"], TreeGrowthStage> = {
  1: { level: 1, title: "รอคำอวยพรแรก", description: "ต้นไม้พร้อมรับของประดับชิ้นแรกจากชุมชน" },
  2: { level: 2, title: "เริ่มผลิแสงอุ่น", description: "ไฟประดับอ่อน ๆ เริ่มส่องสว่างตามกิ่งไม้" },
  3: { level: 3, title: "แสงไฟเริ่มพร่างพราย", description: "ของประดับและแสงสีทองค่อย ๆ เติมเต็มต้นไม้" },
  4: { level: 4, title: "อบอุ่นทั่วทั้งต้น", description: "แสงไฟและประกายเทศกาลสว่างไสวทั่วทรงพุ่ม" },
  5: { level: 5, title: "ใกล้เปล่งประกายเต็มที่", description: "อีกเพียงไม่กี่กิ่ง ต้นไม้จะสว่างครบ 100%" },
  6: { level: 6, title: "เปล่งประกายสมบูรณ์ 100%", description: "ต้นไม้ชุมชนครบทุกกิ่งพร้อมดาวและประกายพิเศษ" },
};

export interface TreeSnapshot {
  configured: boolean;
  wishes: PublicWish[];
  growth: TreeGrowth | null;
}

export interface WishesPage {
  configured: boolean;
  wishes: PublicWish[];
  nextCursor: string | null;
}

export function getTreeGrowth(capacity: number, occupiedAnchors: number, totalHangs: number): TreeGrowth {
  const safeCapacity = Math.max(0, capacity);
  const safeOccupied = Math.max(0, Math.min(occupiedAnchors, safeCapacity));
  const scaledOccupancy = safeOccupied * 4;
  let level: TreeGrowth["level"] = 1;
  if (safeOccupied >= safeCapacity && safeCapacity > 0) level = 6;
  else if (scaledOccupancy > safeCapacity * 3) level = 5;
  else if (scaledOccupancy > safeCapacity * 2) level = 4;
  else if (scaledOccupancy > safeCapacity) level = 3;
  else if (safeOccupied > 0) level = 2;
  return { capacity: safeCapacity, occupiedAnchors: safeOccupied, totalHangs: Math.max(0, totalHangs), level };
}
