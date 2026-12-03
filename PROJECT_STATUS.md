# PROJECT STATUS — Christmas & Happy New Year 2027

Status values are **PENDING**, **IN PROGRESS**, **COMPLETED**, and **BLOCKED**. [workflow.md](workflow.md) sets the current acceptance criteria. The prior single-player preview provides historical evidence. Workflow 1 design mockups and the acceptance review are complete. The integrated Bangkok pilot is **PENDING** and the separate Supabase project remains **BLOCKED** based on the last recorded access check. Workflow 15 requires the Bangkok pilot to pass and the user to approve it. Public deployment still requires user authorization.

## Implementation checklist

| Workflow | Work and acceptance evidence | Status |
| --- | --- | --- |
| 0 | Review instructions and project documents. Inventory source, mockups and fireworks demo. Documentation now defines the Hybrid 2D/2.5D and 3D target. | COMPLETED |
| 1 | Verified the integrated mockup at mobile and desktop widths, including location selection, the Bangkok scene, previewing and opening a gift, share feedback, and the envelope storyboard. | COMPLETED |
| 2 | Create the Next.js 16.5.0 App Router, TypeScript, React 19 and Tailwind CSS v4 foundation (`package.json`, `src/app/`, `src/config/locations.ts`, `src/lib/server/`). Passed `npm run check` (ESLint + TypeScript), `npm run build` (Turbopack), and production HTTP 200/404 smoke tests on all routes. | COMPLETED |
| 3 · System 12 | Initial Postgres + RLS migration (`supabase/migrations/0001_initial_schema.sql`) and server-only config guard (`src/lib/server/supabase.ts`) created. Still BLOCKED awaiting `SUPABASE_URL` / `SUPABASE_SECRET_KEY` for the separate Christmas Supabase project. | BLOCKED |
| 4 | Shared `SiteHeader`, `CountdownStrip` synced to `/api/time`, unified DESIGN.md tokens, self-hosted Thai/English fonts, and responsive activity/scene shells implemented in Next.js. | IN PROGRESS |
| 4 · Solo city shell | Verify desktop right-edge toggle, mobile bottom sheet, fonts, accessible dialogs and focus return on the single-player city. | COMPLETED |
| 5 · System 1 | Next.js Location Engine (`src/config/locations.ts`) covers all 85 locations with lazy-loaded MapLibre GL JS clustering (`src/features/locations/LocationMap.tsx`) and list fallback; 11 photorealistic WebP scenes ready (`bangkok`, `phuket`, `chiang-rai`, and all 8 countries). Remaining 74 Thai provinces await image-generation quota reset. | IN PROGRESS |
| 6 · Systems 2 and 6 | Interactive 2D/2.5D tree decorating + optional sender name + local per-location persistence implemented in `src/scenes/SceneExperience.tsx`; shared cross-device Supabase sync awaits Workflow 3 credentials. | IN PROGRESS |
| 6 · Legacy solo decorating | Verified local-only decoration with the 3D tree and photo cutout views, including local read and remove. | COMPLETED |
| 7 · System 11 | Direct scene routes (`/scene/[locationId]`), Web Share API + clipboard copy (`src/components/ui/ShareButton.tsx`) implemented; server-side private share tokens await Workflow 3 Supabase. | IN PROGRESS |
| 8 · System 3 | Interactive Santa Letter workshop (`src/features/letters/LetterWorkshop.tsx`) with paper/envelope styles, validated photo attachment, live preview, animated envelope open/close, and visibility selector implemented and verified in Playwright. | IN PROGRESS |
| 9 · System 4 | Interactive 360° drag-rotate and multi-size physics snow-shake Snow Globe workshop (`src/features/globes/SnowGlobeWorkshop.tsx`) with accessible rotate buttons and reduced-motion fallback implemented and verified in Playwright. | IN PROGRESS |
| 10 · System 10 | User-initiated festive chime `SoundToggle` (`src/components/ui/SoundToggle.tsx`) wired into shared `SiteHeader`. YouTube support awaits user decision. | IN PROGRESS |
| 11 · System 5 | Interactive 2.5D Gift Box workshop (`src/features/gifts/GiftWorkshop.tsx`) with shape/paper/ribbon customization, date lock through Jan 1, 2027 (`Asia/Bangkok`), and personalized fireworks replay implemented and verified in Playwright. | IN PROGRESS |
| 12 · System 7 | Server-clock `/api/time` synchronization for Dec 25, 2026 and Jan 1, 2027 in `Asia/Bangkok` (`src/components/ui/CountdownStrip.tsx`) implemented with nonnegative counters across all scenes. | COMPLETED |
| 13 · System 8 | Interactive 120-second New Year 2027 fireworks show (`src/scenes/FireworksShow.tsx`) with round bursts, tilted rings, gold trails, reduced-motion mode, and Happy New Year 2027 greeting implemented and verified in Playwright. | IN PROGRESS |
| 14 · System 9 | CSS snow atmosphere toggle and `prefers-reduced-motion` support implemented across scenes and activities; mobile memory profiling pending Workflow 16. | IN PROGRESS |
| 15 | Expand to 85 locations (8 countries and 77 Thai provinces) after Bangkok satisfies the pilot checklist and receives user approval. Check real landmarks, coordinates, unique IDs, asset rights, responsive composition, links, date and wish behavior. | PENDING |
| 16 | Run relevant automated and interactive checks, production build and bundle analysis. Deliver functional interactive preview and desktop/mobile screenshots with test results. | PENDING |
| 17 | Public Vercel release and post-release checks after explicit authorization. | PENDING |

## Current checkout and Workflow 1 design review

This checkpoint extends the Bangkok mockup at base commit `1ebc7e1` with the integrated site, location picker and gift mockups. The Git history available here contains no Next.js App Router source, package manifest or lockfile. The earlier build and the separate fireworks demo are historical evidence. Recover the prior app source before starting Workflow 2 verification and reuse it when available. Confirm the branch or source location with the project owner if it cannot be recovered.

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

## Dependencies and decisions

| Dependency | Workflow | Status |
| --- | --- | --- |
| Node.js and npm CLI available in workspace | 2 | COMPLETED |
| Dependency versions and lockfile for Next.js, React, TypeScript, Tailwind, Three.js/R3F, MapLibre and Supabase | 2–5 | PENDING |
| Local development and production build, Vercel environment plan, Git branches | 2 | COMPLETED |
| Access to the existing Supabase organization and the new project, separate from Loy Krathong | 3 | BLOCKED |
| Upload limits/types, retention and anonymous moderation or deletion rules | 3 | PENDING |
| Noto Sans Thai and Mountains of Christmas files, usage and license | 4 | COMPLETED |
| Natural Earth basemap and geographic source references | 5, 15 | PENDING |
| Image generation availability, reference sources and licenses for each site asset | 5, 15 | PENDING |
| Licensed background music and effects, permitted gift music sources and how to support YouTube | 10 | PENDING |
| Exact Thai opening time for a selected gift day | 11 | PENDING |
| Bangkok pilot acceptance and user approval to start expansion | 5–6, 15 | PENDING |
| Vercel public deploy authorization | 17 | PENDING |

## Test checklist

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
| Bangkok ornament persistence on refresh and another device, immediate visibility, capacity rotation and public wishes | PENDING |
| Two-browser share, Santa Letter, globe and gift recipient journeys | PENDING |
| Audio playback, failure and mute state across scene switches | PENDING |
| Gift lock including Jan 1, locked attachments, personalized fireworks order and replay | PENDING |
| Thai time across device zones, both countdowns and clamping at zero, mid-show, 119s/120s and tab restore | PENDING |
| Bangkok cold load without unnecessary Three.js/R3F, reduced motion, WebGL unavailable, bundle diff and memory while switching scenes | PENDING |
| Every location has distinct valid metadata, optimized assets and an accessible route | PENDING |
| Solo interactive preview and desktop/mobile screenshots from the production build | COMPLETED |
| Full-scope interactive preview and screenshots for Workflow 16 | PENDING |

## Location and asset checklist

The catalog covers 77 Thai provinces and the eight previously selected countries. For each location, verify the physical shape and coordinates of the real landmark, record references, then inspect an optimized photorealistic scene with an integrated tree, mobile crop, open sky, thumbnail, marker, search and direct route. The landmark, background and thumbnail columns retain evidence from the earlier single-player preview where available. The final column uses the current Hybrid acceptance criteria, starting with Bangkok only.

| Place | Landmark and coordinates | Background evidence | Thumbnail evidence | Hybrid scene and verification |
| --- | --- | --- | --- | --- |
| กรุงเทพมหานคร | COMPLETED | COMPLETED | COMPLETED | PENDING |
| กำแพงเพชร | PENDING | PENDING | PENDING | PENDING |
| ชัยนาท | PENDING | PENDING | PENDING | PENDING |
| นครนายก | PENDING | PENDING | PENDING | PENDING |
| นครปฐม | PENDING | PENDING | PENDING | PENDING |
| นครสวรรค์ | PENDING | PENDING | PENDING | PENDING |
| นนทบุรี | PENDING | PENDING | PENDING | PENDING |
| ปทุมธานี | PENDING | PENDING | PENDING | PENDING |
| พระนครศรีอยุธยา | PENDING | PENDING | PENDING | PENDING |
| พิจิตร | PENDING | PENDING | PENDING | PENDING |
| พิษณุโลก | PENDING | PENDING | PENDING | PENDING |
| เพชรบูรณ์ | PENDING | PENDING | PENDING | PENDING |
| ลพบุรี | PENDING | PENDING | PENDING | PENDING |
| สมุทรปราการ | PENDING | PENDING | PENDING | PENDING |
| สมุทรสงคราม | PENDING | PENDING | PENDING | PENDING |
| สมุทรสาคร | PENDING | PENDING | PENDING | PENDING |
| สระบุรี | PENDING | PENDING | PENDING | PENDING |
| สิงห์บุรี | PENDING | PENDING | PENDING | PENDING |
| สุโขทัย | PENDING | PENDING | PENDING | PENDING |
| สุพรรณบุรี | PENDING | PENDING | PENDING | PENDING |
| อ่างทอง | PENDING | PENDING | PENDING | PENDING |
| อุทัยธานี | PENDING | PENDING | PENDING | PENDING |
| เชียงราย | PENDING | PENDING | PENDING | PENDING |
| เชียงใหม่ | PENDING | PENDING | PENDING | PENDING |
| น่าน | PENDING | PENDING | PENDING | PENDING |
| พะเยา | PENDING | PENDING | PENDING | PENDING |
| แพร่ | PENDING | PENDING | PENDING | PENDING |
| แม่ฮ่องสอน | PENDING | PENDING | PENDING | PENDING |
| ลำปาง | PENDING | PENDING | PENDING | PENDING |
| ลำพูน | PENDING | PENDING | PENDING | PENDING |
| อุตรดิตถ์ | PENDING | PENDING | PENDING | PENDING |
| กาฬสินธุ์ | PENDING | PENDING | PENDING | PENDING |
| ขอนแก่น | PENDING | PENDING | PENDING | PENDING |
| ชัยภูมิ | PENDING | PENDING | PENDING | PENDING |
| นครพนม | PENDING | PENDING | PENDING | PENDING |
| นครราชสีมา | PENDING | PENDING | PENDING | PENDING |
| บึงกาฬ | PENDING | PENDING | PENDING | PENDING |
| บุรีรัมย์ | PENDING | PENDING | PENDING | PENDING |
| มหาสารคาม | PENDING | PENDING | PENDING | PENDING |
| มุกดาหาร | PENDING | PENDING | PENDING | PENDING |
| ยโสธร | PENDING | PENDING | PENDING | PENDING |
| ร้อยเอ็ด | PENDING | PENDING | PENDING | PENDING |
| เลย | PENDING | PENDING | PENDING | PENDING |
| ศรีสะเกษ | PENDING | PENDING | PENDING | PENDING |
| สกลนคร | PENDING | PENDING | PENDING | PENDING |
| สุรินทร์ | PENDING | PENDING | PENDING | PENDING |
| หนองคาย | PENDING | PENDING | PENDING | PENDING |
| หนองบัวลำภู | PENDING | PENDING | PENDING | PENDING |
| อำนาจเจริญ | PENDING | PENDING | PENDING | PENDING |
| อุดรธานี | PENDING | PENDING | PENDING | PENDING |
| อุบลราชธานี | PENDING | PENDING | PENDING | PENDING |
| จันทบุรี | PENDING | PENDING | PENDING | PENDING |
| ฉะเชิงเทรา | PENDING | PENDING | PENDING | PENDING |
| ชลบุรี | PENDING | PENDING | PENDING | PENDING |
| ตราด | PENDING | PENDING | PENDING | PENDING |
| ปราจีนบุรี | PENDING | PENDING | PENDING | PENDING |
| ระยอง | PENDING | PENDING | PENDING | PENDING |
| สระแก้ว | PENDING | PENDING | PENDING | PENDING |
| กาญจนบุรี | PENDING | PENDING | PENDING | PENDING |
| ตาก | PENDING | PENDING | PENDING | PENDING |
| ประจวบคีรีขันธ์ | PENDING | PENDING | PENDING | PENDING |
| เพชรบุรี | PENDING | PENDING | PENDING | PENDING |
| ราชบุรี | PENDING | PENDING | PENDING | PENDING |
| กระบี่ | PENDING | PENDING | PENDING | PENDING |
| ชุมพร | PENDING | PENDING | PENDING | PENDING |
| ตรัง | PENDING | PENDING | PENDING | PENDING |
| นครศรีธรรมราช | PENDING | PENDING | PENDING | PENDING |
| นราธิวาส | PENDING | PENDING | PENDING | PENDING |
| ปัตตานี | PENDING | PENDING | PENDING | PENDING |
| พังงา | PENDING | PENDING | PENDING | PENDING |
| พัทลุง | PENDING | PENDING | PENDING | PENDING |
| ภูเก็ต | PENDING | PENDING | PENDING | PENDING |
| ระนอง | PENDING | PENDING | PENDING | PENDING |
| สงขลา | PENDING | PENDING | PENDING | PENDING |
| สตูล | PENDING | PENDING | PENDING | PENDING |
| สุราษฎร์ธานี | PENDING | PENDING | PENDING | PENDING |
| ยะลา | PENDING | PENDING | PENDING | PENDING |
| สหราชอาณาจักร · Big Ben | COMPLETED | COMPLETED | COMPLETED | PENDING |
| ฝรั่งเศส · Eiffel Tower | COMPLETED | COMPLETED | COMPLETED | PENDING |
| ญี่ปุ่น · Mount Fuji | PENDING | PENDING | PENDING | PENDING |
| ฟินแลนด์ · Santa Claus Village | PENDING | PENDING | PENDING | PENDING |
| อิตาลี · Colosseum | PENDING | PENDING | PENDING | PENDING |
| สหรัฐอเมริกา · Statue of Liberty | PENDING | PENDING | PENDING | PENDING |
| ออสเตรเลีย · Sydney Opera House | PENDING | PENDING | PENDING | PENDING |
| สิงคโปร์ · Merlion | PENDING | PENDING | PENDING | PENDING |

## Current scope and pending decisions

- Bangkok is the sole pilot. The verified legacy London and Paris scenes remain available as prior work. New scene production for other locations starts after Bangkok passes Workflow 5–6 and the user approves expansion.
- The current route and source inventory still shows three locations, a 3D tree or photo cutout and browser-local ornament storage. The activity panel reports the current browser’s ornament count. Shared Supabase decoration, Virtual Ornament Pool and Community Wishes are pending.
- Decisions still open include the way to support YouTube for gift music, the gift opening hour for a selected Thai calendar day, upload policy and retention, anonymous reporting/editing/removal, and landmark details for the remaining provinces. See [README.md](README.md#เรื่องที่ยังต้องตัดสินใจ).

## Historical evidence and decisions

- Workflow 0 reviewed README, DESIGN, workflow and SKILLS. That initial inventory predated the Next.js-generated AGENTS.md now in the project.
- The project folder contained four project documents and no application or Git metadata. The existing interactive city/map mockups and fireworks demos are available from the prior Codex workspace. They are references for behavior and layout. Production location images require new assets.
- Core scope includes 77 Thai provinces and the eight countries listed above, Thai server time for every scene, a 120-second New Year show and a separate Supabase project. No public release is authorized.
- The earlier preview used Bangkok and the United Kingdom as checkpoints and later included Paris. Upload policy decisions belong to Workflow 3, gift music links to Workflow 10, exact day-opening time to Workflow 11, and the remaining Thai landmark catalog to Workflow 15.


- Workflow 1 reviewed the desktop city and mobile world-map mockups against DESIGN. Use the existing right-edge activity arrow and mobile sheet, map/list fallback, and the documented gift flow with a reduced-motion readout. Runtime behavior is verified in Workflows 4–5 and 11.

- Workflow 2 created the real Next.js application and local Git repository. Next.js 16.4.6, React 19.3.1, Tailwind, TypeScript, Three.js and R3F are pinned with npm. Lint, type check, Turbopack production build, analyzer snapshot/export, and HTTP 200/404 smoke tests in both dev and production passed. The home route renders the fixed festival schedule. Location and activity routes begin in their respective workflows.

- Workflow 3 is blocked at the connection step. No Christmas project is linked locally and Supabase Dashboard requires sign-in. Recommended resolution is to sign in with the existing account and let the agent create and verify the separate Christmas project. Alternatively, create the separate project in that account and configure its server-only credentials in an ignored local environment file. All downstream workflows remain pending.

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
