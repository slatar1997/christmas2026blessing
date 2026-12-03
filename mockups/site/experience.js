const byId = (id) => document.getElementById(id);
const menu = byId("menu");
const shareDialog = byId("share-dialog");
const frames = {
  scene: { element: byId("scene-frame"), source: "../bangkok/index.html" },
  map: { element: byId("map-frame"), source: "../locations/index.html" },
  gift: { element: byId("gift-frame"), source: "../gifts/index.html" },
};
const routes = {
  activities: { title: "เลือกกิจกรรม" },
  scene: { title: "ฉากกรุงเทพมหานคร", frame: "scene", mode: "scene" },
  map: { title: "เลือกสถานที่", frame: "map" },
  tree: { title: "ประดับต้นคริสต์มาส", frame: "scene", mode: "decorate" },
  wishes: { title: "ชุมชนคำอวยพร", frame: "scene", mode: "community" },
  gift: { title: "กล่องของขวัญ", frame: "gift" },
  letter: { title: "เขียนจดหมายซานต้า", letter: true, copy: "เส้นทางของจดหมายคือ เลือกกระดาษและซอง → เขียน → ดูตัวอย่าง → แชร์หรือแนบในกล่อง", links: [["ไปที่กล่องของขวัญ", "gift"]] },
  globe: { title: "สร้างลูกแก้วหิมะ", copy: "เส้นทางของลูกแก้วคือ เลือกฐานและวัตถุ → จัดวาง → หมุนดูและเขย่า → แชร์หรือแนบในกล่อง", links: [["ไปที่กล่องของขวัญ", "gift"]] },
  countdown: { title: "เคาท์ดาวน์พร้อมกัน", copy: "ตัวอย่างนับถอยหลังตามเวลาไทย", countdown: true, links: [["ชวนเพื่อนเข้าฉาก", "share"], ["ไปที่โชว์พลุ", "fireworks"]] },
  fireworks: { title: "โชว์พลุปีใหม่ 2027", copy: "กำหนดเริ่ม 1 มกราคม 2027 เวลา 00:00 น. ตามเวลาไทย ระยะเวลา 120 วินาที", links: [["กลับไปดูเคาท์ดาวน์", "countdown"]] },
  effects: { title: "หิมะและเอฟเฟกต์", copy: "เปิดหรือปิดหิมะได้ด้วยปุ่มหิมะในฉากกรุงเทพฯ", links: [["เปิดฉากกรุงเทพฯ", "scene"]] },
  sound: { title: "เพลงและเสียง", copy: "หน้านี้เป็นตำแหน่งตัวควบคุมเพลงและเสียงของฉาก ในเดโม่ของขวัญลองเล่นลิงก์ไฟล์เสียงได้", links: [["ไปที่กล่องของขวัญ", "gift"]] },
  share: { title: "แชร์ลิงก์ฉาก", copy: "ตัวอย่างลิงก์เปิดฉากกรุงเทพฯ ในเดโม่นี้", share: true },
};
const deadlines = {
  christmas: Date.parse("2026-12-25T00:00:00+07:00"),
  "new-year": Date.parse("2027-01-01T00:00:00+07:00"),
};
let activeRoute;
let previousRoute;
let requestedSceneMode = "scene";

function tick() {
  document.querySelectorAll("[data-countdown]").forEach((target) => {
    let seconds = Math.max(0, Math.floor((deadlines[target.dataset.countdown] - Date.now()) / 1000));
    if (seconds === 0) {
      target.textContent = "ถึงกำหนดแล้ว";
      return;
    }
    const days = Math.floor(seconds / 86400);
    seconds %= 86400;
    const clock = [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60]
      .map((value) => String(value).padStart(2, "0")).join(":");
    target.textContent = `${days} วัน ${clock}`;
  });
}

function sendSceneMode() {
  frames.scene.element.contentWindow?.postMessage({ type: "festival:scene-mode", mode: requestedSceneMode }, "*");
}

function showFrame(id) {
  const { element, source } = frames[id];
  if (!element.hasAttribute("src") && !element.hasAttribute("srcdoc")) {
    if (typeof bundledPages !== "undefined") element.srcdoc = bundledPages[id];
    else element.src = source;
  }
  element.hidden = false;
}

function showScaffold(route) {
  byId("scaffold").hidden = false;
  byId("scaffold-title").textContent = route.title;
  byId("scaffold-copy").textContent = route.copy;
  const actions = byId("scaffold-actions");
  actions.replaceChildren();
  if (route.countdown) actions.append(byId("home").querySelector(".countdowns").cloneNode(true));
  for (const [label, target] of route.links ?? []) {
    const link = document.createElement("a");
    link.className = "quiet";
    link.href = "#" + target;
    link.textContent = label;
    actions.append(link);
  }
  if (route.letter) {
    const sample = byId("letter-sample").content.cloneNode(true);
    const envelope = sample.querySelector(".envelope");
    const open = sample.querySelector(".letter-open");
    const paper = sample.querySelector(".letter-paper");
    open.addEventListener("click", () => {
      envelope.classList.add("is-open");
      open.setAttribute("aria-expanded", "true");
      open.hidden = true;
      paper.hidden = false;
      paper.focus({ preventScroll: true });
    });
    paper.querySelector(".letter-close").addEventListener("click", () => {
      envelope.classList.remove("is-open");
      paper.hidden = true;
      open.hidden = false;
      open.setAttribute("aria-expanded", "false");
      open.focus({ preventScroll: true });
    });
    actions.prepend(sample);
  }
  if (route.share) {
    const button = document.createElement("button");
    button.className = "primary";
    button.type = "button";
    button.textContent = "เปิดหน้าต่างแชร์";
    button.setAttribute("aria-haspopup", "dialog");
    button.addEventListener("click", () => {
      byId("share-url").value = new URL("#scene", location.href).href;
      byId("share-status").textContent = "";
      byId("native-share").hidden = !navigator.share || !/^https?:$/.test(location.protocol);
      shareDialog.showModal();
    });
    actions.append(button);
  }
  tick();
}

function render(focus = true) {
  const key = location.hash.slice(1);
  const route = Object.hasOwn(routes, key) ? routes[key] : null;
  if (menu.open) menu.close();
  if (shareDialog.open) shareDialog.close();
  byId("home").hidden = Boolean(route);
  byId("festival").hidden = !route;
  for (const { element } of Object.values(frames)) element.hidden = true;
  byId("scaffold").hidden = true;
  byId("activities").hidden = key !== "activities";
  byId("activities-link").hidden = key === "activities";
  byId("festival").classList.toggle("is-activities", key === "activities");
  previousRoute = activeRoute;
  activeRoute = route ? key : "home";
  if (!route) {
    if (focus) byId("home").querySelector(".home-enter").focus({ preventScroll: true });
    return;
  }
  byId("route-name").textContent = route.title;
  menu.querySelectorAll("nav a").forEach((link) => {
    if (link.hash === location.hash) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (route.frame === "scene") requestedSceneMode = route.mode;
  if (route.frame) showFrame(route.frame);
  else if (key !== "activities") showScaffold(route);
  if (route.frame === "scene" && previousRoute !== activeRoute) sendSceneMode();
  if (focus) byId(key === "activities" ? "activities-title" : "route-name").focus({ preventScroll: true });
}

frames.scene.element.addEventListener("load", sendSceneMode);
byId("open-menu").addEventListener("click", () => menu.showModal());
byId("close-menu").addEventListener("click", () => menu.close());
menu.addEventListener("click", (event) => {
  if (event.target.closest("nav a")) menu.close();
  else if (event.target === menu) {
    const bounds = menu.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientY < bounds.top) menu.close();
  }
});

byId("close-share").addEventListener("click", () => shareDialog.close());
byId("copy-share").addEventListener("click", async () => {
  const input = byId("share-url");
  const status = byId("share-status");
  try {
    await navigator.clipboard.writeText(input.value);
    status.textContent = "คัดลอกแล้ว";
  } catch {
    input.focus();
    input.select();
    status.textContent = "เลือกลิงก์แล้ว คัดลอกจากช่องได้เลย";
  }
});
byId("native-share").addEventListener("click", async () => {
  try {
    await navigator.share({ title: "Christmas in Bangkok", url: byId("share-url").value });
  } catch (error) {
    if (error.name !== "AbortError") byId("share-status").textContent = "แชร์ไม่ได้ ลองคัดลอกลิงก์";
  }
});

window.addEventListener("message", ({ source, data }) => {
  if (source === frames.map.element.contentWindow && data?.type === "festival:open-bangkok") location.hash = "scene";
  if (source === frames.scene.element.contentWindow && data?.type === "festival:route"
    && ["scene", "tree", "wishes", "gift", "letter", "fireworks", "map"].includes(data.route)) location.hash = data.route;
});
window.addEventListener("hashchange", () => render());
render(false);
tick();
setInterval(tick, 1000);
