
document.addEventListener("DOMContentLoaded", function () {

const el = (id) => document.getElementById(id);
function showToast(emoji, title, msg){
  const toast = document.getElementById("toast");
  const e = document.getElementById("toastEmoji");
  const t = document.getElementById("toastTitle");
  const m = document.getElementById("toastMsg");

  if (!toast) return;

  e.textContent = emoji;
  t.textContent = title;
  m.textContent = msg;

  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

const toast = el("toast");
const toastEmoji = el("toastEmoji");
const toastTitle = el("toastTitle");
const toastMsg = el("toastMsg");


const needle = el("needle");


const textInput = el("textInput");
const analyzeBtn = el("analyzeBtn");
const clearBtn = el("clearBtn");
const count = el("count");

const badge = el("badge");
const conf = el("conf");
const statusEl = el("status");

const posFill = el("posFill");
const neuFill = el("neuFill");
const negFill = el("negFill");

;
const confettiCanvas = el("confetti");
const card = document.querySelector(".card");


const posVal = el("posVal");
const neuVal = el("neuVal");
const negVal = el("negVal");

const historyList = el("historyList");
const clearHistoryBtn = el("clearHistory");

const toggleTheme = el("toggleTheme");
const aboutBtn = el("aboutBtn");
const aboutModal = el("aboutModal");
const closeAbout = el("closeAbout");

// ---------- Theme ----------
const savedTheme = localStorage.getItem("theme");
if (savedTheme) document.documentElement.setAttribute("data-theme", savedTheme);

toggleTheme.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
});

// ---------- Modal ----------
aboutBtn.addEventListener("click", () => aboutModal.showModal());
closeAbout.addEventListener("click", () => aboutModal.close());

// ---------- Counter ----------
function updateCount() {
  count.textContent = String(textInput.value.length);
}
textInput.addEventListener("input", updateCount);
updateCount();

// ---------- History ----------
function loadHistory() {
  try { return JSON.parse(localStorage.getItem("sent_history") || "[]"); }
  catch { return []; }
}
function saveHistory(items) {
  localStorage.setItem("sent_history", JSON.stringify(items.slice(0, 6)));
}

function tagClass(label){
  if (label === "Positive") return "positive";
  if (label === "Negative") return "negative";
  return "neutral";
}

function escapeHtml(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

function renderHistory(){
  const items = loadHistory();
  historyList.innerHTML = "";
  if (!items.length) {
    historyList.innerHTML = `<div class="item"><div class="itemText">No history yet. Analyze something ✨</div></div>`;
    return;
  }
  items.forEach((it) => {
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div class="itemTop">
        <div class="itemTag ${tagClass(it.label)}">${it.label}</div>
        <div class="confidence">Conf: <b>${it.conf}%</b></div>
      </div>
      <div class="itemText">${escapeHtml(it.text)}</div>
    `;
    historyList.appendChild(div);
  });
}
renderHistory();

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem("sent_history");
  renderHistory();
});

// ---------- UI helpers ----------
function setLoading(isLoading){
  analyzeBtn.disabled = isLoading;
  analyzeBtn.innerHTML = isLoading ? "Analyzing…" : `<span class="btnIcon">⚡</span> Analyze`;
  statusEl.textContent = isLoading ? "Crunching sentiment…" : "Ready";
}

function setBadge(label){
  badge.textContent = label;
  badge.className = `badge ${tagClass(label)}`;
}
function fireConfetti(intensity = 90){
  const c = confettiCanvas;
  const ctx = c.getContext("2d");
  const dpr = window.devicePixelRatio || 1;

  c.width = Math.floor(window.innerWidth * dpr);
  c.height = Math.floor(window.innerHeight * dpr);
  c.style.width = window.innerWidth + "px";
  c.style.height = window.innerHeight + "px";
  ctx.scale(dpr, dpr);

  const pieces = [];
  const W = window.innerWidth;
  const H = window.innerHeight;

  for (let i=0; i<intensity; i++){
    pieces.push({
      x: Math.random()*W,
      y: -20 - Math.random()*H*0.2,
      r: 2 + Math.random()*4,
      vy: 2 + Math.random()*5,
      vx: -2 + Math.random()*4,
      rot: Math.random()*Math.PI,
      vr: -0.2 + Math.random()*0.4,
      life: 0,
      max: 60 + Math.random()*40
    });
  }

  let frame = 0;
  function tick(){
    frame++;
    ctx.clearRect(0,0,W,H);

    pieces.forEach(p => {
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.r, -p.r, p.r*2, p.r*2);
      ctx.restore();
    });

    // fade out end
    const alive = pieces.some(p => p.life < p.max && p.y < H + 40);
    if (alive && frame < 120) requestAnimationFrame(tick);
    else ctx.clearRect(0,0,W,H);
  }

  // don’t set colors; we’ll use current fillStyle default
  requestAnimationFrame(tick);
}

function setBars(pos, neu, neg){
  const p = Math.round(pos * 100);
  const n = Math.round(neu * 100);
  const g = Math.round(neg * 100);

  posFill.style.width = `${p}%`;
  neuFill.style.width = `${n}%`;
  negFill.style.width = `${g}%`;

  posVal.textContent = `${p}%`;
  neuVal.textContent = `${n}%`;
  negVal.textContent = `${g}%`;
}

// ---------- REAL API call to Flask ----------
async function analyze(){
  const text = textInput.value.trim();
  if (!text) {
    statusEl.textContent = "Type something first 🙂";
    return;
  }

  setLoading(true);

  try {
    const resp = await fetch("/api/sentiment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });

    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || "API error");

    setBadge(data.label);
    conf.textContent = `${data.confidence}%`;
    setBars(data.pos, data.neu, data.neg);
    // Badge pop animation// Emoji toast + effects based on sentiment
if (data.label === "Positive") {
  showToast("😄", "Positive vibe!", `Score: ${data.confidence}%`);
  //fireConfetti(110);
} else if (data.label === "Negative") {
  showToast("😟", "Negative tone", `Score: ${data.confidence}%`);
  
   card.classList.remove("shake");
   void card.offsetWidth;
   card.classList.add("shake");
} else {
  showToast("😐", "Neutral", `Score: ${data.confidence}%`);
}

badge.classList.remove("pop");
void badge.offsetWidth; // reflow trick
badge.classList.add("pop");



    statusEl.textContent = `Done ✓ (compound: ${data.compound})`;
    // Move needle based on compound score (-1 to +1)
    const pct = Math.round((data.compound + 1) * 50);
    needle.style.left = `${pct}%`;


    const items = loadHistory();
    items.unshift({ label: data.label, conf: data.confidence, text });
    saveHistory(items);
    renderHistory();

  } catch (e){
    statusEl.textContent = "Error: " + e.message;
  } finally {
    setLoading(false);
  }
}

analyzeBtn.addEventListener("click", analyze);
clearBtn.addEventListener("click", () => {
  textInput.value = "";
  updateCount();
  setBadge("Neutral");
  conf.textContent = "—";
  setBars(0,0,0);
  needle.style.left = "50%";
  statusEl.textContent = "Waiting for input…";
  textInput.focus();
  toast.classList.remove("show");

});

// Enter to analyze (Shift+Enter = newline)
textInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    analyze();
  }
});
});

