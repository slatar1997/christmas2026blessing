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
| **improve-ui — ibelick** | ตรวจการอ่านภาษาไทย ปุ่ม ฟอร์ม และสถานะบนจอมือถือกับเดสก์ท็อป [ต้นทาง](https://github.com/ibelick/skills/tree/main/skills/improve-ui) | ไม่พบ |

### ต้นทางที่อ่านสำหรับ Workflow 1

ตารางนี้บันทึกคู่มือที่อ่านจาก GitHub และเกณฑ์ที่จะใช้ตรวจแบบหน้าเมือง หน้าเลือกสถานที่ และหน้าสร้างกับรับของขวัญ การอ่านต้นทางไม่เปลี่ยนสถานะการติดตั้งสกิล

| คู่มือและรุ่นที่อ่าน | ใช้ตรวจอะไรใน Workflow 1 |
| --- | --- |
| [Impeccable](https://github.com/pbakaus/impeccable/tree/33b3a17/.agents/skills/impeccable) | ใช้ Shape เรียงเป้าหมาย ปุ่มหลัก ทางย้อน และสถานะก่อนขึ้นหน้าร่าง ใช้แนวทาง Critique ตรวจหน้าที่เรนเดอร์แล้วตามขนาดจอจริง |
| [Hallmark](https://github.com/Nutlope/hallmark/tree/04977e1/skills/hallmark) | คงภาพจำ «ไฟอุ่นในคืนหนาว» ใช้สีและฟอนต์จากตัวแปรร่วม และให้ภาพฉาก จุดเด่น และปุ่มหลักมีลำดับสายตาชัด |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/9ef93c0/.claude/skills/ui-ux-pro-max) | ตรวจพื้นที่แตะอย่างน้อย 44 × 44 พิกเซล จุดโฟกัสที่แผงไม่บัง ข้อความยาว และข้อความผิดพลาดที่อยู่ใกล้ช่องพร้อมทางไปต่อ |
| [Jakub Krehel Skills](https://github.com/jakubkrehel/skills/tree/672ae44/skills) | ใช้ better-layout จัดกลุ่มและทดสอบจอแคบ ใช้ better-motion กำหนดจังหวะเปิดและหุบ ใช้ state-machine เป็นแนวทดสอบสถานะกล่องด้วยข้อมูลตัวอย่างที่เลือกเปิดดูซ้ำได้ |
| [improve-animations](https://github.com/emilkowalski/skills/tree/f2a50de/skills/improve-animations) | ตรวจว่าแผงกลับทิศได้ระหว่างเคลื่อน เปิดซองและกล่องตามลำดับ และผู้ใช้โหมดลดการเคลื่อนไหวยังเห็นข้อความสำคัญ |
| [improve-ui](https://github.com/ibelick/skills/tree/d6b14c3/skills/improve-ui) | เทียบข้อกำหนดใน DESIGN กับหน้าที่แสดงจริงก่อนสรุปสิ่งที่ควรแก้ |

## การสร้างภาพฉากสมจริง 2D/2.5D

- ใช้ **Hallmark** เป็นแนวอ้างอิงสำหรับทิศทางภาพร่วมของทุกสถานที่ และใช้ **Impeccable** กับ **UI UX Pro Max** ทบทวนว่าต้นไม้ จุดแขวน แลนด์มาร์ก และพื้นที่ฟ้าจัดวางได้ดีทั้งในฉากเต็มและเมื่อเปิดแผงประดับ
- เมื่อถึงรอบสร้างภาพ ให้ตรวจภาพเดิมและภาพอ้างอิงของแลนด์มาร์กจริงก่อน หากต้องสร้างใหม่ ให้ตรวจว่าเครื่องมือสร้างภาพแบบราสเตอร์ใช้งานได้ในเซสชันนั้น เช่น **ImageGen** เมื่อมีให้ใช้ แล้วใช้สร้างภาพฉากพร้อมต้นไม้หรือภาพของประดับพื้นหลังโปร่งใสตามความจำเป็น หากใช้สกิล `imagegen` ให้เปิดไฟล์ `SKILL.md` ที่ติดตั้งจริงและทำตามคู่มือของสกิล
- หากต้องสร้างภาพแต่ไม่มีเครื่องมือสร้างภาพที่ใช้งานได้ ให้หยุดและแจ้งผู้ใช้ก่อนโดยไม่เลือกภาพทดแทนเอง ตรวจฉบับกรุงเทพฯ รวมถึงภาพครอป ระดับซูม และพิกัดจุดแขวนตาม [Workflow 5](workflow.md#workflow-5--เลือกสถานที่และทำฉากต้นแบบกรุงเทพมหานคร-ระบบ-1) ก่อนส่งให้ผู้ใช้อนุมัติเพื่อขยายไปยังพื้นที่อื่น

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

### ต้นทางที่อ่านสำหรับ Workflow 2–16

อ่านคู่มือหลักและส่วนอ้างอิงที่เกี่ยวข้องกับโครงการจากต้นทางในตารางนี้ รวมกับตาราง Workflow 1 แล้วครอบคลุมครบ 13 รายการของโครงการ เกณฑ์เฉพาะของเว็บใช้ตาม `workflow.md` และ `DESIGN.md`.

| คู่มือและรุ่นที่อ่าน | ใช้กับช่วงไหน |
| --- | --- |
| [3D-Experiences](https://github.com/HardikCoder45/3D-Experiences/tree/32b0362) | **Workflow 9, 14, 16** วางขอบเขต Canvas และกล้องสำหรับลูกแก้ว ตรวจ GLB และขนาดเท็กซ์เจอร์ เตรียมภาพสำรองกับข้อความที่อ่านได้ และวัดบนมือถือ |
| [Threejs Awesome Graphics Agent Skills](https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills/tree/3bd9528/skills) | **Workflow 9, 13–14** อ่าน procedural VFX, lighting, atmosphere, optics และ visual validation ใช้คิวกับอายุอนุภาคที่กำหนดได้ ใช้พูลสำหรับประกายและหางพลุ และตรวจว่าเอฟเฟกต์ยังอ่านออกเมื่อปิด bloom |
| [threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills/tree/8cbda8b/skills) | **Workflow 9, 13–14, 16** อ่าน graphics builder, gameplay systems, VFX builder, debug profiler และ QA release ใช้กล้องและวัสดุที่เข้ากับลูกแก้ว ตรวจการลากและหมุนจริง และวัดช่วงเขย่าหรือเล่นพลุพร้อมตรวจการคืนทรัพยากร |
| [Vercel React Best Practices](https://github.com/vercel-labs/agent-skills/tree/5a37a63/skills/react-best-practices) | **Workflow 2, 4–5, 16** ส่งเฉพาะข้อมูลที่ Client Components ใช้ เปิดแผนที่หรือ 3D แล้วจึงโหลดโมดูล ให้อินพุตถี่อย่างการลากอยู่ในขอบเขตที่ไม่ทำให้ทั้งฉากเรนเดอร์ใหม่ |
| [improve-react](https://github.com/millionco/react-doctor/tree/04648c5/skills/improve-react) | **Workflow 4, 12, 16** ใช้ผลตรวจและ Profiler เทียบการกรอกฟอร์ม เคาท์ดาวน์ และเปลี่ยนฉากก่อนสรุปจุดที่ควรแก้ โดยให้น้ำหนักกับหน้าที่ถูกเรียกใช้บ่อย |
| [next-bundle-optimizer](https://github.com/vercel/next.js/tree/822a20a8b16a1f36d78f89c6039a8732c063390a/skills/next-bundle-optimizer) | **Workflow 2, 5, 16** ตรวจรุ่น Next.js ก่อนใช้ Analyzer เก็บ snapshot คนละชื่อก่อนและหลัง ไล่เส้นทาง import ที่ทำให้โหลดโมดูลใหญ่ และยืนยันเวลาโหลดจริงจาก Network |
| [ai-dev-kit / perf-audit](https://github.com/AftabIbrahimKazi/ai-dev-kit/blob/1c98e1b/skills/workflow/perf-audit.md) | **Workflow 5, 14, 16** ใช้คู่มือ `perf-audit` ของคลังนี้กับขนาดไฟล์ ลำดับการโหลด และเวลาเฟรม วัดก่อนและหลังในสถานการณ์เดียวกัน รวมถึงหน่วยความจำเมื่อสลับฉาก |
