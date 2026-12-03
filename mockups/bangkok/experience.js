const byId = (id) => document.getElementById(id);

const catalog = [
  { id: "cranberry", label: "ลูกแก้วแดง" },
  { id: "starlight", label: "ดาวทอง" },
  { id: "evergreen", label: "แก้วเขียว" },
  { id: "bell", label: "กระดิ่ง" },
];

const festiveOrnaments = {
  0: "starlight",
  2: "cranberry",
  4: "bell",
  5: "cranberry",
  7: "evergreen",
};

const sceneConfig = {
  locationId: "bangkok",
  treeCenter: { x: .655, y: .51 },
  portraitTreeCenter: { x: .655, y: .57 },
  portraitAnchorPoints: [
    [.635, .47], [.687, .50], [.606, .525], [.655, .545],
    [.722, .56], [.58, .59], [.672, .625], [.728, .647],
  ],
  anchorPoints: [
    { x: .63, y: .36, masked: true },
    { x: .68, y: .43, masked: false },
    { x: .60, y: .47, masked: false },
    { x: .65, y: .53, masked: true },
    { x: .72, y: .58, masked: false },
    { x: .585, y: .63, masked: true },
    { x: .68, y: .68, masked: true },
    { x: .75, y: .72, masked: false },
  ],
};

const storageKey = "christmas-bangkok-mockup-wishes-v1";
const stage = byId("stage");
const world = byId("world");
const scene = byId("scene");
const draft = byId("wish-text");
const dialog = byId("wish-dialog");
const anchorLayer = byId("anchors");
const activityDrawer = byId("activity-drawer");
const choiceList = byId("choices");

let mode = "scene";
let selectedOrnament = catalog[0].id;
let selectedAnchor = null;
let wishes = readWishes();
let noticeTimeout;
const mobileLayout = matchMedia("(max-width: 760px)");

function readWishes() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(saved) ? saved.filter((entry) =>
      entry && typeof entry.text === "string"
      && Number.isInteger(entry.anchor)
      && entry.anchor >= 0 && entry.anchor < sceneConfig.anchorPoints.length
      && catalog.some((ornament) => ornament.id === entry.ornament)) : [];
  } catch {
    return [];
  }
}

function ornamentArt(id, masked = false) {
  const art = document.createElement("span");
  art.classList.add("ornament-art", id);
  art.classList.toggle("branch-occlusion", masked);
  art.setAttribute("aria-hidden", "true");
  return art;
}

function setGeometry() {
  if (!scene.naturalWidth || !stage.clientWidth) return;
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const masterWidth = scene.naturalWidth;
  const masterHeight = scene.naturalHeight;
  world.style.width = masterWidth + "px";
  world.style.height = masterHeight + "px";
  const portrait = masterWidth < masterHeight;
  world.style.setProperty("--ornament-size", Math.round(masterHeight * (portrait ? .061 : .098)) + "px");
  for (const [index, button] of [...anchorLayer.children].entries()) {
    const point = sceneConfig.anchorPoints[index];
    const [x, y] = portrait ? sceneConfig.portraitAnchorPoints[index] : [point.x, point.y];
    button.style.setProperty("--x", x * 100 + "%");
    button.style.setProperty("--y", y * 100 + "%");
  }

  const editing = mode === "decorate";
  const drawerOpen = editing && activityDrawer.open;
  const mobile = mobileLayout.matches;
  const availableWidth = drawerOpen && !mobile ? width - activityDrawer.offsetWidth : width;
  const availableHeight = drawerOpen && mobile ? height - activityDrawer.offsetHeight : height;
  const targetX = availableWidth * (drawerOpen && !mobile ? .68 : .5);
  const targetY = availableHeight * (drawerOpen ? (mobile ? .60 : .57) : .52);
  const treeCenter = portrait ? sceneConfig.portraitTreeCenter : sceneConfig.treeCenter;
  const focus = editing ? treeCenter : { x: .47, y: portrait ? .56 : .5 };
  const cover = Math.max(width / masterWidth, height / masterHeight);
  const scale = editing ? Math.max(
    cover * 1.17,
    (width - targetX) / (masterWidth * (1 - focus.x)),
    (height - targetY) / (masterHeight * (1 - focus.y)),
  ) : cover;
  const left = Math.max(width - masterWidth * scale, Math.min(0, targetX - focus.x * masterWidth * scale));
  const top = Math.max(height - masterHeight * scale, Math.min(0, targetY - focus.y * masterHeight * scale));
  const wasPositioned = Boolean(world.style.transform);
  world.style.transform = `translate(${left}px,${top}px) scale(${scale})`;
  if (!wasPositioned) requestAnimationFrame(() => world.classList.add("is-positioned"));
}

function setMode(next) {
  mode = next;
  const editing = mode === "decorate";
  const community = mode === "community";
  byId("experience").dataset.mode = mode;
  byId("panel").scrollTop = 0;
  if (editing || community) activityDrawer.open = true;
  stage.classList.toggle("in-editor", editing);
  byId("story").hidden = editing;
  byId("back-scene").hidden = !editing;
  byId("decorate").hidden = !editing;
  byId("community").hidden = !community;
  byId("welcome").hidden = editing || community;
  byId("activity-tab").setAttribute("aria-pressed", String(!community));
  byId("community-tab").setAttribute("aria-pressed", String(community));
  drawAnchors();
  setGeometry();
  renderForm();
}

function buildChoices() {
  for (const ornament of catalog) {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "choice";
    choice.dataset.ornament = ornament.id;
    choice.append(ornamentArt(ornament.id), document.createTextNode(ornament.label));
    choice.addEventListener("click", () => {
      selectedOrnament = ornament.id;
      renderForm();
      drawAnchors();
    });
    choiceList.append(choice);
  }
}

function buildAnchors() {
  sceneConfig.anchorPoints.forEach((_, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "anchor";
    button.addEventListener("click", () => {
      if (mode === "decorate") {
        selectedAnchor = index;
        drawAnchors();
        renderForm();
      } else {
        const wish = wishes.findLast((item) => item.anchor === index);
        if (wish) openWish(wish);
      }
    });
    anchorLayer.append(button);
  });
}

function drawAnchors() {
  const editing = mode === "decorate";
  for (const [index, button] of [...anchorLayer.children].entries()) {
    const wish = wishes.findLast((item) => item.anchor === index);
    const point = sceneConfig.anchorPoints[index];
    const selected = editing && selectedAnchor === index;
    const show = editing || Boolean(wish);
    button.setAttribute("aria-hidden", String(!show));
    button.tabIndex = show ? 0 : -1;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-label", editing ? "เลือกกิ่ง " + (index + 1) : "อ่านคำอวยพร กิ่ง " + (index + 1));
    if (editing) button.setAttribute("aria-pressed", String(selected));
    else button.removeAttribute("aria-pressed");
    const decoration = !selected && !wish && festiveOrnaments[index];
    button.classList.toggle("has-decoration", Boolean(decoration));
    const art = selected ? selectedOrnament : wish?.ornament ?? decoration;
    button.replaceChildren(...(art ? [ornamentArt(art, point.masked && !selected)] : []));
  }
}

function renderForm() {
  for (const item of choiceList.children) {
    item.setAttribute("aria-pressed", String(item.dataset.ornament === selectedOrnament));
  }
  byId("position-status").textContent = selectedAnchor === null
    ? "เลือกจุดแขวนบนกิ่งไม้ในภาพ"
    : "เลือกกิ่งที่ " + (selectedAnchor + 1) + " แล้ว";
  byId("character-count").textContent = draft.value.length + "/140";
  byId("hang").disabled = selectedAnchor === null || !draft.value.trim();
}

function renderWishes() {
  const list = byId("wish-list");
  byId("wish-count").textContent = wishes.length;
  byId("sheet-wish-count").textContent = wishes.length;
  byId("empty-wishes").hidden = wishes.length > 0;
  list.replaceChildren();
  for (const wish of [...wishes].reverse()) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = wish.text;
    button.addEventListener("click", () => openWish(wish));
    item.append(button);
    list.append(item);
  }
}

function openWish(wish) {
  byId("wish-message").textContent = wish.text;
  dialog.showModal();
}

function notify(message) {
  const notice = byId("notice");
  clearTimeout(noticeTimeout);
  notice.textContent = message;
  notice.hidden = false;
  noticeTimeout = setTimeout(() => { notice.hidden = true; }, 3400);
}

byId("decorate").addEventListener("submit", (event) => {
  event.preventDefault();
  const text = draft.value.trim();
  if (selectedAnchor === null || !text) return;
  wishes.push({ anchor: selectedAnchor, ornament: selectedOrnament, text });
  let stored = true;
  try {
    localStorage.setItem(storageKey, JSON.stringify(wishes));
  } catch {
    stored = false;
  }
  draft.value = "";
  selectedAnchor = null;
  renderWishes();
  setMode("scene");
  byId(mobileLayout.matches && activityDrawer.open ? "panel-decorate" : "hero-decorate").focus({ preventScroll: true });
  notify(stored ? "แขวนคำอวยพรแล้ว" : "แขวนแล้วในหน้านี้ เบราว์เซอร์ไม่พร้อมบันทึกเมื่อปิดหน้า");
});

function startDecorating() {
  setMode("decorate");
  byId("back-scene").focus({ preventScroll: true });
}

for (const id of ["hero-decorate", "panel-decorate", "community-decorate"]) {
  byId(id).addEventListener("click", startDecorating);
}
byId("activity-tab").addEventListener("click", () => {
  if (mode === "community") setMode("scene");
});
byId("community-tab").addEventListener("click", () => setMode("community"));
byId("sheet-read-wishes").addEventListener("click", () => {
  setMode("community");
  byId("community-tab").focus({ preventScroll: true });
});

const panelToggle = byId("panel-toggle");
let gesture = null;
let suppressGestureClick = false;

activityDrawer.addEventListener("toggle", setGeometry);

panelToggle.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  const vertical = mobileLayout.matches;
  gesture = { id: event.pointerId, vertical, start: vertical ? event.clientY : event.clientX };
  suppressGestureClick = false;
});

window.addEventListener("pointerup", (event) => {
  if (gesture?.id !== event.pointerId) return;
  const position = gesture.vertical ? event.clientY : event.clientX;
  const distance = position - gesture.start;
  gesture = null;
  if (Math.abs(distance) < 28) return;
  suppressGestureClick = true;
  activityDrawer.open = distance < 0;
});

window.addEventListener("pointercancel", (event) => {
  if (gesture?.id === event.pointerId) gesture = null;
});

panelToggle.addEventListener("click", (event) => {
  if (suppressGestureClick && event.detail > 0) event.preventDefault();
  suppressGestureClick = false;
});
byId("back-scene").addEventListener("click", () => {
  setMode("scene");
  byId(mobileLayout.matches && activityDrawer.open ? "panel-decorate" : "hero-decorate").focus({ preventScroll: true });
});
byId("close-wish").addEventListener("click", () => dialog.close());
draft.addEventListener("input", renderForm);
scene.addEventListener("load", setGeometry);
mobileLayout.addEventListener("change", setGeometry);
new ResizeObserver(setGeometry).observe(stage);

buildChoices();
buildAnchors();
renderWishes();
setMode("scene");

function startSnow() {
  const snow = byId("snow");
  const toggle = byId("snow-toggle");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const flakes = document.createDocumentFragment();
  for (let index = 0; index < 84; index++) {
    const close = index % 4 === 0;
    const flake = document.createElement("span");
    const duration = close ? 6 + Math.random() * 4 : 10 + Math.random() * 8;
    const progress = ((index * .61803398875) % 1);
    const direction = index % 2 === 0 ? 1 : -1;
    flake.className = "snow-flake";
    flake.style.setProperty("--x", `${3 + Math.random() * 94}%`);
    flake.style.setProperty("--size", `${close ? 3.3 + Math.random() * 2.5 : 1.8 + Math.random() * 1.65}px`);
    flake.style.setProperty("--alpha", close ? .74 + Math.random() * .21 : .49 + Math.random() * .3);
    flake.style.setProperty("--duration", `${duration}s`);
    flake.style.setProperty("--delay", `${-progress * duration}s`);
    flake.style.setProperty("--sway", `${direction * (10 + Math.random() * 18)}px`);
    flake.style.setProperty("--drift", `${direction * (-12 + Math.random() * 20)}px`);
    flake.style.setProperty("--end", `${direction * (22 + Math.random() * 36)}px`);
    flakes.append(flake);
  }
  snow.append(flakes);

  let visible = false;
  let preference;
  function updatePlayback() {
    const enabled = preference ?? !reducedMotion.matches;
    snow.hidden = !enabled;
    snow.classList.toggle("is-playing", enabled && visible && !document.hidden);
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.title = enabled ? "ปิดหิมะ" : "เปิดหิมะ";
  }

  toggle.addEventListener("click", () => {
    preference = snow.hidden;
    updatePlayback();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  }).observe(stage);
  reducedMotion.addEventListener("change", updatePlayback);
  document.addEventListener("visibilitychange", updatePlayback);
  updatePlayback();
  toggle.hidden = false;
}

startSnow();

if (window.name === "festival-scene" && window.parent !== window) {
  document.body.classList.add("embedded");
  const routes = { scene: "scene", decorate: "tree", community: "wishes" };
  const postRoute = (route) => window.parent.postMessage({ type: "festival:route", route }, "*");
  const current = document.querySelector(".scene-tools .location");
  const locationButton = document.createElement("button");
  locationButton.type = "button";
  locationButton.className = current.className;
  locationButton.textContent = "กรุงเทพมหานคร";
  locationButton.setAttribute("aria-label", "เปลี่ยนสถานที่");
  locationButton.addEventListener("click", () => postRoute("map"));
  current.replaceWith(locationButton);
  document.querySelectorAll(".sheet-activities li").forEach((item, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.append(...item.childNodes);
    button.addEventListener("click", () => postRoute(["gift", "letter", "fireworks"][index]));
    item.append(button);
  });
  document.querySelector(".sheet-activities").setAttribute("aria-label", "กิจกรรมเทศกาล");

  window.addEventListener("message", ({ source, data }) => {
    if (source === window.parent && data?.type === "festival:scene-mode" && Object.hasOwn(routes, data.mode)) {
      if (mode !== data.mode) setMode(data.mode);
      if (data.mode === "scene") activityDrawer.open = false;
    }
  });
  for (const id of ["hero-decorate", "panel-decorate", "community-decorate"]) {
    byId(id).addEventListener("click", () => postRoute(routes.decorate));
  }
  for (const id of ["community-tab", "sheet-read-wishes"]) {
    byId(id).addEventListener("click", () => postRoute(routes.community));
  }
  byId("back-scene").addEventListener("click", () => postRoute(routes.scene));
  byId("activity-tab").addEventListener("click", () => {
    if (mode === "scene") postRoute(routes.scene);
  });
  byId("decorate").addEventListener("submit", () => {
    if (mode === "scene") postRoute(routes.scene);
  });
}
