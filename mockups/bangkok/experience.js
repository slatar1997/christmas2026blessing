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
  treeCenter: { x: .666, y: .51 },
  portraitTreeCenter: { x: .623, y: .49 },
  portraitAnchorPoints: [
    [.584, .311], [.664, .357], [.541, .413], [.625, .462],
    [.730, .480], [.511, .537], [.646, .605], [.743, .648],
    [.627, .269], [.609, .384], [.580, .484], [.685, .526],
    [.459, .598], [.556, .624], [.743, .569], [.740, .411],
  ],
  anchorPoints: [
    { x: .640, y: .267, masked: true },
    { x: .700, y: .350, masked: false },
    { x: .593, y: .417, masked: false },
    { x: .654, y: .509, masked: true },
    { x: .751, y: .557, masked: false },
    { x: .554, y: .631, masked: true },
    { x: .675, y: .724, masked: true },
    { x: .751, y: .785, masked: false },
    { x: .672, y: .184, masked: true },
    { x: .647, y: .361, masked: false },
    { x: .568, y: .506, masked: true },
    { x: .724, y: .459, masked: false },
    { x: .558, y: .780, masked: false },
    { x: .615, y: .690, masked: true },
    { x: .811, y: .650, masked: false },
    { x: .751, y: .372, masked: true },
  ],
  lightPoints: {
    landscape: [
      [.658, .150], [.695, .201], [.632, .240], [.724, .303], [.650, .314], [.594, .372],
      [.681, .403], [.749, .431], [.567, .475], [.717, .490], [.618, .495], [.787, .548],
      [.533, .578], [.646, .574], [.738, .600], [.600, .645], [.675, .669], [.812, .708],
      [.553, .736], [.742, .761], [.626, .813], [.779, .826], [.713, .259], [.601, .414],
      [.760, .480], [.541, .665], [.714, .683], [.573, .795], [.832, .804], [.675, .844],
    ],
    portrait: [
      [.629, .275], [.602, .307], [.675, .336], [.560, .363], [.635, .367], [.712, .400],
      [.539, .424], [.661, .441], [.769, .457], [.507, .485], [.605, .496], [.730, .518],
      [.554, .544], [.791, .569], [.632, .574], [.483, .604], [.699, .611], [.802, .637],
      [.542, .664], [.649, .679], [.740, .685], [.801, .711], [.644, .323], [.580, .407],
      [.708, .457], [.512, .541], [.685, .553], [.597, .618], [.770, .658], [.625, .719],
    ],
  },
};

const storageKey = "christmas-bangkok-mockup-wishes-v1";
const stage = byId("stage");
const world = byId("world");
const scene = byId("scene");
const draft = byId("wish-text");
const dialog = byId("wish-dialog");
const anchorLayer = byId("anchors");
const treeLights = byId("tree-lights");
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

function positionTreeLights(portrait) {
  const crop = portrait ? "portrait" : "landscape";
  if (treeLights.dataset.crop === crop) return;

  const bulbs = sceneConfig.lightPoints[crop].map(([x, y], index) => {
    const bulb = document.createElement("span");
    bulb.className = "tree-light";
    bulb.style.setProperty("--x", `${x * 100}%`);
    bulb.style.setProperty("--y", `${y * 100}%`);
    bulb.style.setProperty("--glow-duration", `${4 + (index % 7) * .53}s`);
    bulb.style.setProperty("--glow-delay", `${-(index % 9) * .67}s`);
    bulb.style.setProperty("--spark-drift", `${index % 8 < 4 ? -24 : 21}px`);
    return bulb;
  });
  treeLights.replaceChildren(...bulbs);
  treeLights.dataset.crop = crop;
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
  positionTreeLights(portrait);
  world.style.setProperty("--ornament-size", Math.round(masterHeight * (portrait ? .055 : .081)) + "px");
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
  const targetY = availableHeight * (drawerOpen ? (mobile ? .60 : .55) : .52);
  const treeCenter = portrait ? sceneConfig.portraitTreeCenter : sceneConfig.treeCenter;
  const focus = editing ? treeCenter : { x: portrait ? .51 : .47, y: portrait ? .56 : .5 };
  const cover = Math.max(width / masterWidth, height / masterHeight);
  const scale = editing ? Math.max(
    cover * 1.17,
    (width - targetX) / (masterWidth * (1 - focus.x)),
    (height - targetY) / (masterHeight * (1 - focus.y)),
  ) : cover;
  const left = Math.max(width - masterWidth * scale, Math.min(0, targetX - focus.x * masterWidth * scale));
  const top = Math.max(height - masterHeight * scale, Math.min(0, targetY - focus.y * masterHeight * scale));
  const wasPositioned = Boolean(world.style.transform);
  world.style.setProperty("--anchor-hit-size", `${34 / scale}px`);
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
    ? `เลือกจุดแขวนบนกิ่งไม้ได้ ${sceneConfig.anchorPoints.length} จุด`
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
    button.append(document.createTextNode(wish.text));
    if (wish.sender) {
      const author = document.createElement("small");
      author.className = "wish-author";
      author.textContent = `จาก ${wish.sender}`;
      button.append(author);
    }
    button.addEventListener("click", () => openWish(wish));
    item.append(button);
    list.append(item);
  }
}

function openWish(wish) {
  const senderDisplay = byId("wish-sender-display");
  senderDisplay.textContent = wish.sender ? `จาก ${wish.sender}` : "";
  senderDisplay.hidden = !wish.sender;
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
  const sender = byId("wish-sender").value.trim();
  wishes.push({ anchor: selectedAnchor, ornament: selectedOrnament, text, ...(sender ? { sender } : {}) });
  let stored = true;
  try {
    localStorage.setItem(storageKey, JSON.stringify(wishes));
  } catch {
    stored = false;
  }
  draft.value = "";
  byId("wish-sender").value = "";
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

function startSceneEffects() {
  const snow = byId("snow");
  const snowToggle = byId("snow-toggle");
  const lightsToggle = byId("lights-toggle");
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
  let snowPreference;
  let lightsEnabled = true;
  function updatePlayback() {
    const playing = visible && !document.hidden;
    const snowEnabled = snowPreference ?? !reducedMotion.matches;
    snow.hidden = !snowEnabled;
    snow.classList.toggle("is-playing", snowEnabled && playing);
    snowToggle.setAttribute("aria-pressed", String(snowEnabled));
    snowToggle.title = snowEnabled ? "ปิดหิมะ" : "เปิดหิมะ";

    treeLights.hidden = !lightsEnabled;
    treeLights.classList.toggle("is-playing", lightsEnabled && playing && !reducedMotion.matches);
    lightsToggle.setAttribute("aria-pressed", String(lightsEnabled));
    lightsToggle.title = lightsEnabled ? "ปิดไฟประดับ" : "เปิดไฟประดับ";
  }

  snowToggle.addEventListener("click", () => {
    snowPreference = snow.hidden;
    updatePlayback();
  });
  lightsToggle.addEventListener("click", () => {
    lightsEnabled = !lightsEnabled;
    updatePlayback();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  }).observe(stage);
  reducedMotion.addEventListener("change", updatePlayback);
  document.addEventListener("visibilitychange", updatePlayback);
  updatePlayback();
  snowToggle.hidden = false;
  lightsToggle.hidden = false;
}

startSceneEffects();

if (window.name === "festival-scene" && window.parent !== window) {
  document.body.classList.add("embedded");
  const routes = { scene: "scene", decorate: "tree", community: "wishes" };
  const postRoute = (route) => window.parent.postMessage({ type: "festival:route", route }, "*");
  const current = document.querySelector(".scene-tools .location");
  const locationButton = document.createElement("button");
  locationButton.type = "button";
  locationButton.className = current.className;
  locationButton.append(...current.childNodes);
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
