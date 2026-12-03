<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## เอกสารโปรเจกต์

- อ่าน [README.md](README.md), [DESIGN.md](DESIGN.md), [workflow.md](workflow.md), [SKILLS.md](SKILLS.md) และ [PROJECT_STATUS.md](PROJECT_STATUS.md) ก่อนเริ่มงานที่กระทบการออกแบบหรือขอบเขตฟีเจอร์
- ฉากสถานที่และต้นคริสต์มาสใช้ภาพสมจริง 2D/2.5D ตาม DESIGN กิจกรรมที่ต้องใช้ 3D แยกโหลดตามการใช้งาน เริ่มจากฉากกรุงเทพมหานคร และขยายพื้นที่เมื่อผ่านเกณฑ์ใน workflow และผู้ใช้อนุมัติแล้ว

## ตรวจสกิลทุกงาน

- ก่อนเริ่มทุกงาน ให้อ่าน [SKILLS.md](SKILLS.md#ตรวจสกิลก่อนเริ่มงาน) แล้วเทียบงานกับสกิลอ้างอิงของระบบหรือ Workflow ที่เกี่ยวข้อง รวมถึงสกิลที่มีในเซสชันปัจจุบัน
- ถ้ามีสกิลที่ตรงงานและเปิดไฟล์ `SKILL.md` ได้ ให้อ่านและใช้ส่วนที่เกี่ยวข้อง หากใช้คู่มือต้นทางแทน ให้ระบุว่าใช้เป็นแนวอ้างอิง
- ในสรุปส่งมอบให้ระบุชื่อสกิลหรือคู่มือ พร้อมผลตรวจสั้น ๆ ว่าใช้จริง ใช้อ้างอิง หรือไม่ได้ใช้เพราะอะไร หากไม่มีสกิลที่ตรงงาน ให้บอกว่าได้ตรวจแล้วและระบุขอบเขตที่ตรวจ

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
