# สกิลอ้างอิง — Christmas & Happy New Year 2027

ใช้กับเว็บ Interactive Photorealistic แบบ Hybrid 2D/2.5D และ 3D อ้างอิง [README.md](README.md) สำหรับขอบเขต [DESIGN.md](DESIGN.md) สำหรับงานภาพและ UI และ [workflow.md](workflow.md) สำหรับขั้นตอนและเกณฑ์ตรวจรับ

## ตรวจไฟล์ที่ติดตั้ง

ตรวจชื่อโฟลเดอร์และค่า `name` ในไฟล์ `SKILL.md` จากคลังที่เข้าถึงได้แล้ว ได้แก่ `%USERPROFILE%/.codex/skills`, `%USERPROFILE%/.codex/plugins/cache` และ `%USERPROFILE%/.codex/vendor_imports` ไม่มีโฟลเดอร์สกิลของโปรเจกต์ใน `.agents/skills` หรือ `.codex/skills` และไม่พบไฟล์สกิลที่ตรงกับ 13 รายการด้านล่างในคลังที่ตรวจ

ชื่อในตารางเป็นชื่ออ้างอิงจากรายการเดิมและลิงก์ใช้ตามอ่านต้นทาง เมื่อจะเรียกสกิล ให้ตรวจชื่อและขอบเขตจากไฟล์ `SKILL.md` ที่ติดตั้งจริงก่อน หากใช้ไม่ได้ ให้ทำตามข้อกำหนดในเอกสารโปรเจกต์และใช้เครื่องมือทดแทนที่มีอยู่

## ออกแบบ UI/UX และการโต้ตอบ

| สกิลอ้างอิง | ขอบเขตสำหรับโปรเจกต์ | ไฟล์ที่ติดตั้ง |
| --- | --- | --- |
| **Hallmark** | กำหนดภาพจำ «ไฟอุ่นในคืนหนาว» และลำดับสายตาระหว่างแลนด์มาร์ก ต้นคริสต์มาส และแสงโคม [ต้นทาง](https://github.com/Nutlope/hallmark) | ไม่พบ |
| **Impeccable** | วางและทบทวนเส้นทางใช้งาน รวมถึงเลย์เอาต์หน้าเมือง หน้าเลือกสถานที่ และกิจกรรม [ต้นทาง](https://github.com/pbakaus/impeccable) | ไม่พบ |
| **UI UX Pro Max** | วางระบบสี ระยะห่าง ฟอนต์ ปุ่ม ฟอร์ม และสถานะการใช้งานตาม DESIGN [ต้นทาง](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | ไม่พบ |
| **Jakub Krehel Skills** | กำหนดพฤติกรรมแถบกิจกรรม การเลือกตำแหน่งแขวน การซูมฉาก การควบคุมด้วยสัมผัส และสถานะกล่อง [ต้นทาง](https://github.com/jakubkrehel/skills) | ไม่พบ |
| **improve-animations — Emil Kowalski** | ทบทวนจังหวะเปิดแผง เปลี่ยนขั้น เปิดซองและกล่อง พร้อมทางเลือกสำหรับการลดการเคลื่อนไหว [ต้นทาง](https://github.com/emilkowalski/skills/tree/main/skills/improve-animations) | ไม่พบ |
| **improve-ui — ibelick** | ตรวจการอ่านภาษาไทย ปุ่ม ฟอร์ม และสถานะบนจอมือถือกับเดสก์ท็อป [ต้นทาง](https://github.com/ibelick/ui-skills/tree/main/skills/improve-ui) | ไม่พบ |

## กิจกรรมที่ใช้ 3D

ใช้กลุ่มนี้กับลูกแก้วหิมะ พลุส่วนกลางและพลุข้อความส่วนตัว รวมถึงกล่องเฉพาะเมื่อเลือกทำเป็น 3D งานฉากสถานที่และประดับต้นไม้ใช้กระบวนการภาพ 2D/2.5D และแนวทาง UI กับการโต้ตอบในหัวข้อก่อนหน้า

| สกิลอ้างอิง | ขอบเขตสำหรับโปรเจกต์ | ไฟล์ที่ติดตั้ง |
| --- | --- | --- |
| **3D-Experiences** | วางกล้อง วัสดุแก้วและฐาน การโหลดแอสเซ็ตของลูกแก้วและภาพสำรอง [ต้นทาง](https://github.com/HardikCoder45/3D-Experiences) | ไม่พบ |
| **Threejs Awesome Graphics Agent Skills** | ใช้เป็นแหล่งอ้างอิง VFX สำหรับจังหวะพุ่ง แตก หางทอง อนุภาคข้อความ และเกล็ดหิมะในลูกแก้ว [ต้นทาง](https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills) | ไม่พบ |
| **threejs-game-skills** | ทบทวนการเลือกและลากวัตถุในลูกแก้ว การหมุน 360° และการเขย่าสำหรับเมาส์กับสัมผัส [ต้นทาง](https://github.com/majidmanzarpour/threejs-game-skills) | ไม่พบ |

## ลูกแก้วหิมะ (ระบบ 4)

ทำตาม [บรีฟลูกแก้วใน DESIGN.md](DESIGN.md#ลูกแก้วหิมะ--สกิลและพฤติกรรมจากเดโม่) และ [Workflow 9](workflow.md#workflow-9--ลูกแก้วหิมะ-ระบบ-4) ใช้ขอบเขตสกิล 3D ด้านบนกับวัสดุแก้วและฐาน การลากและหมุน รวมถึงจังหวะเกล็ดฟุ้งถึงยอดและค่อย ๆ ตก ใช้แนว UI/UX กับแผงสร้าง และแนว React กับการประกอบชิ้นงานจากข้อมูลเดิมบนหน้าผู้รับ ชื่อสกิลย่อยในเอกสารรุ่นก่อนยังไม่มีไฟล์ติดตั้งที่ยืนยันได้ จึงให้ตรวจจากไฟล์จริงก่อนเรียกใช้

## ประสิทธิภาพและคุณภาพโค้ด

| สกิลอ้างอิง | ขอบเขตสำหรับโปรเจกต์ | ไฟล์ที่ติดตั้ง |
| --- | --- | --- |
| **Vercel React Best Practices** | ตรวจขอบเขต Server/Client Components การรอข้อมูลและการเรนเดอร์ซ้ำ แยกโหลดแผนที่ ภาพละเอียด และกิจกรรม 3D [ต้นทาง](https://github.com/vercel-labs/agent-skills#react-best-practices) | ไม่พบ |
| **improve-react — Millionco** | ตรวจการเรนเดอร์ซ้ำเมื่อเปลี่ยนฉาก พับแถบกิจกรรม เลือกของประดับ หรืออัปเดตตัวนับ [ต้นทาง](https://github.com/millionco/react-doctor/tree/main/skills/improve-react) | ไม่พบ |
| **next-bundle-optimizer** | ตรวจว่าโมดูลใหญ่เข้ามาในเส้นทางใด เทียบ snapshot ก่อนและหลัง และใช้ Network ยืนยันสิ่งที่เครื่องผู้ใช้โหลดจริง คู่มือ Next.js ใน `node_modules/next/dist/docs/01-app/02-guides/package-bundling.md` ระบุชื่อนี้และอธิบายการใช้ Bundle Analyzer โดยตรง [ต้นทาง](https://nextjs.org/docs/app/guides/package-bundling#give-your-ai-agent-access-to-the-bundle-analyzer) | พบชื่อในคู่มือ Next.js แต่ไม่พบไฟล์สกิลที่ติดตั้ง |
| **ai-dev-kit** | ทบทวนโค้ดร่วมกับข้อมูล Network และ Performance เพื่อหาเหตุของโหลดช้าและหน่วยความจำเพิ่มเมื่อเปิด–ปิดกิจกรรมหรือสลับฉาก [ต้นทาง](https://github.com/AftabIbrahimKazi/ai-dev-kit) | ไม่พบ |

ใช้คู่มือที่มากับ Next.js รุ่นของโปรเจกต์ตรวจวิธี Lazy Loading และ Bundle Analyzer เมื่อถึงงานพัฒนา ใช้ผลวัดจากมือถือและเดสก์ท็อปตัดสินตามเกณฑ์ของฉากกรุงเทพฯ
