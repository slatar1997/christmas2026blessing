const byId = (id) => document.getElementById(id);
const form = byId("gift-form");
const gift = byId("gift");
const songPlayer = byId("song-player");
const dialog = byId("fireworks");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const steps = [...form.querySelectorAll(".step")];
const stepLabels = ["เลือกของข้างใน", "ดูตัวอย่าง", "สร้างลิงก์ตัวอย่าง"];
const thaiDate = new Intl.DateTimeFormat("th-TH-u-ca-gregory", { dateStyle: "long", timeZone: "Asia/Bangkok" });
let step = 0;
let photoUrl = "";
let packageData;
let simulatedReady = false;
let state = "ready";
let cueTimer;
let openingTimer;
const embedded = window.name === "festival-gift" && window.parent !== window;
if (embedded) document.body.classList.add("embedded");
let embeddedReceiver = false;
const isReceiving = () => embedded ? embeddedReceiver : location.hash === "#receive";

function setPlaceTitle(placeName) {
  const target = byId("scene-place");
  if (!target || !placeName) return;
  target.textContent = /^in\s+/i.test(placeName) ? placeName : `in ${placeName}`;
}

const initialPlace = new URLSearchParams(location.search).get("place");
if (initialPlace) setPlaceTitle(initialPlace);
window.addEventListener("message", ({ source, data }) => {
  if (source === window.parent && data?.type === "festival:place" && typeof data.place === "string") {
    setPlaceTitle(data.place);
  }
});

const fieldValue = (id) => byId(id).value.trim();
const radioValue = (name) => new FormData(form).get(name);
const fullDate = (day) => thaiDate.format(new Date(day + "T12:00:00+07:00"));

function showError(id, message = "") {
  byId(id).textContent = message;
  byId(id).hidden = !message;
}

function setStep(next, focus = true) {
  step = next;
  document.querySelectorAll(".steps li").forEach((item, index) => {
    if (index === step) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  steps.forEach((item, index) => { item.hidden = index !== step; });
  byId("back").hidden = step === 0;
  byId("next").textContent = stepLabels[step];
  byId("share").hidden = true;
  songPlayer.pause();
  if (step === 2) renderReview();
  if (focus) steps[step].querySelector("h2").focus();
}

function validateSong() {
  const value = fieldValue("song");
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {}
  showError("song-error", "ใส่ลิงก์ที่ขึ้นต้นด้วย https:// หรือ http://");
  return null;
}

function musicFile(url) {
  return Boolean(url) && /\.(mp3|ogg|wav|m4a|aac|opus|flac|webm)$/i.test(new URL(url).pathname);
}

function draft() {
  return {
    name: fieldValue("sky-name"), wish: fieldValue("wish"), song: validateSong(),
    photo: photoUrl, letter: byId("letter").checked, globe: byId("globe").checked,
    day: radioValue("release") === "scheduled" ? byId("open-day").value : "",
  };
}

function renderReview() {
  const item = draft();
  const attachments = [item.photo && "รูป", item.song && "เพลง", item.letter && "จดหมายซานต้า", item.globe && "ลูกแก้วหิมะ"].filter(Boolean);
  const list = byId("review-data");
  list.replaceChildren();
  for (const [label, value] of [["ชื่อบนฟ้า", item.name], ["คำอวยพร", item.wish], ["ของที่แนบ", attachments.join(" · ")]]) {
    if (!value) continue;
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    list.append(term, description);
  }
  byId("preview-fireworks").hidden = !item.name && !item.wish;
}

function updateGift() {
  for (const name of ["shape", "paper", "ribbon"]) gift.dataset[name] = radioValue(name);
}

form.addEventListener("change", (event) => {
  if (event.target.name === "release") {
    byId("day-field").hidden = radioValue("release") === "instant";
    showError("day-error");
  }
  if (["shape", "paper", "ribbon"].includes(event.target.name)) updateGift();
});
form.addEventListener("input", (event) => {
  byId("share").hidden = true;
  if (event.target === byId("song")) {
    showError("song-error");
    songPlayer.pause();
    songPlayer.removeAttribute("src");
    songPlayer.hidden = true;
  }
  if (event.target === byId("open-day")) showError("day-error");
});

byId("photo").addEventListener("change", (event) => {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = "";
  const file = event.target.files[0];
  const rejected = file && !file.type.startsWith("image/");
  showError("photo-error", rejected ? "กรุณาเลือกไฟล์รูปภาพ" : "");
  if (rejected) event.target.value = "";
  else if (file) photoUrl = URL.createObjectURL(file);
});

byId("play-song").addEventListener("click", () => {
  showError("song-error");
  const url = validateSong();
  if (url === null) return;
  if (!musicFile(url)) {
    showError("song-error", "ลองใช้ลิงก์ไฟล์เสียงโดยตรง เช่น MP3");
    return;
  }
  songPlayer.src = url;
  songPlayer.hidden = false;
  songPlayer.play().catch(() => showError("song-error", "เล่นเพลงไม่ได้ ลองลิงก์อื่นหรือทำขั้นตอนต่อได้"));
});

byId("back").addEventListener("click", () => setStep(step - 1));
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (step === 1 && validateSong() === null) {
    byId("song").focus();
    return;
  }
  if (step < 2) {
    setStep(step + 1);
    return;
  }
  if (radioValue("release") === "scheduled" && (!byId("open-day").value || !byId("open-day").validity.valid)) {
    showError("day-error", "เลือกวันที่เปิดได้ถึง 1 มกราคม 2027");
    byId("open-day").focus();
    return;
  }
  packageData = draft();
  simulatedReady = false;
  byId("copy-status").textContent = "";
  byId("share").hidden = false;
  byId("share").querySelector("a").focus();
});

byId("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(new URL("#receive", location.href).href);
    byId("copy-status").textContent = "คัดลอกแล้ว";
  } catch {
    byId("copy-status").textContent = "คัดลอกไม่ได้ กดดูฝั่งผู้รับเพื่อทดสอบต่อ";
  }
});

function showFireworks(item, preview = false) {
  const cues = [["Happy New Year", "greeting"]];
  if (item.name) cues.push([item.name, "name"]);
  if (item.wish) cues.push([item.wish, "wish"]);
  const headline = byId("fireworks-message");
  byId("skip-fireworks").textContent = preview ? "กลับหน้าดูตัวอย่าง" : "ข้ามไปดูของข้างใน";
  dialog.showModal();
  return new Promise((resolve) => {
    let index = 0;
    function nextCue() {
      if (index === cues.length) {
        dialog.close();
        return;
      }
      const [text, tone] = cues[index++];
      headline.textContent = text;
      headline.dataset.tone = tone;
      const sparks = dialog.querySelector(".sparks");
      sparks.replaceChildren();
      if (!reducedMotion.matches) {
        const sparkColor = tone === "name" ? "#ff91b3" : "#ffc775";
        for (let i = 0; i < 24; i++) {
          const spark = document.createElement("i");
          spark.style.setProperty("--angle", i * 15 + "deg");
          spark.style.setProperty("--distance", 54 + i % 4 * 18 + "px");
          spark.style.setProperty("--spark-color", sparkColor);
          sparks.append(spark);
        }
      }
      cueTimer = setTimeout(nextCue, 1400);
    }
    dialog.addEventListener("close", () => {
      clearTimeout(cueTimer);
      resolve();
    }, { once: true });
    nextCue();
  });
}

byId("skip-fireworks").addEventListener("click", () => dialog.close());
byId("preview-fireworks").addEventListener("click", () => showFireworks(draft(), true));
byId("replay").addEventListener("click", () => showFireworks(packageData));

function renderReceiver() {
  const locked = state === "locked";
  byId("open-gift").hidden = locked || state === "opened" || !packageData;
  byId("open-gift").disabled = state === "opening";
  byId("contents").hidden = state !== "opened";
  byId("simulation").hidden = !locked;
  byId("receive-status").textContent = !packageData ? "สร้างกล่องในเดโม่นี้เพื่อทดสอบหน้าผู้รับ"
    : locked ? "เปิดได้วันที่ " + fullDate(packageData.day) + " ตามเวลาไทย"
    : state === "opening" ? "กำลังเปิด…" : state === "opened" ? "" : "เปิดกล่องเพื่อดูของข้างใน";
}

function showContents(item) {
  byId("received-name").textContent = item.name;
  byId("received-wish").textContent = item.wish;
  byId("received-name").hidden = !item.name;
  byId("received-wish").hidden = !item.wish;
  if (item.photo) byId("received-photo").src = item.photo;
  byId("received-photo").hidden = !item.photo;
  const hasPlayer = musicFile(item.song);
  if (hasPlayer) byId("received-song").src = item.song;
  else byId("received-song").removeAttribute("src");
  byId("received-song").hidden = !hasPlayer;
  byId("received-link").hidden = !item.song || hasPlayer;
  if (item.song && !hasPlayer) byId("received-link").href = item.song;
  byId("received-letter").hidden = !item.letter;
  byId("received-globe").hidden = !item.globe;
  byId("replay").hidden = !item.name && !item.wish;
}

byId("simulate-ready").addEventListener("click", () => {
  simulatedReady = true;
  state = "ready";
  renderReceiver();
  byId("open-gift").focus();
});
byId("open-gift").addEventListener("click", () => {
  state = "opening";
  gift.classList.add("is-opening");
  renderReceiver();
  openingTimer = setTimeout(async () => {
    gift.classList.replace("is-opening", "is-open");
    if (packageData.name || packageData.wish) await showFireworks(packageData);
    if (!isReceiving()) return;
    showContents(packageData);
    state = "opened";
    renderReceiver();
    byId("contents-title").focus();
  }, reducedMotion.matches ? 120 : 800);
});

function route(focus = true) {
  const receiving = isReceiving();
  clearTimeout(openingTimer);
  if (dialog.open) dialog.close();
  byId("received-song").pause();
  gift.classList.remove("is-open", "is-opening");
  byId("creator").hidden = receiving;
  byId("receiver").hidden = !receiving;
  byId("stage-note").textContent = receiving ? "กล่องที่ได้รับ" : "ตัวอย่างกล่อง";
  if (receiving) {
    state = packageData?.day && !simulatedReady ? "locked" : "ready";
    renderReceiver();
    if (focus) byId("receiver-title").focus();
  } else if (focus) {
    steps[step].querySelector("h2").focus();
  }
}
if (embedded) {
  for (const anchor of document.querySelectorAll('a[href="#receive"], a[href="#create"]')) {
    anchor.addEventListener("click", (event) => {
      event.preventDefault();
      embeddedReceiver = anchor.getAttribute("href") === "#receive";
      route();
    });
  }
} else {
  window.addEventListener("hashchange", () => route());
}
setStep(0, false);
updateGift();
route(false);
