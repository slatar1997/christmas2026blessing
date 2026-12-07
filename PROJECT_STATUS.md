# PROJECT STATUS — Christmas & Happy New Year 2027

## รุ่นปัจจุบัน — TASK 06

**COMPLETED · 7 ธ.ค. 2026 (เวลาไทย)** เปิดใช้งานบน [Vercel Production](https://christmas2026blessing.vercel.app/) · [ซอร์ส `1bb2faf` บน GitHub](https://github.com/slatar1997/christmas2026blessing/commit/1bb2fafb861c5d5340ba07110d6702edf1730b7d) · [Vercel deployment `dpl_Ckidp3hewjQw1eM9zujrPZzT9idB`](https://vercel.com/sorrowcat/christmas2026blessing/Ckidp3hewjQw1eM9zujrPZzT9idB) · Supabase `christmasblessing` โปรเจกต์เดิม

| งาน | ขอบเขตที่ปล่อย | สถานะ |
| --- | --- | --- |
| TASK 01–03.3 | 96 ฉาก แผนที่และ Smart Cover ต้นไม้ 6 ระดับ สูงสุด 32 ตำแหน่ง คำอวยพร พรีวิวตามกิ่ง ประกาย Photo Mode และ Realtime | COMPLETED |
| TASK 04 | จดหมายซานต้าแบบหลายหน้า กระดาษและซอง สติกเกอร์และแสตมป์ รูปแนบสองรูป เพลง การเปิดซอง ส่งออก PNG และจัดการจดหมายของฉัน | COMPLETED |
| TASK 05 | ลูกแก้ว 3D หมุน เงย–ก้มและซูมได้ หิมะฟุ้งเมื่อเขย่าหรือหมุน ตุ๊กตาคริสต์มาสชายและหญิง จัดวางวัตถุ บันทึก แชร์ และแนบในกล่อง | COMPLETED |
| TASK 06 | กล่อง 3D สองทรง กระดาษและริบบิ้นอย่างละเก้าสี รูปโพลารอยด์สองรูป จดหมาย ลูกแก้ว เพลง แบบร่าง และของขวัญของฉัน รองรับเปิดทันทีหรือนับถอยหลังถึงเที่ยงคืนเวลาไทยของวันที่เลือก | COMPLETED |

### ฐานข้อมูลและการเผยแพร่

สำรอง schema, ข้อมูล, database roles, Auth, ประวัติ migrations และข้อมูลกำกับ Storage ไว้ในเครื่องแบบเข้ารหัส พร้อมไฟล์ Storage 13 ไฟล์ ทดสอบกู้คืนฐานข้อมูลใน PostgreSQL แยกบนเครื่องและตรวจ SHA-256 ของทุกไฟล์ Storage ก่อนซ้อมและลง migrations ต่อไปนี้ตามลำดับ

1. [`20261207120000_letter_draft_protection.sql`](supabase/migrations/20261207120000_letter_draft_protection.sql)
2. [`20261207123000_letter_stationery.sql`](supabase/migrations/20261207123000_letter_stationery.sql)
3. [`20261207130000_letter_management.sql`](supabase/migrations/20261207130000_letter_management.sql)
4. [`20261207133000_snow_globe_ownership.sql`](supabase/migrations/20261207133000_snow_globe_ownership.sql)
5. [`20261207140000_gift_ownership_and_uploads.sql`](supabase/migrations/20261207140000_gift_ownership_and_uploads.sql)

ตรวจ dry run และประวัติหลังลงครบ 5 รายการ ยืนยัน RLS บนตารางที่ตรวจ 5 ตาราง RPC สำหรับเซิร์ฟเวอร์ 4 ฟังก์ชัน Storage แบบ private และ Realtime ของคำอวยพร ตั้ง `CRON_SECRET` ใน Vercel Production และตรวจว่า endpoint ล้างไฟล์ชั่วคราวปฏิเสธคำขอที่ไม่ยืนยันสิทธิ์

### ผลตรวจรับ

- **Production** เปิดหน้าแรก จดหมาย ลูกแก้ว และกล่องของขวัญได้ ทดสอบลิงก์จากเซสชันมือถือจำลอง Pixel 5 โดยไม่ล็อกอิน เปิดกล่อง อ่านจดหมาย และดูโมเดลลูกแก้ว 3D ได้ ยืนยันว่า YouTube เดินเวลาและถอดรหัสเสียงทั้งในจดหมายและบนหน้ากล่อง
- **ข้อมูลทดสอบ** ลบจดหมาย ลูกแก้ว และของขวัญที่สร้างเพื่อทดสอบผ่านระบบ ตรวจว่าลิงก์กล่องทดสอบเปิดไม่ได้หลังลบ
- **ในเครื่อง** ผ่าน lint, TypeScript และ production build รวมถึงทดสอบปลดล็อกข้ามเที่ยงคืนเวลาไทย การกู้คืนแบบร่าง คำขอซ้ำ สิทธิ์รูปแนบ และการลองโหลดรูปใหม่ ตรวจ Smart Cover ครบ 96 ฉาก × 13 ขนาดจอและ 39,936 การตรวจจุดกด
- **PENDING** การฟังผ่านลำโพงมือถือจริงและการตรวจข้ามเบราว์เซอร์บนอุปกรณ์จริง

### หลักฐานก่อนหน้า — TASK 03.3

- **ฉากและต้นไม้** · มี 96 ฉาก ผลตรวจ Smart Cover ครอบคลุม 13 ขนาดจอต่อฉากและ 39,936 การตรวจจุดกด คงระดับต้นไม้ 6 ระดับและสูงสุด 32 กิ่ง
- **TASK 03.3** · เพิ่มประกายตามกิ่งที่มีคำอวยพรสาธารณะ พรีวิวด้วยเมาส์หรือคีย์บอร์ดบนคอม และแตะเพื่ออ่านบนมือถือ ตัวแทนของประดับบนกิ่งเปลี่ยนเฉพาะผู้ชมคนนั้น มีแจ้งเตือนและประกายชั่วคราวเมื่อมีคำอวยพรใหม่
- **Photo Mode** · เก็บของประดับสาธารณะและประกายที่เปิดไว้ใน PNG และซ่อนส่วนติดต่อของผู้ชม เช่น พรีวิวและแจ้งเตือน
- **ตรวจ Production** · ทดสอบสุราษฎร์ธานีบนเดสก์ท็อปและมือถือจำลอง สองเซสชันได้รับ Realtime จริงและเห็นยอดเพิ่มโดยไม่รีเฟรช ลบคำอวยพร QA ออกจากฐานข้อมูลแล้ว และตรวจยืนยันว่า ID คำอวยพรเดิมกับตำแหน่งกิ่งตรงกับก่อนทดสอบ
- **ตรวจในเครื่อง** · TASK 03.3 ผ่าน 64 รายการ รวม lint, TypeScript และ production build การวัดซ้ำบนเดสก์ท็อปที่ 32 ของประดับได้ frame-time p95 8.4–8.5 ms เทียบกับ 8.4 ms ใน TASK 03.2.6
- **ฐานข้อมูล** · ลง Wish Management, Ornament Catalog และ Tree Progression ก่อนปล่อย TASK 03 แล้ว TASK 03.3 ใช้ schema เดิม ทดสอบกู้คืนสำเนาฐานข้อมูลและ Storage ที่สำรองไว้ก่อนลง migration แล้ว

หัวข้อประวัติด้านล่างใช้สถานะและตัวเลขตามเวลาที่บันทึก สถานะปัจจุบันอ้างอิงตาราง TASK 01–06 ด้านบน

## ต่อขอบภาพฉากเพื่อรองรับหลายสัดส่วน

- **COMPLETED** · ตรวจสัดส่วนภาพต้นฉบับ 96 ฉากทั้งเดสก์ท็อปและมือถือ
- **BLOCKED** · ทดลอง ImageGen ต่อขอบสุราษฎร์ธานีทั้งสองแนว การประกอบเก็บพิกเซลภาพเดิมได้ครบ แต่รอยต่อทางเดิน ราว และท้องฟ้ายังมองเห็น ต้องทดสอบวิธีแก้ไขแบบใช้หน้ากากและตรวจรอยต่อก่อนขยายงาน
- **PENDING** · ต่อขอบครบทุกฉากและตรวจหมุด 12 จุดต่อฉากบนเดสก์ท็อปและมือถือ

## เพิ่มฉากต่างประเทศ

- **COMPLETED** · เพิ่ม 11 ฉาก รวม 96 ฉากในสำเนาพรีวิว ใช้ ImageGen สร้างภาพถ่ายจำลองช่วงพลบค่ำของแลนด์มาร์กจริง จัดต้นคริสต์มาสให้เห็นทั้งต้น เว้นท้องฟ้า และใช้แลนด์มาร์กฆราวาสหรือธรรมชาติ
- **COMPLETED** · เพิ่มภาพแนวนอน แนวตั้ง และภาพตัวอย่าง WebP รวม 33 ไฟล์ใน `public/assets/scenes` พร้อมพิกัดและคำค้นแยกสำหรับแต่ละฉาก
- **COMPLETED** · ตรวจเบราว์เซอร์เดสก์ท็อปและมือถือจำลองครบ 11 ฉาก ค้นหา เปิดภาพตัวอย่าง เข้าฉาก ตรวจตำแหน่งและเป้าสัมผัส 12 จุด และเลือกกิ่งทดสอบโดยไม่ส่งคำอวยพร ตรวจคลิกหมุด Tower Bridge และ London Eye บน MapLibre แยกกัน
- **COMPLETED** · ผ่าน ESLint ของไฟล์ที่แก้และ production build เผยแพร่ 96 ฉากบน Vercel Production แล้ว ตรวจครบ 11 ฉากใหม่บนโดเมนหลักด้วยเดสก์ท็อป 1280 px และมือถือจำลอง 390 px ผ่านการค้นหา กดหมุด เปิดตัวอย่าง และเข้าฉากพร้อมโหลดภาพตรงตามอุปกรณ์ทั้ง 22 ครั้ง

- **COMPLETED** · ตรวจหน้าแต่งต้นไม้บน Production ทั้ง 11 ฉากบนเดสก์ท็อป 1440×900 และมือถือจำลอง 390×844 เลือกหมุดครบ 264 ครั้ง ตรวจตำแหน่งบนกิ่ง ภาพเต็มตามสัดส่วนต้นฉบับและไม่มีฟิลเตอร์เบลอ การทดสอบหยุดที่เลือกกิ่งโดยปิดกั้นคำขอเขียนข้อมูล

## กล่องของขวัญ 3D ในสำเนาเครื่อง · Workflow 11

- **อ้างอิง `threejs-aaa-graphics-builder` และ 3D-Experiences** ทำกล่องกลวง ฝาขยับแยก และโบจากผิวริบบิ้นด้วย Three.js/R3F ใช้แสง เงาสัมผัส และวัสดุแยกกระดาษจากผ้าซาติน ถอดภาพฉากหลังจากหน้าสร้างและใช้ Canvas โปร่งใส
- **อ้างอิง Impeccable และ UI UX Pro Max** ให้ตัวอย่างกล่องนำสายตา จัดแผงแต่งกล่องคู่กับพรีวิวบนคอม วางพรีวิวก่อนฟอร์มบนมือถือ คงเป้าสัมผัสและการหมุนด้วยลูกศร
- **อ้างอิง Jakub Krehel Skills และ `improve-animations`** ใช้สถานะล็อก → เปิดได้ → กำลังเปิด → เปิดแล้ว คลายริบบิ้นก่อนยกฝา จากนั้นเล่นพลุเดิมตามคิวหากมีข้อความ ป้องกันการกดซ้ำระหว่างเปิดและให้โหมดลดการเคลื่อนไหวเปิดได้ทันที รุ่นนี้แยกโหลด Canvas ตามหน้าของขวัญและใช้ภาพสัญลักษณ์ชั่วคราวเมื่อ WebGL ไม่พร้อม
- ใช้กล่องเดียวกันในตัวแก้ไข ตัวอย่างผู้รับ และลิงก์ผู้รับ คงการตรวจวันเปิดฝั่งเซิร์ฟเวอร์ การทดสอบลิงก์ผู้รับในเครื่องใช้ข้อมูลจำลองแทนการเขียนลง Supabase จริง

## ปรับหน้าลูกแก้วในสำเนาเครื่อง · Workflow 9

- เพิ่มโมเดลหัวใจ ตุ๊กตาผู้ชาย ตุ๊กตาผู้หญิง โนม ซานต้า และจินเจอร์เบรดให้เลือก ลากย้าย หรือสุ่มเพิ่มได้ พร้อมตัวเลือกสีเกล็ดที่แสดงทันที เก็บสีและพิกัดร่วมใน JSON เดิมสำหรับหน้าผู้รับและของขวัญ ลิงก์ที่บันทึกเป็นรายการเดิมยังอ่านได้และใช้หิมะสีขาวจริงตามค่าเริ่มต้น

- ปรับเพิ่มหลังทดลองหน้าจริงในเครื่อง ใช้แนว `threejs-gameplay-systems` ให้ลากหมุนรอบและเงย–ก้ม ซูมด้วยล้อเมาส์หรือสองนิ้วและมีปุ่มซูมกับคืนมุมมอง ใช้แนว VFX เดิมเพิ่มความหนาแน่นและขนาดเกล็ด โดยจำกัดจำนวนที่วาดบนจอเล็ก ใช้แนว `threejs-aaa-graphics-builder` ทำกวางและสโนว์แมนแบบ 3D รุ่นใหม่แทนตัวเลือกพระปรางค์ ข้อมูลพระปรางค์ในลิงก์เดิมจะแสดงสโนว์แมนที่พิกัดเดิม

- ใช้ซอร์ส `5d97089` เป็นภาพก่อนแก้ อัปเดตฉาก React Three Fiber ที่ใช้ร่วมกันระหว่างหน้าสร้างกับหน้าผู้รับในสำเนาเครื่อง เว็บไซต์ที่เผยแพร่ยังใช้รุ่นเดิม
- **อ้างอิง `threejs-gameplay-systems`** ใช้ระยะลากตามความกว้างฉากเพื่อหมุนต่อเนื่องรอบแกน Y ด้วยเมาส์หรือนิ้ว รองรับลูกศรบนแป้นพิมพ์ และเก็บมุมเมื่อกดเขย่า
- **อ้างอิง `threejs-aaa-graphics-builder`** ใช้ไฟหลักโทนอุ่น แสงขอบโทนเย็น กระจก Fresnel ฐานลายไม้ บ้านที่เห็นรายละเอียดรอบด้าน และต้นสนที่วางต่างระยะ แล้วดูผลจากซีนจริงหลายมุม
- **อ้างอิง `threejs-aaa-vfx-builder` และ `threejs-procedural-vfx`** แบ่งจังหวะพัก → ยกเกล็ดทั่วทรงกลม → วน → ตก ใช้ตำแหน่งขณะกดซ้ำเป็นจุดเริ่ม เก็บจุดในบัฟเฟอร์ที่ใช้ซ้ำและจำกัดขอบทรงกลม การจำลองมี 540 เกล็ดและจำกัดช่วงวาดบนจอเล็ก ตรวจให้เห็นรูปเกล็ดโดยไม่ต้องใช้ full-screen bloom
- **อ้างอิง Impeccable และ UI UX Pro Max** เพิ่มสัดส่วนพื้นที่พรีวิว ให้ฉากอยู่ก่อนตัวเลือกบนมือถือ วางปุ่มเขย่าติดพรีวิว คงปุ่มช่วยย้ายวัตถุ โฟกัสที่มองเห็นได้ และเป้าสัมผัสหลัก 44 px
- ตรวจ lint, TypeScript, production build และบันทึกวิดีโอหน้าสร้างก่อน–หลังจาก Chromium ที่ 1280 และ 390 พิกเซล ตรวจคณิตศาสตร์ของการฟุ้งถึงยอดและการเขย่าซ้ำแยกจากคลิป การเปิดลิงก์ผู้รับผ่าน Supabase จริงยังไม่ได้ทดสอบในสำเนาเครื่องนี้

Status values are **PENDING**, **IN PROGRESS**, **COMPLETED**, and **BLOCKED**. [workflow.md](workflow.md) defines acceptance criteria. ช่วงเผยแพร่รุ่นแรก แอปมีภาพฉากและตัวอย่างครบ **85/85** สถานที่ ทำงานทั้งในเครื่องและ Production (`public/assets/scenes/*.webp`) and connect to the live Christmas Supabase project. **Workflows 15, 16, and 17** are **COMPLETED** — live on Vercel at `https://christmas2026blessing.vercel.app/`.

## รวมงานเข้าสาขา main · 4 ธ.ค. 2026 (เวลาไทย)

- รวมการเปลี่ยนแปลงทั้งหมดจาก `reconcile-location-scenes` ที่ `bb4a9f8` เข้ากับ `main` ที่ `b4216b8` โดยเก็บการตั้งค่า Vercel และหลักฐานตรวจรับเดิม การเปลี่ยนแปลงรวมลูกแก้วหิมะ Three.js ที่แตะหรือคลิกเพื่อหมุน ของขวัญ การแชร์ จดหมายบนมือถือ เสียง เคาท์ดาวน์ พลุ และภาพเชียงราย
- หลังรวม `git diff --check`, `npm run check` และ `npm run build` ผ่าน Build สร้างหน้าคงที่ 11/11 หน้า
- หลักฐาน Production ของรุ่นก่อนหน้าบันทึกไว้ด้านล่าง สถานะตรวจรับการเปลี่ยนแปลงรอบนี้ยังอ้างอิง [FIX_CHECKLIST.md](FIX_CHECKLIST.md) และยังรอตรวจรุ่นใหม่บน Vercel กับ Supabase จริง

## Checkpoint แก้ไขจาก GitHub

- ฐานอ้างอิง `origin/main` ที่ `99a3211` รายละเอียดรายระบบอยู่ใน [FIX_CHECKLIST.md](FIX_CHECKLIST.md)
- ทดสอบ production runtime ด้วย PostgREST และ API จำลอง ครบสามรูปแบบสิ่งแนบ หน้าและ API ก่อนวันเปิด และการลองใหม่หลัง 400/429/500/503 โดยลิงก์ที่กรอกยังอยู่ Chromium 390 px แบบ emulation ผ่านการสลับแท็บจดหมาย เปิดหน้าผู้รับ และทางออกเมื่อ Clipboard ถูกปฏิเสธ
- ผ่าน `npm run check` และ `npm run build` รอบนี้ไม่มี Supabase credentials ใน runtime จึงรอตรวจบันทึกและสิทธิ์กับบริการจริง รวมถึงเสียง พลุตามเวลาจริง ประสิทธิภาพ GPU และการตรวจฉากด้วยสายตา
- Checklist รวม 13 กลุ่ม แบ่งเป็น NEEDS VERIFICATION 11 และ BLOCKED 2 ยังไม่มีรายการที่ยกระดับเป็น PASS

## Latest verified local state · 4 Dec 2026 (Asia/Bangkok)

- **Workflow 17 · Live Vercel Production Verification (`https://christmas2026blessing.vercel.app/`)**:
  - Verified HTTP `200` across all core routes (`/`, `/activities`, `/locations`, `/scene/bangkok`, `/scene/chiang-mai`, `/scene/japan`, `/gifts/new`, `/letters/new`, `/globes/new`, `/countdown/bangkok`, `/community/bangkok`).
  - Verified `/api/time` (`200`, `nowMs` valid), `/api/wishes?locationId=bangkok` (`200`, `configured: true`, live Supabase wishes), and `/assets/scenes/bangkok.webp` (`200`, `Cache-Control: public, max-age=31536000, immutable`).
- **Workflow 17 · Vercel deployment preparation**:
  - Added `vercel.json` (`framework: "nextjs"`, `regions: ["sin1"]` Singapore for low latency in Thailand).
  - Updated `next.config.ts` with `Cache-Control: public, max-age=31536000, immutable` for `/assets/*` and `/fonts/*` (optimizing Vercel Hobby bandwidth) plus security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
  - Updated `src/app/layout.tsx` with `metadataBase` (auto-resolving `NEXT_PUBLIC_SITE_URL` / `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`), OpenGraph (`th_TH`), and Twitter large image card (`/assets/scenes/bangkok.webp`).
  - Verified zero hardcoded `localhost` URLs in `src/`, and re-ran `npm run check && npm run build` (0 ESLint errors/warnings, 0 TypeScript errors, 11/11 static pages + dynamic/API routes built cleanly).
- **Workflow 15 & 16 production verification (commit `99a3211`)**:
  - Verified all **85/85 locations** (77 Thai provinces + 8 countries) have matching `<id>.webp` and `<id>-preview.webp` in `public/assets/scenes/` (0 missing) with `hasScene: true` in `src/config/locations.ts`.
  - Clean `rm -rf .next && npm run check && npm run build` exited 0: ESLint 0 errors / 0 warnings, TypeScript `tsc --noEmit` 0 errors, Next.js 16.5.0 Turbopack production build compiled cleanly (11/11 static pages + all dynamic & API routes).
  - Playwright production smoke test against `next start` passed **24/24 checks** (12 routes: `/`, `/activities`, `/locations`, `/scene/bangkok`, `/scene/chiang-mai`, `/scene/songkhla`, `/scene/japan`, `/gifts/new`, `/letters/new`, `/globes/new`, `/countdown/bangkok`, `/community/bangkok` × Desktop `1366×840` & Mobile `390×844`) with HTTP 200, 0 console errors, 0 page errors, 0 broken images, and 0 horizontal overflow, plus `/api/time` HTTP 200.
- After the shared menu update, `npm run check` exited 0. ESLint reported 0 errors and 0 warnings, and TypeScript passed.
- After the shared menu update, `npm run build` exited 0 on Next.js 16.5.0 with Turbopack and `.env.local`. Compilation and TypeScript passed, and all 11 scheduled static pages generated.
- The activities page and header drawer share a catalog of six links. The header share button was removed. Chrome verified matching labels, order, and routes at 390 px and 1440 px.
- **Community Christmas Tree Growth (Systems 2 & 6)**:
  - Responsive scene checkpoint: the shared viewport uses tree-aware cover with a proportional fallback, a floating left activity panel or a compact bottom sheet, and the existing anchors and masks in one image frame. Browser checks covered Bangkok, Australia and Mae Hong Son on desktop (1905×955), mobile portrait (375×844), and mobile landscape (844×390). The shared frame and branch coordinates stay fixed when toggling the panel, and ornament masks align to the frame. Tight branch hit targets are split without changing the saved indices. After adjusting the compact sheet, all 12 anchor centers stayed reachable in the Mae Hong Son portrait regression and all three landscape cases. DESIGN and Workflow 5–6 record the layout and asset quality gates. Individual photo and landmark acceptance for all 85 locations remains separate.
  - Engineer 2 confirmed the shared frame and anchors on desktop and both mobile orientations, and reproduced a desktop panel overlapping the main scene title. After limiting the panel to the space available around the title, all three reference scenes had at least a 12 px gap on desktop (1425×900) and portrait (375×844). The image frame stayed fixed when toggling the panel and all 12 anchors and mask alignment passed the portrait retest.
  - Scene asset quality checkpoint: Graphic reviewed Bangkok (1 of 85) and found the installed assets and generated candidates below the measured resolution target. The draft desktop and portrait masters were 1586×992 and 1024×1536, compared with target image frames of about 2545×1593 and 1923×2886 physical pixels. The portrait candidate also contains baked-in ornaments and the ninth anchor misses the foliage. The candidates remain outside the active asset catalog. The other 84 locations await review after Bangkok passes.
  - Fixed four QA edge cases. The fallback looks up one ornament per available anchor across the full pool, and landscape scenes without a portrait asset fit inside the viewport to keep the tree and anchors visible. Offline sync retains confirmed wishes per anchor and handles non-JSON errors. The branch mask uses the displayed ornament width, and switching locations resets the visible tree state. Lint and type checking passed after these fixes. The fixer also tested a 5,000-wish simulated pool, multiple offline wishes in one visit, and the Australia and Bangkok portrait views.
  - Growth Levels 1–6 (`src/features/community/wishes.ts`, `TreeGrowthOverlay.tsx`) are computed from actual saved public wishes per `locationId` (L1: 0%, L2: >0–25%, L3: >25–50%, L4: >50–75%, L5: >75–<100%, L6: 100% with apex starlight halo & golden shimmer), rendered in pure React/CSS aligned to `treeBounds` without changing tree size, overlaying PNG trees, or loading Three.js (`canvas` count = 0).
  - Ornaments scale proportionally to `treeBounds`, hang from branch anchors with a photo-matched SVG `<clipPath>` Branch Occlusion Mask reusing the original scene image, and share the exact same coordinates and data between scene mode and decorate mode.
  - Virtual Ornament Pool (`read_community_tree` / `hang_community_wish` migration in `supabase/migrations/20261203184826_community_tree_growth.sql` plus PostgREST fallback in `src/app/api/wishes/route.ts` when the RPC is not yet pushed to Supabase) supports unlimited hangs after capacity is full, preserves the sender's ornament immediately via `keep`/`sessionStorage`, rotates across visits via per-visit UUID `seed`, and exposes all historical wishes in paginated Community Wishes (`/community/[locationId]` and scene drawer).
  - Verified live against Christmas Supabase (`http://127.0.0.1:3197`): Bangkok `view=tree` (3/12 -> Level 2), idempotent POST + 409 conflict, Virtual Ornament Pool `keep` & `seed` rotation, `view=history`, full-capacity L6 (12/12 occupied, 13 total hangs, cleaned up 13 test rows), plus Desktop (1905×955) and Mobile (375×844 portrait) browser checks with wish modal `Escape` dismissal and 0 horizontal overflow. Note: migration `20261203184826_community_tree_growth.sql` is not yet pushed to Supabase (`PGRST202`), so `/api/wishes` currently runs through the verified PostgREST fallback until the SQL migration is applied.
- The 74 province scene-and-preview pairs from `map-location-scenes` were imported in GitHub commit `c812511`, bringing the catalog to 85.
- The location picker shows Thai provinces and international locations together. Pine markers and clusters have no numbers. Category toggles, the ready-only filter, and the map legend were removed. The homepage retains the festival entry button. The activities menu has six entries, and all six link targets returned HTTP 200 in local browser tests.
- The scene image and ornament overlays now share the same image coordinates. Bangkok uses separate portrait bounds. Reviewed the 74 square province images with anchor overlays and checked representative scenes on desktop, portrait mobile and landscape mobile. The hydration fix passed Chrome and Edge checks with saved local wishes in simulated online and offline states.
- The local Supabase configuration was verified for server reads of wishes, letters, globes, gifts and the attachments bucket. The [Realtime permissions migration](supabase/migrations/20261203172249_allow_anon_to_read_public_wishes_for_realtime.sql) was applied to the Christmas project. Anonymous access is read-only for the relevant columns, and RLS limits it to public wishes. In one direct Chrome–Edge WebSocket test, a public wish rendered on both pages after about 1.15 seconds without refresh, and a private test wish stayed hidden. Both test records were removed.

## Checklist หลังตรวจ GitHub · 4 ธ.ค. 2026 (เวลาไทย)

- [x] ตรวจ GitHub และใช้ `origin/main` ที่ `99a3211` เป็นฐานในสาขา `reconcile-location-scenes` รวมการเปลี่ยนแปลงเมนู 6 กิจกรรม แผนที่รวม และระบบชุมชนจากคอมมิตใหม่
- [x] คืนฉากเชียงรายเป็นไร่ชาฉุยฟงจาก `aadcc5f` พร้อมภาพตัวอย่างและกรอบต้นไม้สำหรับจัดตำแหน่งของประดับ
- [x] ตรวจจากไฟล์กำหนดค่าและไฟล์ภาพว่ามีฉากและภาพตัวอย่างครบ 77 จังหวัดไทยและ 8 ประเทศ
- [ ] ตรวจรับฉากต้นแบบกรุงเทพฯ และความถูกต้องของแลนด์มาร์ก พิกัด และตำแหน่งแขวนของประดับครบทุกแห่ง
- [ ] ยืนยันสถานะ migration ของ Community Tree Growth และตรวจเส้นทางแชร์ข้ามอุปกรณ์กับสิทธิ์ของไฟล์แนบ
- [ ] ตรวจ runtime และประสิทธิภาพก่อนเผยแพร่ รอบนี้ตรวจจากซอร์สและไฟล์ภาพ

## ตรวจการใช้แนวอ้างอิงในหน้าเว็บ · 4 ธ.ค. 2026 (เวลาไทย)

การตรวจรอบนี้เทียบพฤติกรรมในซอร์สกับเกณฑ์ใน `SKILLS.md` และ `DESIGN.md` ประวัติการเปิดสกิลของคอมมิตเก่าไม่มีหลักฐานให้ยืนยันจากไฟล์งาน

- [x] **เมนูเทศกาล กล่องอ่านคำอวยพร และหน้าพลุข้อความส่วนตัว** เดิมใช้ ARIA dialog โดยไม่มีการจัดการโฟกัสครบ แก้ด้วย native dialog ให้โฟกัสเข้าและกลับไปที่ปุ่มเดิม กด Escape เพื่อปิดได้ และเพิ่มพื้นที่กดของปุ่มปิดกับปุ่มเสียงเป็นอย่างน้อย 44 พิกเซล ตามเกณฑ์ Impeccable และเกณฑ์พื้นที่กดของโปรเจกต์
- [x] **พลุข้อความส่วนตัว** คิวที่ยังค้างเคยเปิดหน้าต่างกลับขึ้นหลังผู้ใช้กดข้าม ตอนปิดหรือข้ามจะยกเลิกตัวจับเวลา รวมถึงคืนทรัพยากรเมื่อออกจากหน้า ตามแนวจัดการอีเวนต์และทรัพยากรของ Vercel React Best Practices
- [x] **ลูกแก้วหิมะ** การลากแนวนอนบนจอสัมผัสใช้ `touch-action: pan-y` และล้างสถานะเมื่อตัวจับ pointer ถูกปล่อย โหมดลดการเคลื่อนไหวยังให้ฟีดแบ็กตอนเขย่า และหยุดอัปเดต Canvas ต่อเนื่องในโหมดนี้หรือเมื่อซ่อนแท็บ ตามเกณฑ์ Impeccable
- [x] **แผนที่** ตรวจในซอร์สว่ามี dynamic import สำหรับ MapLibre และเปิดรายการได้เมื่อแผนที่ใช้ไม่ได้ ตามเกณฑ์แยกโหลดของโปรเจกต์
- [x] **ตรวจงานที่แก้** lint, TypeScript และ production build ผ่าน Chromium ตรวจเมนู พลุส่วนตัว และลูกแก้วที่ 390 และ 1440 พิกเซล รวมการจำลองลากสัมผัสและยกเลิก gesture ตรวจกล่องอ่านคำอวยพรด้วยข้อมูลจำลองจาก API
- [x] **ลูกแก้วหิมะ พลุส่วนกลาง และพลุส่วนตัว** เปลี่ยนเป็น Three.js/R3F ในหน้าเว็บจริง ดูหลักฐานการตรวจด้านล่าง
- [ ] **ฉากทั้ง 85 แห่ง** ยังต้องตรวจคุณภาพภาพและจุดแขวนทีละแห่งหลายขนาดจอ ตามแนว Hallmark และเกณฑ์ตรวจรับใน Workflow 5–6 และ 15
- [ ] **ประสิทธิภาพ** ยังต้องเก็บหลักฐาน Network, Profiler, bundle และหน่วยความจำตาม improve-react, next-bundle-optimizer และ ai-dev-kit/perf-audit

คู่มือที่ใช้อ้างอิงรอบนี้คือ [Impeccable](https://github.com/pbakaus/impeccable/tree/33b3a17/.agents/skills/impeccable) (Audit และ Craft Floor) และ [Vercel React Best Practices](https://github.com/vercel-labs/agent-skills/tree/5a37a63/skills/react-best-practices) ฉบับเดียวกับที่ระบุใน `SKILLS.md`

## Checklist ลูกแก้วหิมะและพลุ 3D · 4 ธ.ค. 2026 (เวลาไทย)

- [x] **Workflow 9** หน้าสร้างและหน้ารับใช้โมเดล R3F ร่วมกัน หมุนเพิ่ม/ลบ/ย้ายได้ทั้งจากการลากและปุ่ม หิมะจำกัดในทรงแก้ว ขนาดเกล็ดต่างกัน และเริ่มเขย่าซ้ำจากตำแหน่งเดิม บันทึกตำแหน่งใน `objects_json` เดิม รายการเก่าที่ไม่มีตำแหน่งอ่านที่กึ่งกลางได้
- [x] **Workflow 11 และ 13** พลุ R3F ใช้คิวตำแหน่งแบบกำหนดซ้ำได้ ตัวจรวด จุดแตก แรงโน้มถ่วง และหางจาง ใช้บัฟเฟอร์อนุภาคซ้ำ หน้าเคาท์ดาวน์ซิงก์กับเวลาเซิร์ฟเวอร์และเล่นช่วง 120 วินาทีตามเวลาไทย ระบบของขวัญใช้เอฟเฟกต์เดียวกันควบคู่กับข้อความ HTML เสียงสังเคราะห์เล่นตรงคิวแตกเมื่อผู้ใช้เปิดเสียง
- [x] **Workflow 14** จำกัด DPR ที่ 1.5 และหยุดวาดขณะซ่อนแท็บ โหมดลดเอฟเฟกต์ช่วยคงตัวควบคุมและข้อความ เมื่อ WebGL ใช้ไม่ได้ ลูกแก้วแสดงภาพจำลองจากวัตถุที่เลือก และพลุคงข้อความ HTML
- [x] **ตรวจด้วย Chromium** เล่นพลุแบบพรีวิว จำลองเข้ากลางโชว์ ตรวจการจบที่ 120 วินาที และตรวจว่าคิวเสียงเล่นตามสถานะปุ่มเสียง เปิดฉาก 3D เพิ่ม/ย้าย/ลบวัตถุและตรวจ payload และเส้นทาง POST → เปิดลิงก์ผู้รับทั้งข้อมูลใหม่และข้อมูลเก่ากับ PostgREST จำลอง ตรวจหน้าจอ 320 พิกเซลแบบปิด WebGL และเปิดลดการเคลื่อนไหว Lint, TypeScript และ production build ผ่าน
- [x] **ตรวจไฟล์และกรอบฉาก** หน้าฉากทั้ง 85 แห่งตอบ HTTP 200 และอ้างภาพตรงกับข้อมูล ตรวจไฟล์ภาพ 171 ไฟล์ รวมภาพตัวอย่างและภาพแนวตั้งกรุงเทพฯ ตรวจว่าศูนย์กลางจุดแขวนอยู่ในจอ 510 กรณี (สามขนาดจอ สองโหมด) ผลนี้เป็นการตรวจเรขาคณิต
- [x] **ตรวจ Network และ Next.js Bundle Analyzer จาก production build** หน้าแรก 144.4 KiB JS, ฉากกรุงเทพฯ 229.1 KiB, หน้าเคาท์ดาวน์ 231.3 KiB โดยไม่พบ chunk ตัวเรนเดอร์ Three.js หน้าลูกแก้ว 394.1 KiB และหน้าเคาท์ดาวน์หลังเปิดพรีวิว 472.4 KiB โดยพบ chunk ตัวเรนเดอร์ ขนาดเป็น encoded response body ใน Chromium แบบแยก browser context ผล Analyzer อยู่ใน `.next/diagnostics/analyze`
- [ ] **ยังต้องตรวจรับภาพจริง** ว่าตรงแลนด์มาร์กและจุดแขวนอยู่บนกิ่งจริงทีละแห่ง 74 ภาพหลักมีด้านสั้นต่ำกว่า 900 พิกเซล การวัดบนอุปกรณ์จริงและการตรวจรับภาพกรุงเทพฯ ยังเปิดอยู่
- [ ] **ยังต้องตรวจเพิ่ม** การสร้าง/เปิดลิงก์ข้ามเครื่องกับ Supabase จริง, หน่วยความจำและ GPU บนมือถือจริง, และการอนุมัติก่อนเผยแพร่

ใช้คู่มือต้นทาง [3D-Experiences](https://github.com/HardikCoder45/3D-Experiences/tree/32b0362) สำหรับฉาก วัสดุและ fallback, [Threejs procedural VFX](https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills/tree/3bd9528/skills/threejs-procedural-vfx) สำหรับคิวอนุภาคและการใช้บัฟเฟอร์ซ้ำ และ [ai-dev-kit perf-audit](https://github.com/AftabIbrahimKazi/ai-dev-kit/blob/1c98e1b/skills/workflow/perf-audit.md) สำหรับการวัดโหลดจริง ลิงก์ฉบับที่ระบุของ `threejs-game-skills` ตอบ 404 จึงใช้เกณฑ์การหมุน/เขย่าใน Workflow 9 ประกอบ ผลตรวจใช้ Chromium กับข้อมูลจำลองสำหรับบริการแชร์

## ปรับภาพลูกแก้วหิมะ 3D · 4 ธ.ค. 2026 (เวลาไทย)

- [x] ปรับขอบสะท้อนตามมุมมองแบบ Fresnel จัดแสงหลักอุ่นกับแสงริมเย็น และเพิ่มเงาสัมผัสเบา ๆ
- [x] ทำฐานทรงกลึงพร้อมขอบโลหะหลายระดับ พุ่มสนเป็นเมชที่มีชั้นกิ่งและไฟ และบ้านไม้มีร่องไม้ ปล่องไฟ หลังคาหิมะ และหน้าต่างเรืองแสง
- [x] ตรวจภาพ Chromium ที่ 390 และ 1100 พิกเซล พร้อมทดสอบเพิ่มบ้าน หมุน เปลี่ยนฐาน และเขย่า รวมถึงตรวจข้อผิดพลาด WebGL ในเบราว์เซอร์ Lint, TypeScript และ production build ผ่าน

อ้างอิง [3D-Experiences](https://github.com/HardikCoder45/3D-Experiences/tree/32b0362) และคู่มือ [Procedural Materials](https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills/tree/3bd9528/skills/threejs-procedural-materials) กับ [Lighting and GI](https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills/tree/3bd9528/skills/threejs-lighting-and-gi) ตามขอบเขตใน `SKILLS.md` ใช้เมชและ shader ที่สร้างในโค้ด และยังจำกัด DPR ที่ 1.5

## เกล็ดหิมะในลูกแก้ว 3D · 4 ธ.ค. 2026 (เวลาไทย)

- [x] ใช้บัฟเฟอร์เดิมวาดเกล็ด 186 ชิ้นในหนึ่ง draw call เกล็ดมีขนาด สี แสง และความเร็วต่างกัน ขอบผลึกไล่ความโปร่งและขนาดเปลี่ยนตามระยะกล้อง
- [x] เขย่าเพิ่มแรงจากตำแหน่งปัจจุบัน ลดแรงหมุนตามเวลา และจำกัดเกล็ดในทรงแก้ว โหมดลดการเคลื่อนไหวแสดงเกล็ดนิ่ง
- [x] ใช้ [Procedural VFX](https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills/tree/3bd9528/skills/threejs-procedural-vfx) ตาม `SKILLS.md` ทดสอบใน Chromium ที่ 390 และ 1100 พิกเซล ตรวจภาพขณะเขย่า เขย่าซ้ำ การคงมุมหมุน โหมดลดการเคลื่อนไหว และข้อผิดพลาด WebGL ผ่าน lint, TypeScript และ production build

- [x] **การหมุนลูกแก้ว** แตะหรือคลิกที่ลูกแก้วเพื่อเริ่มและหยุดหมุน ใช้ Enter หรือ Space ได้ การลากหยุดการหมุนอัตโนมัติเพื่อให้จัดมุมเอง ทดสอบ Chromium ขนาด 390 และ 1100 พิกเซลแล้ว

## ตรวจความตรงกับสกิลหลังปรับลูกแก้ว · 4 ธ.ค. 2026 (เวลาไทย)

เกณฑ์มาจาก AGENTS.md, SKILLS.md, DESIGN.md และ Workflow ที่เกี่ยวข้อง การตรวจนี้เป็นหลักฐานจากซอร์สและจาก Chromium กับ API จำลอง

- [ ] **ของขวัญ · Workflow 11 (Impeccable, UI UX Pro Max)** ตัวเลือกจดหมายและลูกแก้วเป็นตัวอย่างในหน้าแต่งกล่อง คำขอสร้างลิงก์ไม่ส่งข้อมูลของสองรายการนี้ และเมื่อ API ตอบ 503 หน้าจอไม่แสดงข้อผิดพลาด ยืนยันสองอาการจากการจำลองใน Chromium
- [ ] **แชร์ลิงก์ · Workflow 7 (Impeccable, improve-ui)** ตรวจพบว่าคัดลอกลูกแก้วเมื่อ Clipboard ถูกปฏิเสธ ไม่มีผลตอบรับและไม่เลือกช่องลิงก์ให้คัดลอกเอง จดหมาย ของขวัญ และลิงก์ชวนเคาท์ดาวน์มีช่องว่างคล้ายกันจากการอ่านซอร์ส
- [ ] **จดหมายบนมือถือ · Workflow 8 (Impeccable, UI UX Pro Max)** ตรวจจอ 390 พิกเซลแล้วไม่พบแท็บเขียน/ดูตัวอย่างตามแบบ
- [ ] **เสียง · Workflow 10** มีปุ่มเปิดและปิดเสียง แต่ยังไม่มีตัวปรับระดับเสียงตาม DESIGN ส่วนแหล่งเพลงยังมีการตัดสินใจค้างตาม README
- [ ] **นับถอยหลัง · Workflow 12 (Vercel React Best Practices)** CountdownStrip ดึงเวลาแล้วตั้ง effect ใหม่เมื่อ offset เปลี่ยน ยังไม่ซิงก์เมื่อกลับเข้าแท็บหรือออนไลน์ใหม่ และยังไม่แสดงสถานะเมื่อการยืนยันเวลาล้มเหลว ตรวจจากซอร์ส
- [ ] **เอฟเฟกต์ · Workflows 13–14 (Threejs Procedural VFX, ai-dev-kit perf-audit)** พลุมีคิวและหางประกาย แต่ยังขาดชั้นควันด้านหลัง และยังใช้เพดาน DPR คงที่ร่วมกับโหมดลดเอฟเฟกต์ ยังขาดระดับกราฟิกที่ปรับอนุภาคและแสงตามความลื่นของเครื่อง
- [ ] **หลักฐานตรวจรับ · Workflows 5–6, 15–16 (Hallmark, improve-react, perf-audit)** มีหลักฐานเปิดหน้าฉากและตรวจกรอบจุดแขวนแล้ว ยังต้องเทียบกิ่งจริงและแลนด์มาร์กทีละแห่ง เก็บ Profiler/หน่วยความจำบนอุปกรณ์จริง และตรวจลิงก์ข้ามเครื่องกับ Supabase จริง

## Historical implementation checklist

| Workflow | Work and acceptance evidence | Status |
| --- | --- | --- |
| 0 | Review instructions and project documents. Inventory source, mockups and fireworks demo. Documentation now defines the Hybrid 2D/2.5D and 3D target. | COMPLETED |
| 1 | Verified the integrated mockup at mobile and desktop widths, including location selection, the Bangkok scene, previewing and opening a gift, share feedback, and the envelope storyboard. | COMPLETED |
| 2 | Create the Next.js 16.5.0 App Router, TypeScript, React 19 and Tailwind CSS v4 foundation (`package.json`, `src/app/`, `src/config/locations.ts`, `src/lib/server/`). Passed `npm run check` (ESLint + TypeScript), `npm run build` (Turbopack), and production HTTP 200/404 smoke tests on all routes. | COMPLETED |
| 3 · System 12 | Christmas Supabase connection verified with local configuration. RLS, attachment storage and public-wish Realtime access are in place. Full permissions, attachment and abuse-case QA remain. | IN PROGRESS |
| 4 | Shared `SiteHeader`, `CountdownStrip` synced to `/api/time`, unified DESIGN.md tokens, self-hosted Thai/English fonts, and responsive activity/scene shells implemented in Next.js. | IN PROGRESS |
| 4 · Solo city shell | Verify desktop right-edge toggle, mobile bottom sheet, fonts, accessible dialogs and focus return on the single-player city. | COMPLETED |
| 5 · System 1 | All 85 locations have scene and preview images. One lazy-loaded MapLibre map shows Thai and international locations together with unnumbered pine markers and a list fallback. Full asset and landmark acceptance remains. | IN PROGRESS |
| 6 · Systems 2 and 6 | Community Christmas Tree Growth (L1–L6 visuals, photo-matched branch occlusion mask, proportional ornaments, optimistic immediate hang, Virtual Ornament Pool rotation, idempotent API with PostgREST fallback, and paginated Community Wishes) implemented and verified via live API + Desktop/Mobile browser tests. Applying SQL migration `20261203184826_community_tree_growth.sql` to Supabase and auditing all 85-scene branch alignments remain open. | IN PROGRESS |
| 6 · Legacy solo decorating | Verified local-only decoration with the 3D tree and photo cutout views, including local read and remove. | COMPLETED |
| 7 · System 11 | Direct scene links, Web Share and clipboard copy are implemented. Recipient token routes exist for letters, globes and gifts. Cross-device recipient and private attachment checks remain. | IN PROGRESS |
| 8 · System 3 | Interactive Santa Letter workshop (`src/features/letters/LetterWorkshop.tsx`) with paper/envelope styles, validated photo attachment, live preview, animated envelope open/close, and visibility selector implemented and verified in Playwright. | IN PROGRESS |
| 9 · System 4 | Shared R3F globe in the workshop and token page. Supports rotation, shaking, and editable object positions. Browser interaction and share payload verified. Live recipient round-trip and physical-device review remain. | IN PROGRESS |
| 10 · System 10 | User-initiated festive chime `SoundToggle` (`src/components/ui/SoundToggle.tsx`) wired into shared `SiteHeader`. YouTube support awaits user decision. | IN PROGRESS |
| 11 · System 5 | Interactive 2.5D Gift Box workshop (`src/features/gifts/GiftWorkshop.tsx`) with shape/paper/ribbon customization, date lock through Jan 1, 2027 (`Asia/Bangkok`), and personalized fireworks replay implemented and verified in Playwright. | IN PROGRESS |
| 12 · System 7 | Server-clock `/api/time` synchronization for Dec 25, 2026 and Jan 1, 2027 in `Asia/Bangkok` (`src/components/ui/CountdownStrip.tsx`) implemented with nonnegative counters across all scenes. | COMPLETED |
| 13 · System 8 | Three.js 120-second server-synchronized cue sequence with launch, burst, trailing sparks, sound opt-in, reduced effects and HTML greeting fallback. Preview and simulated live finish verified in Chromium. Physical-device and launch-night acceptance remain. | IN PROGRESS |
| 14 · System 9 | CSS snow atmosphere toggle and `prefers-reduced-motion` support implemented across scenes and activities; mobile memory profiling pending Workflow 16. | IN PROGRESS |
| 15 | All **85/85 locations** (77 Thai provinces + 8 countries) have verified scene + preview WebP files in `public/assets/scenes/` (0 missing) and are enabled (`hasScene: true`) in `src/config/locations.ts`. High-res master upgrades for individual locations can be iterated post-release. | COMPLETED |
| 16 | Passed clean `npm run check` (0 ESLint errors/warnings, 0 TypeScript errors), `npm run build` (Next.js 16.5.0 Turbopack), and **24/24 Playwright production E2E checks** across Desktop (`1366×840`) and Mobile (`390×844`) with 0 console/page errors, 0 broken images, and 0 horizontal overflow. | COMPLETED |
| 17 | Deployed to Vercel Production (`https://christmas2026blessing.vercel.app/`, region `sin1`). Post-deploy checks passed HTTP `200` on all core pages, `/api/time`, `/api/wishes` (`configured: true`), and immutable asset caching. | COMPLETED |

## Historical Workflow 1 design review

This checkpoint records the mockups that extended base commit `1ebc7e1`. See the latest verified local state above for the current Next.js app.

| Workflow 1 deliverable | Evidence or remaining work |
| --- | --- |
| Site navigation shell | The [integrated mockup](mockups/site/index.html) starts with the festival landing page and connects the Bangkok scene, location picker, decorating, community wishes and gift prototype. The landing CTA now opens eight illustrated activity cards before entering a scene. The menu also exposes the planned entry routes for the Santa letter, snow globe, countdown, public fireworks, effects, sound and sharing. Browser checks covered navigation at 360 and 1440 px. |
| Bangkok on mobile and desktop | The standalone mockup covers the city, opening and closing the activity panel, branch selection, and writing and reading browser-local wishes. Browser checks covered 320, 390, 768 and 1440 px. The mobile sheet and desktop side drawer are layout references. The user approved the full-screen map and full-bleed Bangkok mockup with automatic CSS snow as the design baseline on 3 Dec 2026. The activity panel starts closed. This approval covers the mockup baseline. |
| Location selection | The [clickable location mockup](mockups/locations/index.html) covers map and list, 8 countries, 77 Thai provinces, Thai/English/landmark search, empty results, and confirmation into the Bangkok scene. Verified at 360 and 1440 px, including the long name พระนครศรีอยุธยา. Its Canvas basemap and approximate province markers are for design review. Only Bangkok has a scene in this mockup. The production MapLibre integration remains in Workflow 5. |
| Gift creator and recipient | The [clickable gift mockup](mockups/gifts/index.html) covers wrapping, attachments, preview, a simulated locked and ready recipient, and the opening and replay sequence with a reduced-motion variant. The recipient simulation uses the current browser window. Production sharing and time authorization remain in Workflow 11. |
| Shared controls and feedback | Bangkok provides a working primary action, tabs, a text field and an empty wish list. The map loading state, fallback list, retry and empty search work in the prototype. The gift mockup has validation and simulated receiver states. Full shared states for the production routes remain pending. |

### Integrated mockup checkpoint · 3 Dec 2026

- Completed in this checkpoint: minimalist festive landing page, unified navigation, map and list with retry, full-bleed Bangkok with automatic CSS snow and browser-local wishes, and the sender/receiver gift mockup.
- Assets: optimized WebP Christmas-village images for [desktop](mockups/site/assets/christmas-village.webp) and [mobile](mockups/site/assets/christmas-village-portrait.webp), plus the [Bangkok portrait](mockups/bangkok/assets/bangkok-portrait.webp). The Bangkok scene photographs already include the tree and planter. The existing ornament sprite is reused.
- Verified in Chromium at 360 and 1440 px: responsive home image, festival menu and all 12 destinations, Bangkok confirmation, decorating and community routes, and the mock gift sender and receiver. A mobile check forced the first basemap request to fail, recovered through the list and successful map retry, then confirmed particles fell automatically after entering Bangkok.
- Pending: Workflow 1 review against all design acceptance states, access to the prior Next.js source for Workflow 2, and a separate Supabase project for Workflow 3. The production Bangkok pilot and approval for geographic expansion remain in Workflows 5–6 and 15. The full suite and production build are scheduled for their workflow gates.

### Activity menu revision · 3 Dec 2026

- **เข้าสู่เทศกาล** opens a dedicated selection page with eight image cards. Every card has a matching existing route, and the global **กิจกรรม** link restores the selection screen. Existing draft routes still show their planned entry states.
- Six optimized WebP thumbnails were generated from one artwork sheet for the letter, snow globe, gift, wish community, countdown and fireworks. The location and decorating cards reuse the Bangkok assets.
- Verified every card, picture loading, map-to-Bangkok transition and keyboard activation at 360 and 1440 px. The menu is two columns on mobile and four on desktop.
- Renamed the location card and menu entry to **เลือกสถานที่** and reused the Christmas village illustration for the card. Verified the village image and navigation to the country and province lists at 360 and 1440 px.

### Workflow 1 acceptance · 3 Dec 2026

- Reviewed the shared navigation and primary/back actions at 360 and 1440 px. A Thai search for พระนครศรีอยุธยา remained readable at both widths, and an unmatched query correctly showed the empty state.
- Added the share dialog and the sample Santa envelope storyboard. Verified clipboard success, clipboard-denied fallback, Escape dismissal and return focus, and envelope reveal with both normal and reduced motion. The gift storyboard was verified previously in both variants.
- Workflow 2 remains blocked on the prior Next.js source. The available Git history contains only documentation and static mockups, so the previous application cannot be verified here. Workflow 3 still needs access to the separate Christmas Supabase project.

### Larger Bangkok tree mockup · 3 Dec 2026

- Updated the landscape and portrait scene WebPs with a larger fir planted visually at terrace level. The trunk and the contact shadow are part of the image, and the view of Wat Arun remains visible. Realigned the eight hanging positions while preserving the saved slot numbers.
- Tested the updated standalone demo in Chromium at 320, 360 and 1440 px. Verified the responsive scene crop, automatic snowfall, selecting all eight branches and saving and reopening a wish. Also checked the menu, location picker, activity panel and gift routes at 360 and 1440 px. The new images and tester are local.

### Bangkok tree lighting mockup · 3 Dec 2026

- Added warm twinkling lights aligned to each crop, with small rising sparks. The lighting uses the same scene transform during decoration. A separate control toggles the lights without changing the snow setting. Reduced motion keeps a steady glow and hides the drifting sparks.
- Verified the animations, independent controls, pausing off scene and reduced motion in Chromium at 360 and 1440 px. The effect runs locally in the standalone tester and uses the existing scene images.

### Sixteen Bangkok hanging points · 3 Dec 2026

- Added eight branch positions to each crop and preserved the original eight positions and storage IDs. The mobile decoration sheet is shorter, and the point hit areas are sized independently of the ornaments.
- Verified all 16 targets with the decoration panel open at 320, 360, 768 and 1440 px. Reopened old and new wishes after reloading and verified that a full tree still accepts further wishes. The local tester also passed the navigation and lighting checks.

### Bangkok scene preview image · 3 Dec 2026

- Exported a 720 × 451 WebP (60,642 bytes) from the updated landscape master. The Bangkok pin and list entry share this preview. It loads the first time Bangkok is selected, before the user confirms entry into the full scene.
- Verified the image loading, absence of the Bangkok image on other locations, and map-to-scene navigation at 360 and 1440 px. Database work was deferred at the user's request. This checkpoint covers the mockup assets for Bangkok. Production tests and expansion remain pending.

## Historical dependencies and decisions

| Dependency | Workflow | Status |
| --- | --- | --- |
| Node.js and npm CLI available in workspace | 2 | COMPLETED |
| Current dependency lockfile and installation verified through npm check and build | 2–5 | COMPLETED |
| Local development and production build, Vercel environment plan, Git branches | 2 | COMPLETED |
| Connection to the separate Christmas Supabase project from the local app | 3 | COMPLETED |
| Upload limits/types, retention and anonymous moderation or deletion rules | 3 | PENDING |
| Noto Sans Thai and Mountains of Christmas files, usage and license | 4 | COMPLETED |
| Natural Earth basemap and geographic source references | 5, 15 | PENDING |
| Reference sources and licenses for each scene asset | 5, 15 | PENDING |
| Licensed background music and effects, permitted gift music sources and how to support YouTube | 10 | PENDING |
| Exact Thai opening time for a selected gift day | 11 | PENDING |
| Integrated Bangkok pilot acceptance | 5–6 | PENDING |
| Vercel public deploy authorization | 17 | PENDING |

## Historical test checklist

| Check | Status |
| --- | --- |
| Foundation dependency installation, lint, type check, home and 404 routes, and production build | COMPLETED |
| Historical landmark reference, image and mobile crop checks for Bangkok, Big Ben and the Eiffel Tower | COMPLETED |
| Bangkok pilot with an integrated tree, photorealistic ornaments, anchor/mask alignment, shared views, responsive crop and sidebar resize per Workflow 5–6 | PENDING |
| Desktop and mobile marker selection, clusters, Thai/English/landmark search, list fallback and empty state | COMPLETED |
| Preview consistency by location ID, Go Here, direct URL and scene switching | COMPLETED |
| Network confirms basemap deferred until map opens and destination backgrounds deferred until scene navigation | COMPLETED |
| Desktop keyboard and right-edge sidebar, mobile touch and bottom sheet, focus and Thai typography | COMPLETED |
| RLS, token scopes, private image authorization, validation, rate limit and repeated submission | PENDING |
| Solo ornaments save, remove and restore after reload. Decorations are isolated per location. | COMPLETED |
| Bangkok public Realtime delivery, L1–L6 growth visuals, branch occlusion mask, full-capacity Virtual Ornament Pool rotation, and Community Wishes verified locally (API + Desktop/Mobile); cross-device browser check and SQL RPC migration push remain | IN PROGRESS |
| Two-browser share, Santa Letter, globe and gift recipient journeys | PENDING |
| Audio playback, failure and mute state across scene switches | PENDING |
| Gift lock including Jan 1, locked attachments, personalized fireworks order and replay | PENDING |
| Thai time across device zones, both countdowns and clamping at zero, mid-show, 119s/120s and tab restore | PENDING |
| Bangkok cold load without unnecessary Three.js/R3F, reduced motion, WebGL unavailable, bundle diff and memory while switching scenes | PENDING |
| Every location has distinct valid metadata, optimized assets and an accessible route | PENDING |
| Solo interactive preview and desktop/mobile screenshots from the production build | COMPLETED |
| Full-scope interactive preview and screenshots for Workflow 16 | PENDING |

## Location and asset checklist

The catalog contains scene and preview images for 77 Thai provinces and eight countries. **COMPLETED** in the background and thumbnail columns records file availability. The landmark and Hybrid verification columns track acceptance evidence for real landmarks and coordinates, asset provenance, integrated trees, mobile crops, open sky, marker and search behavior, and direct routes.

| Place | Landmark and coordinates | Background evidence | Thumbnail evidence | Hybrid scene and verification |
| --- | --- | --- | --- | --- |
| กรุงเทพมหานคร | COMPLETED | COMPLETED | COMPLETED | PENDING |
| กำแพงเพชร | PENDING | COMPLETED | COMPLETED | PENDING |
| ชัยนาท | PENDING | COMPLETED | COMPLETED | PENDING |
| นครนายก | PENDING | COMPLETED | COMPLETED | PENDING |
| นครปฐม | PENDING | COMPLETED | COMPLETED | PENDING |
| นครสวรรค์ | PENDING | COMPLETED | COMPLETED | PENDING |
| นนทบุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| ปทุมธานี | PENDING | COMPLETED | COMPLETED | PENDING |
| พระนครศรีอยุธยา | PENDING | COMPLETED | COMPLETED | PENDING |
| พิจิตร | PENDING | COMPLETED | COMPLETED | PENDING |
| พิษณุโลก | PENDING | COMPLETED | COMPLETED | PENDING |
| เพชรบูรณ์ | PENDING | COMPLETED | COMPLETED | PENDING |
| ลพบุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| สมุทรปราการ | PENDING | COMPLETED | COMPLETED | PENDING |
| สมุทรสงคราม | PENDING | COMPLETED | COMPLETED | PENDING |
| สมุทรสาคร | PENDING | COMPLETED | COMPLETED | PENDING |
| สระบุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| สิงห์บุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| สุโขทัย | PENDING | COMPLETED | COMPLETED | PENDING |
| สุพรรณบุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| อ่างทอง | PENDING | COMPLETED | COMPLETED | PENDING |
| อุทัยธานี | PENDING | COMPLETED | COMPLETED | PENDING |
| เชียงราย | PENDING | COMPLETED | COMPLETED | PENDING |
| เชียงใหม่ | PENDING | COMPLETED | COMPLETED | PENDING |
| น่าน | PENDING | COMPLETED | COMPLETED | PENDING |
| พะเยา | PENDING | COMPLETED | COMPLETED | PENDING |
| แพร่ | PENDING | COMPLETED | COMPLETED | PENDING |
| แม่ฮ่องสอน | PENDING | COMPLETED | COMPLETED | PENDING |
| ลำปาง | PENDING | COMPLETED | COMPLETED | PENDING |
| ลำพูน | PENDING | COMPLETED | COMPLETED | PENDING |
| อุตรดิตถ์ | PENDING | COMPLETED | COMPLETED | PENDING |
| กาฬสินธุ์ | PENDING | COMPLETED | COMPLETED | PENDING |
| ขอนแก่น | PENDING | COMPLETED | COMPLETED | PENDING |
| ชัยภูมิ | PENDING | COMPLETED | COMPLETED | PENDING |
| นครพนม | PENDING | COMPLETED | COMPLETED | PENDING |
| นครราชสีมา | PENDING | COMPLETED | COMPLETED | PENDING |
| บึงกาฬ | PENDING | COMPLETED | COMPLETED | PENDING |
| บุรีรัมย์ | PENDING | COMPLETED | COMPLETED | PENDING |
| มหาสารคาม | PENDING | COMPLETED | COMPLETED | PENDING |
| มุกดาหาร | PENDING | COMPLETED | COMPLETED | PENDING |
| ยโสธร | PENDING | COMPLETED | COMPLETED | PENDING |
| ร้อยเอ็ด | PENDING | COMPLETED | COMPLETED | PENDING |
| เลย | PENDING | COMPLETED | COMPLETED | PENDING |
| ศรีสะเกษ | PENDING | COMPLETED | COMPLETED | PENDING |
| สกลนคร | PENDING | COMPLETED | COMPLETED | PENDING |
| สุรินทร์ | PENDING | COMPLETED | COMPLETED | PENDING |
| หนองคาย | PENDING | COMPLETED | COMPLETED | PENDING |
| หนองบัวลำภู | PENDING | COMPLETED | COMPLETED | PENDING |
| อำนาจเจริญ | PENDING | COMPLETED | COMPLETED | PENDING |
| อุดรธานี | PENDING | COMPLETED | COMPLETED | PENDING |
| อุบลราชธานี | PENDING | COMPLETED | COMPLETED | PENDING |
| จันทบุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| ฉะเชิงเทรา | PENDING | COMPLETED | COMPLETED | PENDING |
| ชลบุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| ตราด | PENDING | COMPLETED | COMPLETED | PENDING |
| ปราจีนบุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| ระยอง | PENDING | COMPLETED | COMPLETED | PENDING |
| สระแก้ว | PENDING | COMPLETED | COMPLETED | PENDING |
| กาญจนบุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| ตาก | PENDING | COMPLETED | COMPLETED | PENDING |
| ประจวบคีรีขันธ์ | PENDING | COMPLETED | COMPLETED | PENDING |
| เพชรบุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| ราชบุรี | PENDING | COMPLETED | COMPLETED | PENDING |
| กระบี่ | PENDING | COMPLETED | COMPLETED | PENDING |
| ชุมพร | PENDING | COMPLETED | COMPLETED | PENDING |
| ตรัง | PENDING | COMPLETED | COMPLETED | PENDING |
| นครศรีธรรมราช | PENDING | COMPLETED | COMPLETED | PENDING |
| นราธิวาส | PENDING | COMPLETED | COMPLETED | PENDING |
| ปัตตานี | PENDING | COMPLETED | COMPLETED | PENDING |
| พังงา | PENDING | COMPLETED | COMPLETED | PENDING |
| พัทลุง | PENDING | COMPLETED | COMPLETED | PENDING |
| ภูเก็ต | PENDING | COMPLETED | COMPLETED | PENDING |
| ระนอง | PENDING | COMPLETED | COMPLETED | PENDING |
| สงขลา | PENDING | COMPLETED | COMPLETED | PENDING |
| สตูล | PENDING | COMPLETED | COMPLETED | PENDING |
| สุราษฎร์ธานี | PENDING | COMPLETED | COMPLETED | PENDING |
| ยะลา | PENDING | COMPLETED | COMPLETED | PENDING |
| สหราชอาณาจักร · Big Ben | COMPLETED | COMPLETED | COMPLETED | PENDING |
| ฝรั่งเศส · Eiffel Tower | COMPLETED | COMPLETED | COMPLETED | PENDING |
| ญี่ปุ่น · Mount Fuji | PENDING | COMPLETED | COMPLETED | PENDING |
| ฟินแลนด์ · Santa Claus Village | PENDING | COMPLETED | COMPLETED | PENDING |
| อิตาลี · Colosseum | PENDING | COMPLETED | COMPLETED | PENDING |
| สหรัฐอเมริกา · Statue of Liberty | PENDING | COMPLETED | COMPLETED | PENDING |
| ออสเตรเลีย · Sydney Opera House | PENDING | COMPLETED | COMPLETED | PENDING |
| สิงคโปร์ · Merlion | PENDING | COMPLETED | COMPLETED | PENDING |

## งานตรวจต่อหลังเผยแพร่

- ทบทวนการเปิดกล่อง อ่านจดหมาย เปิดลูกแก้ว และฟัง YouTube บนมือถือจริงหลายรุ่น ผลล่าสุดยืนยันการถอดรหัสเสียงผ่านเบราว์เซอร์จำลองมือถือแล้ว
- ตรวจการเข้ากลางโชว์ การกลับเข้าแท็บ และเสียงช่วงโชว์ปีใหม่ตามเวลาไทย พร้อมติดตามประสิทธิภาพบนอุปกรณ์จริง
- ทบทวนองค์ประกอบภาพและสิทธิ์ของสินทรัพย์เมื่ออัปเดตฉากหรือเพลง อ้างอิงบัญชีพื้นที่และเกณฑ์ใน [workflow.md](workflow.md)

## Historical evidence and decisions

- Workflow 0 reviewed README, DESIGN, workflow and SKILLS. That initial inventory predated the Next.js-generated AGENTS.md now in the project.
- The project folder contained four project documents and no application or Git metadata. The existing interactive city/map mockups and fireworks demos are available from the prior Codex workspace. They are references for behavior and layout. Production location images require new assets.
- Core scope includes 77 Thai provinces and the eight countries listed above, Thai server time for every scene, a 120-second New Year show and a separate Supabase project. No public release is authorized.
- The earlier preview used Bangkok and the United Kingdom as checkpoints and later included Paris. Upload policy decisions belong to Workflow 3, gift music links to Workflow 10, exact day-opening time to Workflow 11, and the remaining Thai landmark catalog to Workflow 15.


- Workflow 1 reviewed the desktop city and mobile world-map mockups against DESIGN. Use the existing right-edge activity arrow and mobile sheet, map/list fallback, and the documented gift flow with a reduced-motion readout. Runtime behavior is verified in Workflows 4–5 and 11.

- Workflow 2 created the real Next.js application and local Git repository. Next.js 16.4.6, React 19.3.1, Tailwind, TypeScript, Three.js and R3F are pinned with npm. Lint, type check, Turbopack production build, analyzer snapshot/export, and HTTP 200/404 smoke tests in both dev and production passed. The home route renders the fixed festival schedule. Location and activity routes begin in their respective workflows.

- The initial Workflow 3 checkpoint lacked Supabase access. It predates the verified Christmas connection and Realtime migration recorded above.

- The user approved building the single-player frontend before Supabase. The Thai and English fonts are now self-hosted WOFF2 files with their license texts. City and map results for that sequence are recorded below.

## Historical single-player preview

- Production build, lint and typecheck passed. A 1440 px desktop and 390 px touch browser passed scene navigation, cluster and marker selection, Thai/English/landmark search, keyboard dialog dismissal, mobile bottom sheet, ornament saving and removal, reload persistence and location isolation. The list remained usable with WebGL disabled.
- Cold production resource transfers with the 3D tree were 836,003 bytes on desktop and 693,914 bytes on mobile, excluding the HTML document. The GeoJSON and full destination backgrounds do not download until the map opens and the destination is confirmed, respectively.
- Scene images use new built-in ImageGen artwork. Masters are 1672 × 941, exported at 1920 × 1080 WebP with a separate 765 × 1060 mobile crop and 560 × 315 thumbnail. These dimensions and exports describe the earlier assets.
- The earlier previews used blue-hour architectural images as backdrops and displayed a separate render or cutout for the tree. The new Bangkok pilot calls for an integrated tree in the scene image.
- Bangkok brief uses the Central Prang and satellite prangs from across the Chao Phraya with terrace and lanterns. [TAT coordinate and temple reference](https://api.tat.or.th/upload/multimedia/ebrochure/file/live/Salam-Routes-1540874234.pdf#page=40)
- London brief shows the Elizabeth Tower with Gothic clock face, Palace of Westminster and Thames from the South Bank. [UK Parliament architecture](https://www.parliament.uk/about/living-heritage/building/palace/architecture/palacestructure/towers-of-parliament/) and [Big Ben coordinates](https://www.wikidata.org/wiki/Q41225)
- Paris brief shows the Eiffel Tower's iron lattice and splayed legs from the Champ de Mars with restrained festive walkway lights. [Tower operator architecture](https://www.toureiffel.paris/en/the-monument/key-figures) and [Eiffel Tower coordinates](https://www.wikidata.org/wiki/Q243)
- Basemap comes from [Natural Earth public-domain country boundaries](https://www.naturalearthdata.com/about/terms-of-use/). MapLibre GL JS and its [Turbopack worker](https://maplibre.org/maplibre-gl-js/docs/#esm) are bundled on demand.
- Assets are under [public/assets/scenes](public/assets/scenes). Supabase and public sharing remain deferred by the approved sequence. The other 82 scenes were not part of that preview. All 85 still require verification against the current criteria.

## Historical direct tree decoration

- Replaced the numbered selector with 12 visual 3D anchor points using the same geometry coordinates as ornaments. Existing saved IDs, colors and wishes stay readable. Added a detailed fir canopy, warm light halos and a visual tree fallback for WebGL-off browsers.
- Lint, typecheck and production build passed. Browser tests covered entering from the tree on desktop and touch, keyboard selection, preview before saving, reload, remove, and fallback. All 12 targets remain reachable at 320 px. Map and scene switching checks also passed.
- Cold production resource transfers with the detailed tree were 839,227 bytes on desktop and 697,138 bytes on mobile, excluding the HTML document.

## Historical tree appearance comparison

- The same hanging IDs, colours, wishes and decorations work in the 3D and photo views. The chosen appearance persists locally and can be changed from the city or the editor. The photo view renders without a WebGL canvas.
- Verified with the production build at 1440 px and 390 px. Click, tap and keyboard input selected matching ornaments. Switching views kept the active position and draft. Reload restored saved decorations and the chosen appearance. On a 320 px viewport with WebGL disabled, all 12 photo targets remained reachable. The prior scene and map regression suite also passed.
- [fir-photo.webp](public/assets/tree/fir-photo.webp) is a 720 × 1100 transparent cutout produced with built-in ImageGen, then alpha-trimmed and compressed to 276,582 bytes. It is requested only when the photo appearance is selected.

## เปลี่ยนฉากจังหวัดที่ใช้ไฟล์ 506 × 506

ตรวจพบ 72 จังหวัดหลังเปลี่ยนภาพเชียงใหม่แล้ว เกณฑ์ผ่านคือภาพใหม่เต็มจอบนมือถือ ภาพย่อคู่กัน และตรวจหมุด 12 จุดกับกิ่งบนภาพจริงพร้อมแตะทดลอง ฉากจังหวัดในชุดนี้ใช้แลนด์มาร์กและองค์ประกอบที่ไม่เกี่ยวกับศาสนา

ผลตรวจรอบสุดท้ายผ่าน 72/72 ฉากบนเบราว์เซอร์ขนาด 390 × 844 ที่ 3× DPR ภาพเต็มจอ เปิดหน้าตกแต่งแล้วเห็น 12 หมุดในกรอบและทดลองแตะเลือกได้ ตรวจตำแหน่งหมุดกับกิ่งด้วยภาพกำกับ และตรวจภาพ WebP ขนาดเต็ม 1254 × 1254 กับภาพตัวอย่าง 480 × 480 แยกไฟล์ครบทุกจังหวัด ผ่าน lint, type check, production build และตรวจการค้นหาภูเขาหญ้า สะพานนริศ และเกาะหนูเกาะแมวบนคอมและมือถือ

- COMPLETED แม่ฮ่องสอน (mae-hong-son)
- COMPLETED ชุมพร (chumphon)
- COMPLETED นครศรีธรรมราช (nakhon-si-thammarat)
- COMPLETED พังงา (phangnga)
- COMPLETED ระนอง (ranong) · ภูเขาหญ้า
- COMPLETED สุราษฎร์ธานี (surat-thani) · ริมน้ำสะพานนริศ
- COMPLETED กระบี่ (krabi)
- COMPLETED พัทลุง (phatthalung)
- COMPLETED สตูล (satun)
- COMPLETED สงขลา (songkhla)
- COMPLETED ตรัง (trang)
- COMPLETED ยะลา (yala)
- COMPLETED เชียงราย (chiang-rai)
- COMPLETED ลำปาง (lampang)
- COMPLETED ลำพูน (lamphun)
- COMPLETED น่าน (nan)
- COMPLETED พะเยา (phayao)
- COMPLETED แพร่ (phrae)
- COMPLETED พิษณุโลก (phitsanulok)
- COMPLETED สุโขทัย (sukhothai)
- COMPLETED อุตรดิตถ์ (uttaradit)
- COMPLETED กาญจนบุรี (kanchanaburi)
- COMPLETED กำแพงเพชร (kamphaeng-phet)
- COMPLETED พิจิตร (phichit)
- COMPLETED เพชรบูรณ์ (phetchabun)
- COMPLETED สุพรรณบุรี (suphan-buri)
- COMPLETED ตาก (tak)
- COMPLETED อุทัยธานี (uthai-thani)
- COMPLETED อ่างทอง (ang-thong)
- COMPLETED ชัยนาท (chai-nat)
- COMPLETED ลพบุรี (lop-buri)
- COMPLETED นครนายก (nakhon-nayok)
- COMPLETED ปราจีนบุรี (prachin-buri)
- COMPLETED นครสวรรค์ (nakhon-sawan)
- COMPLETED พระนครศรีอยุธยา (phra-nakhon-si-ayutthaya)
- COMPLETED ปทุมธานี (pathum-thani)
- COMPLETED สิงห์บุรี (sing-buri)
- COMPLETED สระบุรี (saraburi)
- COMPLETED นนทบุรี (nonthaburi)
- COMPLETED นครปฐม (nakhon-pathom)
- COMPLETED เพชรบุรี (phetchaburi)
- COMPLETED ประจวบคีรีขันธ์ (prachuap-khiri-khan)
- COMPLETED ราชบุรี (ratchaburi)
- COMPLETED สมุทรสาคร (samut-sakhon)
- COMPLETED สมุทรสงคราม (samut-songkhram)
- COMPLETED ศรีสะเกษ (si-sa-ket)
- COMPLETED อุบลราชธานี (ubon-ratchathani)
- COMPLETED อำนาจเจริญ (amnat-charoen)
- COMPLETED ยโสธร (yasothon)
- COMPLETED ชลบุรี (chon-buri)
- COMPLETED ฉะเชิงเทรา (chachoengsao)
- COMPLETED จันทบุรี (chanthaburi)
- COMPLETED สระแก้ว (sa-kaeo)
- COMPLETED ระยอง (rayong)
- COMPLETED ตราด (trat)
- COMPLETED บุรีรัมย์ (buri-ram)
- COMPLETED ชัยภูมิ (chaiyaphum)
- COMPLETED ขอนแก่น (khon-kaen)
- COMPLETED กาฬสินธุ์ (kalasin)
- COMPLETED มหาสารคาม (maha-sarakham)
- COMPLETED นครราชสีมา (nakhon-ratchasima)
- COMPLETED ร้อยเอ็ด (roi-et)
- COMPLETED สุรินทร์ (surin)
- COMPLETED เลย (loei)
- COMPLETED หนองคาย (nong-khai)
- COMPLETED สกลนคร (sakon-nakhon)
- COMPLETED อุดรธานี (udon-thani)
- COMPLETED หนองบัวลำภู (nong-bua-lam-phu)
- COMPLETED นครพนม (nakhon-phanom)
- COMPLETED มุกดาหาร (mukdahan)
- COMPLETED นราธิวาส (narathiwat)
- COMPLETED ปัตตานี (pattani)

## ภาพแนวตั้งภูเก็ตและบึงกาฬ

- COMPLETED ภูเก็ต · แหลมพรหมเทพ ใช้ภาพแนวตั้งใหม่ 941 × 1672 px ยอดดาวอยู่ครบทั้งหน้าฉากและหน้าประดับบนจอทดสอบ
- COMPLETED บึงกาฬ · หินสามวาฬ ใช้ภาพแนวตั้งใหม่ 941 × 1672 px
- ผ่านการแสดงภาพเต็มจอและแตะหมุดทีละจุด 12/12 ทั้งสองฉากบนมือถือจำลอง 320 × 568, 390 × 844 และ 412 × 915 ที่ DPR 3

## ภาพฉากแยกตามแนวหน้าจอ

- COMPLETED — แสดงภาพตามสัดส่วนจริงในกรอบเดียวกับหมุด ไม่มีการยืด ครอบ หรือเติมภาพเบลอในพรีวิวในเครื่อง
- COMPLETED — เชียงใหม่ใช้ภาพประตูท่าแพแยกแนวนอนและแนวตั้ง ทดสอบกดหมุดทั้ง 12 จุดที่ 1440×900, 1920×1080 และ 390×844
- IN PROGRESS — คลังภาพมีทั้งสองแนวแล้ว 4 จาก 85 สถานที่ ได้แก่ กรุงเทพฯ บึงกาฬ ภูเก็ต และเชียงใหม่
- PENDING — ยังขาดภาพแนวนอน 73 สถานที่ และภาพแนวตั้ง 81 สถานที่ รวมถึงการตรวจพิกัดหมุดของไฟล์ใหม่ก่อนเผยแพร่

- COMPLETED — เพิ่มภาพด้วย imagegen จำนวน 7 ไฟล์ให้กระบี่ เชียงราย ฝรั่งเศส ญี่ปุ่น และสหราชอาณาจักร ใช้แลนด์มาร์กเดิม และใช้ภาพแนวนอนเดิมของทั้งสามประเทศ ตรวจภาพจริงและกดครบ 12 หมุดต่อฉากทั้ง 1440×900 และ 390×844 ใน production build ภายในเครื่อง
- IN PROGRESS — มีคู่ภาพครบ 9 จาก 85 สถานที่ ยังขาดภาพแนวนอน 71 แห่งและแนวตั้ง 76 แห่ง เก็บเกณฑ์ครบ 85 และตรวจหมุดทุกฉากก่อนส่งมอบ

- COMPLETED — เพิ่มภาพแนวตั้งด้วย imagegen ให้ฟินแลนด์ อิตาลี สหรัฐอเมริกา ออสเตรเลีย และสิงคโปร์ ใช้ภาพแนวนอนเดิม ตรวจภาพทั้งสองแนวและกดครบ 12 หมุดที่ 1440×900 และ 390×844
- IN PROGRESS — มีคู่ภาพครบ 14 จาก 85 สถานที่ รวมครบ 8 ประเทศแล้ว จังหวัดไทยยังขาดคู่ภาพ 71 แห่ง

- COMPLETED — เพิ่มภาพแนวนอนและแนวตั้งด้วย imagegen ให้สุราษฎร์ธานี (ริมน้ำสะพานนริศ) ระนอง (ภูเขาหญ้า) และพังงา (เขาตะปู) ตรวจภาพและกดครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844 ใน production build ภายในเครื่อง
- IN PROGRESS — มีภาพครบสองแนว 17 จาก 85 สถานที่ เหลือ 68 จังหวัดไทย

- COMPLETED — เพิ่มภาพแนวนอนและแนวตั้งด้วย imagegen ให้ตรัง (ถ้ำมรกต เกาะมุก) สตูล (เกาะหลีเป๊ะ) และชุมพร (หาดทุ่งวัวแล่น) ตรวจภาพและตำแหน่งหมุดบนกิ่ง กดครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844 ใน production build ภายในเครื่อง
- IN PROGRESS — มีภาพครบสองแนว 20 จาก 85 สถานที่ เหลือ 65 จังหวัดไทย

- COMPLETED — เพิ่มภาพทั้งสองแนวด้วย imagegen ให้ นครศรีธรรมราช (ถนนขนอม–สิชล) พัทลุง (ทะเลน้อย) สงขลา (หาดสมิหลา) ยะลา (อัยเยอร์เวง) นราธิวาส (หาดนราทัศน์) และปัตตานี (แหลมตาชี) ตรวจภาพและตำแหน่งกิ่ง และกดหมุดทั้ง 12 จุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 26 จาก 85 สถานที่ เหลือ 59 จังหวัดไทย

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้ตาก กาญจนบุรี ราชบุรี เพชรบุรี และประจวบคีรีขันธ์โดยอ้างอิงแลนด์มาร์กเดิม ตรวจภาพและหมุดบนกิ่ง และกดครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 31 จาก 85 สถานที่ เหลือ 54 จังหวัดไทย

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้แม่ฮ่องสอน ลำพูน ลำปาง แพร่ และน่าน คงแลนด์มาร์กเดิม ตรวจภาพกับตำแหน่งหมุดบนกิ่ง และกดครบทั้ง 12 หมุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 36 จาก 85 สถานที่ เหลือ 49 จังหวัดไทย

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้พะเยา อุตรดิตถ์ สุโขทัย พิษณุโลก และกำแพงเพชร คงแลนด์มาร์กเดิม ตรวจภาพกับตำแหน่งหมุดบนกิ่ง และกดครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 41 จาก 85 สถานที่ เหลือ 44 จังหวัดไทย

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้พิจิตร เพชรบูรณ์ นครสวรรค์ อุทัยธานี และชัยนาท คงแลนด์มาร์กเดิม ตรวจภาพและตำแหน่งหมุดบนกิ่ง และกดครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 46 จาก 85 สถานที่ เหลือ 39 จังหวัดไทย

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้ลพบุรี สิงห์บุรี อ่างทอง พระนครศรีอยุธยา และสระบุรี คงแลนด์มาร์กเดิม ตรวจภาพและตำแหน่งหมุดบนกิ่ง และกดครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 51 จาก 85 สถานที่ เหลือ 34 จังหวัดไทย

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้นนทบุรี ปทุมธานี นครปฐม สมุทรปราการ และสมุทรสาคร โดยคงแลนด์มาร์กเดิม ตรวจภาพและทดสอบเลือกครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 56 จาก 85 สถานที่ เหลือ 29 จังหวัดไทย

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้ชลบุรี ระยอง จันทบุรี ตราด และฉะเชิงเทรา คงแลนด์มาร์กเดิม ตรวจภาพและกดครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 61 จาก 85 สถานที่ เหลือ 24 จังหวัดไทย

- COMPLETED — เพิ่มภาพทั้งสองแนวด้วย imagegen ให้สุพรรณบุรี นครนายก ปราจีนบุรี สมุทรสงคราม และสระแก้ว คงแลนด์มาร์กเดิม ตรวจภาพและทดสอบเลือกครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 66 จาก 85 สถานที่ เหลือ 19 จังหวัดไทยในภาคอีสาน

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้ศรีสะเกษ อุบลราชธานี อำนาจเจริญ ยโสธร และสุรินทร์ คงแลนด์มาร์กเดิม ตรวจตำแหน่งและทดสอบกดหมุดครบ 12 จุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 71 จาก 85 สถานที่ เหลือ 14 จังหวัดไทย

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้บุรีรัมย์ ชัยภูมิ ขอนแก่น กาฬสินธุ์ และมหาสารคาม คงแลนด์มาร์กเดิม ตรวจภาพและกดได้ครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844
- IN PROGRESS — มีภาพครบสองแนว 76 จาก 85 สถานที่ เหลือ 9 จังหวัดไทย

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้นครราชสีมา ร้อยเอ็ด เลย หนองคาย และสกลนคร โดยคงแลนด์มาร์กเดิม และทดสอบกดครบ 12 หมุดต่อแนวที่ 1440×900 และ 390×844
- COMPLETED — ตามข้อกำหนดล่าสุด เปลี่ยนกรุงเทพฯ เป็นเอเชียทีคริมเจ้าพระยา สิงห์บุรีเป็นอุทยานแม่ลามหาราชานุสรณ์ สหรัฐอเมริกาเป็นสะพานบรูคลิน และทำภาพญี่ปุ่นใหม่โดยคงภูเขาไฟฟูจิกับทะเลสาบคาวากุจิโกะ ใช้ไฟล์ใหม่ทั้งภาพสองแนวและภาพตัวอย่างทั้งสี่ฉาก กดหมุดครบ 12 จุดต่อแนวใน production build ภายในเครื่อง
- IN PROGRESS — มีภาพครบสองแนว 81 จาก 85 สถานที่ ยังต้องทำอุดรธานี หนองบัวลำภู นครพนม และมุกดาหาร และตรวจภาพทุกฉากอีกครั้งตามข้อยกเว้นศาสนสถานและรูปปั้นทางประวัติศาสตร์

- COMPLETED — เพิ่มภาพสองแนวด้วย imagegen ให้อุดรธานี หนองบัวลำภู นครพนม และมุกดาหาร ใช้แลนด์มาร์กเดิมตาม Location Engine
- COMPLETED — ตรวจภาพที่ใช้งานจริง 170 ไฟล์ของ 77 จังหวัดและ 8 ประเทศทั้งแนวนอนและแนวตั้งตามเงื่อนไขศาสนสถานและรูปปั้นทางประวัติศาสตร์ ตรวจว่าไฟล์ที่เลือกและกรอบภาพมีสัดส่วนตรงกัน และทดสอบคลิกหรือแตะจริงครบ 2,040 ครั้ง (85 × 2 × 12) ใน production build บนเดสก์ท็อป 1440×900 และมือถือจำลอง 390×844 ผ่านทั้งหมด รอบนี้เป็นพรีวิวในเครื่อง
