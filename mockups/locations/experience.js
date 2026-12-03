const byId = (id) => document.getElementById(id);
const mapPanel = byId("map-panel");
const canvas = byId("map");
const pins = byId("pins");
const preview = byId("preview");
const previewImage = byId("preview-image");
const search = byId("query");
const go = byId("go");
const bangkok = provinces.find(([id]) => id === "bangkok");
const thaiOrder = new Intl.Collator("th");
const scopes = {
  thai: [bangkok, ...provinces.filter((place) => place !== bangkok).sort((a, b) => thaiOrder.compare(a[1], b[1]))],
  world: countries,
};
const defaultBounds = { thai: [96.5, 106.5, 5, 21], world: [-180, 180, -60, 83] };
let scope = "thai";
let view = "map";
let selected = null;
let selectedFrom = null;
let bounds = defaultBounds.thai;
let mapLoad;

const normalize = (value) => value.toLowerCase().normalize("NFC").replace(/[\s._’'-]+/g, "");
const getMatches = () => {
  const query = normalize(search.value);
  return scopes[scope].filter(([id, th, en, , , landmark]) =>
    [th, en, landmark, ...(id === "bangkok" ? ["กรุงเทพ", "Wat Arun"] : [])]
      .some((name) => normalize(name).includes(query)));
};

function select(place, source) {
  selected = place;
  selectedFrom = source;
  render();
  preview.focus({ preventScroll: true });
}

function closePreview() {
  const source = selectedFrom;
  const id = selected?.[0];
  selected = null;
  selectedFrom = null;
  render();
  const controls = source === "map" ? pins : byId("places");
  const previous = controls.querySelector(`[data-place="${CSS.escape(id ?? "")}"]`);
  (previous ?? search).focus({ preventScroll: true });
}

function renderPreview() {
  const [id, th, en, , , landmark] = selected ?? [];
  const ready = id === "bangkok";
  preview.hidden = !selected;
  byId("place-name").textContent = th ?? "";
  byId("place-detail").textContent = ready
    ? "วัดอรุณราชวราราม · ต้นคริสต์มาสริมเจ้าพระยา"
    : selected ? [landmark || en, "ฉากยังไม่เปิดในต้นแบบ"].join(" · ") : "";
  if (ready && !previewImage.hasAttribute("src")) previewImage.src = previewImage.dataset.src;
  previewImage.hidden = !ready;
  go.hidden = !ready;
}

function renderList(matches) {
  byId("result-count").textContent = matches.length ? `พบ ${matches.length} สถานที่` : "ไม่พบสถานที่";
  const currentFocus = document.activeElement?.dataset.place;
  byId("places").replaceChildren(...matches.map((place) => {
    const [id, th, en, , , landmark] = place;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "place";
    button.dataset.place = id;
    button.setAttribute("aria-pressed", String(place === selected));
    const subtitle = document.createElement("small");
    subtitle.lang = "en";
    subtitle.textContent = scope === "world" ? landmark : en;
    button.append(th, subtitle);
    button.addEventListener("click", () => select(place, "list"));
    return button;
  }));
  if (currentFocus) byId("places").querySelector(`[data-place="${CSS.escape(currentFocus)}"]`)?.focus({preventScroll:true});
}

function loadBasemap() {
  if (typeof basemap !== "undefined") return Promise.resolve();
  if (!mapLoad) {
    const script = document.createElement("script");
    script.src = "basemap.js";
    byId("map-label").textContent = "กำลังโหลดแผนที่…";
    mapLoad = new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    }).then(drawMap, () => {
      script.remove();
      mapLoad = null;
      switchView("list", "เปิดแผนที่ไม่ได้ เลือกจากรายการหรือกดแผนที่เพื่อลองใหม่");
    });
  }
  return mapLoad;
}

function addPin(x, y, name, action, place = null) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "pin";
  button.style.left = x + "px";
  button.style.top = y + "px";
  button.setAttribute("aria-label", name);
  button.title = place ? name : "ซูมดูพื้นที่นี้";
  if (place) {
    button.dataset.place = place[0];
    button.setAttribute("aria-pressed", String(place === selected));
    if (place === bangkok) button.dataset.label = "กรุงเทพฯ";
  } else {
    button.classList.add("cluster");
  }
  button.addEventListener("click", action);
  pins.append(button);
}

function drawMap() {
  if (view !== "map" || typeof basemap === "undefined") return;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    switchView("list", "เปิดแผนที่ไม่ได้ เลือกจากรายการได้");
    return;
  }
  const { clientWidth: width, clientHeight: height } = mapPanel;
  if (!width || !height) return;
  const styles = getComputedStyle(canvas);
  const dpi = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * dpi;
  canvas.height = height * dpi;
  ctx.scale(dpi, dpi);
  const [west, east, south, north] = bounds;
  const mobile = matchMedia("(max-width: 760px)").matches;
  const top = mobile ? search.getBoundingClientRect().bottom + 20 : 88;
  const bottom = height - (mobile ? 92 : 70);
  const right = mobile ? width - 20 : byId("location-panel").getBoundingClientRect().left - 18;
  const left = 20;
  const visibleHeight = Math.max(100, bottom - top);
  const scale = Math.min((right - left) / (east - west), visibleHeight / (north - south));
  const project = (lon, lat) => [
    (left + right) / 2 + scale * (lon - (west + east) / 2),
    (top + bottom) / 2 - scale * (lat - (south + north) / 2),
  ];
  const land = styles.getPropertyValue("--map-land");
  const highlight = styles.getPropertyValue("--map-focus");
  ctx.strokeStyle = styles.getPropertyValue("--map-line");
  ctx.lineWidth = .75;
  for (const [index, ring] of basemap.entries()) {
    ctx.fillStyle = scope === "thai" && thailandRingIndices.includes(index) ? highlight : land;
    ctx.beginPath();
    ring.forEach(([lon, lat], index) => {
      const [x, y] = project(lon, lat);
      if (index) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  pins.replaceChildren();
  const groups = [];
  for (const place of getMatches()) {
    const [x, y] = project(place[3], place[4]);
    if (x < 22 || y < 75 || x > width - 22 || y > height - 22) continue;
    if (place === selected || place === bangkok) {
      addPin(x, y, place[1], () => select(place, "map"), place);
      continue;
    }
    const group = groups.find(([first]) => Math.hypot(first.x - x, first.y - y) < 44);
    const entry = { place, x, y };
    if (group) group.push(entry);
    else groups.push([entry]);
  }
  for (const group of groups) {
    const [{ place, x, y }] = group;
    if (group.length === 1) {
      addPin(x, y, place[1], () => select(place, "map"), place);
      continue;
    }
    const center = group.reduce(([lon, lat], item) => [
      lon + item.place[3] / group.length,
      lat + item.place[4] / group.length,
    ], [0, 0]);
    addPin(x, y, `ซูมดู ${group.length} สถานที่`, () => {
      const halfWidth = (east - west) / 4;
      const halfHeight = (north - south) / 4;
      bounds = [center[0] - halfWidth, center[0] + halfWidth, center[1] - halfHeight, center[1] + halfHeight];
      drawMap();
      byId("map-reset").focus({ preventScroll: true });
    });
  }
  byId("map-label").textContent = scope === "thai" ? "แผนที่ประเทศไทย" : "แผนที่โลก";
  byId("map-reset").hidden = bounds === defaultBounds[scope];
}

function render() {
  const matches = getMatches();
  byId("results").hidden = view === "map" && !search.value.trim();
  renderList(matches);
  renderPreview();
  drawMap();
}

function switchView(next, message) {
  view = next;
  document.querySelectorAll("[data-view]").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.view === next)));
  mapPanel.hidden = next !== "map";
  byId("picker").classList.toggle("list-mode", next === "list");
  render();
  if (next === "map") loadBasemap();
  byId("map-status").textContent = message ?? "";
}

document.querySelectorAll("[data-scope]").forEach((button) => {
  button.addEventListener("click", () => {
    scope = button.dataset.scope;
    bounds = defaultBounds[scope];
    selected = null;
    selectedFrom = null;
    search.value = "";
    document.querySelectorAll("[data-scope]").forEach((item) =>
      item.setAttribute("aria-pressed", String(item === button)));
    render();
  });
});

document.querySelectorAll("[data-view]").forEach((button) =>
  button.addEventListener("click", () => switchView(button.dataset.view)));
search.addEventListener("input", () => {
  bounds = defaultBounds[scope];
  if (!getMatches().includes(selected)) selected = null;
  render();
});
byId("close-preview").addEventListener("click", closePreview);
byId("map-reset").addEventListener("click", () => {
  bounds = defaultBounds[scope];
  drawMap();
});

const frame = byId("scene-frame");
function showRoute() {
  const inBangkok = location.hash === "#bangkok";
  byId("picker").hidden = inBangkok;
  byId("scene-page").hidden = !inBangkok;
  if (inBangkok) {
    if (!frame.hasAttribute("src") && !frame.hasAttribute("srcdoc")) {
      if (typeof bundledBangkok === "string") frame.srcdoc = bundledBangkok;
      else frame.src = "../bangkok/index.html";
    }
    byId("return").focus();
  } else {
    (go.hidden ? search : go).focus({ preventScroll: true });
  }
}

byId("return").addEventListener("click", () => {
  history.replaceState(null, "", location.pathname + location.search);
  switchView("map");
  showRoute();
});
if (window.name === "festival-map" && window.parent !== window) {
  go.addEventListener("click", (event) => {
    event.preventDefault();
    window.parent.postMessage({ type: "festival:open-bangkok" }, "*");
  });
}
window.addEventListener("hashchange", showRoute);
new ResizeObserver(drawMap).observe(mapPanel);
switchView("map");
if (location.hash === "#bangkok") showRoute();
