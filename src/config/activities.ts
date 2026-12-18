export const FESTIVAL_EXPERIENCE = [
  { href: "/scene/bangkok", title: "ชมต้นคริสต์มาส", section: "scene" },
  { href: "/locations", title: "สำรวจสถานที่", section: "locations" },
  { href: "/activities", title: "เวิร์กช็อป", section: "workshops" },
] as const;

export const ACTIVITIES = [
  {
    id: "tree",
    href: "/scene/bangkok?mode=decorate",
    title: "ประดับต้นคริสต์มาส",
    description: "เลือกกิ่ง ประดับต้นไม้ และฝากคำอวยพร",
    image: "/assets/scenes/bangkok-preview.webp",
  },
  {
    id: "letter",
    href: "/letters/new",
    title: "เขียนจดหมายถึงซานต้า",
    description: "เขียนจดหมายและตกแต่งกระดาษในแบบของคุณ",
    image: "/assets/ui/activity-letter.webp",
  },
  {
    id: "locations",
    href: "/locations",
    title: "สำรวจสถานที่",
    description: "เลือกฉากคริสต์มาสในไทยและทั่วโลก",
    image: "/assets/ui/christmas-village.webp",
  },
  {
    id: "globe",
    href: "/globes/new",
    title: "สร้างลูกแก้วหิมะ",
    description: "จัดฉากฤดูหนาวในลูกแก้วสามมิติ",
    image: "/assets/ui/activity-globe.webp",
  },
  {
    id: "gift",
    href: "/gifts/new",
    title: "ส่งกล่องของขวัญ",
    description: "รวมคำอวยพรและของที่ระลึกไว้ในกล่องเดียว",
    image: "/assets/ui/activity-gift.webp",
  },
  {
    id: "countdown",
    href: "/countdown/bangkok",
    title: "นับถอยหลังสู่ปีใหม่",
    description: "ชวนเพื่อนชมพลุและนับถอยหลังตามเวลาไทย",
    image: "/assets/ui/activity-countdown.webp",
  },
] as const;
