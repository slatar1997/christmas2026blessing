export interface PublicWish {
  id: string;
  location_id: string;
  anchor_index: number;
  ornament_type: string;
  sender_name: string | null;
  message: string;
  created_at: string;
}

export type OwnedWish = PublicWish & { status: "published" | "hidden" };

export function wishSceneHref(wish: Pick<PublicWish, "location_id" | "id">) {
  return "/scene/" + encodeURIComponent(wish.location_id) + "?wish=" + encodeURIComponent(wish.id);
}

export interface TreeGrowth {
  capacity: number;
  maxCapacity: number;
  nextThreshold: number | null;
  remainingWishes: number;
  additionalAnchors: number;
  progress: number;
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
  5: { level: 5, title: "ใกล้เปล่งประกายเต็มที่", description: "คำอวยพรอีกขั้นจะปลุกแสงและดาวยอดต้นไม้" },
  6: { level: 6, title: "เปล่งประกายเต็มที่", description: "แสงไฟและดาวยอดต้นไม้เปล่งประกายพร้อมกัน" },
};

export interface TreeSnapshot {
  configured: boolean;
  wishes: PublicWish[];
  growth: TreeGrowth | null;
  branchCounts?: Record<number, number>;
}

export interface CountdownTreeSnapshot {
  ornaments: { anchor: number; type: string }[];
  level: TreeGrowth["level"];
  expiresAt: number;
}

export interface WishesPage {
  configured: boolean;
  wishes: PublicWish[];
  nextCursor: string | null;
}
