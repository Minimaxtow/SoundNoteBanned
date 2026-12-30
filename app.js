const SUPABASE_URL = "https://YOUR_PROJECT.supabase.co";
const SUPABASE_KEY = "YOUR_PUBLISHABLE_OR_ANON_KEY";

const tracks = [
  { id: "ny2027", title: "Новый год новый тренд", author: "сив4ик", file: "track1.mp3", cover: "cover.png" }
];

const audio = document.getElementById("audio");
const seekBar = document.getElementById("seekBar");
const miniPlay = document.getElementById("miniPlay");
const searchInput = document.getElementById("searchInput");

let currentIdx = 0;
let query = "";
let likes = JSON.parse(localStorage.getItem("snb_likes") || "[]");

function saveLikes() {
  localStorage.setItem("snb_likes", JSON.stringify(likes));
}

function toggleLike(id, e) {
  e.stopPropagation();
  likes = likes.includes(id) ? likes.filter((x) => x !== id) : [...likes, id];
  saveLikes();
  renderLists();
}

function playIndex(idx, forceRestart = false) {
  const nextIdx = (idx + tracks.length) % tracks.length;
  const changed = forceRestart || nextIdx !== currentIdx || !audio.getAttribute("src");
  currentIdx = nextIdx;
  const t = tracks[currentIdx];

  if (changed) {
    audio.src = t.file;
    audio.currentTime = 0;
    document.getElementById("miniTitle").textContent = t.title;
    document.getElementById("miniAuthor").textContent = t.author;
    document.getElementById("miniCover").src = t.cover;
  }

  if (changed || audio.paused) {
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
  renderLists();
}

function makeRow(t, idx) {
  const row = document.createElement("div");
  const isCurrent = idx === currentIdx && Boolean(audio.getAttribute("src"));
  const isLiked = likes.includes(t.id);
  row.className = "track" + (isCurrent ? " active" : "");
  row.innerHTML = `
    <img src="${t.cover}" alt="${t.title}">
    <div class="track-info">
      <div class="track-title">${t.title}</div>
      <div class="track-author">${t.author}</div>
    </div>
    <button class="icon-btn ${isLiked ? "liked" : ""}" type="button">${isLiked ? "♥" : "♡"}</button>`;
  row.onclick = () => playIndex(idx);
  row.querySelector("button").onclick = (e) => toggleLike(t.id, e);
  return row;
}

function renderLists() {
  const home = document.getElementById("homeList");
  const lib = document.getElementById("libList");
  home.innerHTML = "";
  lib.innerHTML = "";

  tracks.forEach((t, idx) => {
    const match = (t.title + " " + t.author).toLowerCase().includes(query);
    if (match) home.appendChild(makeRow(t, idx));
    if (likes.includes(t.id)) lib.appendChild(makeRow(t, idx));
  });

  if (!lib.children.length) {
    lib.innerHTML = '<div class="hint">Нажми ♡ рядом с треком, чтобы сохранить его сюда.</div>';
  }
  miniPlay.textContent = audio.paused ? "▶" : "❚❚";
}

searchInput.oninput = () => {
  query = searchInput.value.trim().toLowerCase();
  renderLists();
};

document.getElementById("heroPlay").onclick = () => playIndex(0);
miniPlay.onclick = () => playIndex(currentIdx);
document.getElementById("miniNext").onclick = () => playIndex(currentIdx + 1, true);

audio.ontimeupdate = () => {
  if (audio.duration) seekBar.value = Math.round((audio.currentTime / audio.duration) * 100);
};
audio.onplay = renderLists;
audio.onpause = renderLists;
audio.onended = () => playIndex(currentIdx + 1, true);
seekBar.oninput = () => {
  if (audio.duration) audio.currentTime = (seekBar.value / 100) * audio.duration;
};

document.querySelectorAll(".tab").forEach((btn) => {
  btn.onclick = () => {
    const name = btn.dataset.tab;
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("on", b === btn));
    document.getElementById("viewHome").classList.toggle("hide", name !== "home");
    document.getElementById("viewLib").classList.toggle("hide", name !== "lib");
    document.getElementById("viewProfile").classList.toggle("hide", name !== "profile");
  };
});

const sb = window.supabase && SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_PROJECT")
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;
const msgEl = document.getElementById("authMsg");
let authEmail = "";

function setUser(user) {
  document.getElementById("loginBox").classList.toggle("hide", Boolean(user));
  document.getElementById("userBox").classList.toggle("hide", !user);
  document.getElementById("userEmail").textContent = user ? user.email : "";
}

document.getElementById("sendCodeBtn").onclick = async () => {
  authEmail = document.getElementById("emailInput").value.trim();
  if (!authEmail.includes("@")) return (msgEl.textContent = "Введи нормальный адрес почты.");
  if (!sb) return (msgEl.textContent = "Впиши SUPABASE_URL и SUPABASE_KEY в начале app.js.");
  msgEl.textContent = "Отправляю код...";
  const { error } = await sb.auth.signInWithOtp({ email: authEmail, options: { shouldCreateUser: true } });
  if (error) return (msgEl.textContent = "Ошибка: " + error.message);
  document.getElementById("codeWrap").classList.remove("hide");
  msgEl.textContent = "Код отправлен на " + authEmail + ". Проверь «Входящие» и «Спам».";
};

document.getElementById("verifyCodeBtn").onclick = async () => {
  const token = document.getElementById("codeInput").value.trim();
  if (token.length !== 6) return (msgEl.textContent = "Введи все 6 цифр.");
  if (!sb) return;
  const { data, error } = await sb.auth.verifyOtp({ email: authEmail, token, type: "email" });
  if (error) return (msgEl.textContent = "Неверный или просроченный код.");
  msgEl.textContent = "Вход выполнен!";
  setUser(data.user);
};

document.getElementById("logoutBtn").onclick = async () => {
  if (sb) await sb.auth.signOut();
  msgEl.textContent = "Вы вышли из аккаунта.";
  setUser(null);
};

if (sb) sb.auth.getUser().then(({ data }) => setUser(data.user));
renderLists();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
