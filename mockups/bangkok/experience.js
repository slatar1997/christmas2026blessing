const byId = (id) => document.getElementById(id);

const catalog = [
  { id: "cranberry", label: "ลูกแก้วแดง" },
  { id: "starlight", label: "ดาวทอง" },
  { id: "evergreen", label: "แก้วเขียว" },
  { id: "bell", label: "กระดิ่ง" },
];

const sceneConfig = {
  locationId: "bangkok",
  treeCenter: { x: .655, y: .51 },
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
const choiceList = byId("choices");

let mode = "scene";
let selectedOrnament = catalog[0].id;
let selectedAnchor = null;
let panelVisible = true;
let wishes = readWishes();
let noticeTimeout;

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
  world.style.setProperty("--ornament-size", Math.round(masterHeight * .098) + "px");

  const cover = Math.max(width / masterWidth, height / masterHeight);
  const editScale = Math.max(cover, height / (masterHeight * .76), width / (masterWidth * .78));
  const scale = mode === "decorate" ? editScale : cover;
  const focus = mode === "decorate" ? sceneConfig.treeCenter : { x: .525, y: .5 };
  const left = Math.max(width - masterWidth * scale, Math.min(0, width * .5 - focus.x * masterWidth * scale));
  const top = Math.max(height - masterHeight * scale, Math.min(0, height * .5 - focus.y * masterHeight * scale));
  world.style.transform = "translate(" + left + "px," + top + "px) scale(" + scale + ")";
}

function setPanel(visible) {
  panelVisible = visible;
  byId("panel").hidden = !visible;
  byId("experience").classList.toggle("panel-hidden", !visible);
  byId("panel-toggle").setAttribute("aria-expanded", String(visible));
  byId("panel-toggle").textContent = visible ? "ซ่อนแถบ" : "แสดงแถบ";
}

function setMode(next) {
  mode = next;
  const editing = mode === "decorate";
  const community = mode === "community";
  if (editing || community) setPanel(true);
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
  sceneConfig.anchorPoints.forEach((point, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "anchor";
    button.style.setProperty("--x", point.x * 100 + "%");
    button.style.setProperty("--y", point.y * 100 + "%");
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
    const art = selected ? selectedOrnament : wish?.ornament;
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
  byId("hero-decorate").focus({ preventScroll: true });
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
byId("panel-toggle").addEventListener("click", () => setPanel(!panelVisible));
byId("back-scene").addEventListener("click", () => {
  setMode("scene");
  byId("hero-decorate").focus({ preventScroll: true });
});
byId("close-wish").addEventListener("click", () => dialog.close());
draft.addEventListener("input", renderForm);
scene.addEventListener("load", setGeometry);
new ResizeObserver(setGeometry).observe(stage);

buildChoices();
buildAnchors();
renderWishes();
setMode("scene");
