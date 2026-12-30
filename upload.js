(() => {
  const DB_NAME = "snb_uploads_db";
  const STORE = "tracks";

  const badRoots = [
    "хуй", "хуе", "хуя", "хуи",
    "пизд", "ебат", "ебан", "ебу", "ебл", "ёб",
    "бля", "сука", "сучк", "мудак", "пидор", "гандон"
  ];

  const copyrightHints = [
    "remix", "ремикс", "cover", "кавер", "karaoke", "караоке",
    "minus", "минус", "type beat", "mashup", "мэшап",
    "speed up", "slowed", "reverb", "ost", "soundtrack",
    "disney", "marvel", "warner", "sony", "universal"
  ];

  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) {
          req.result.createObjectStore(STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbAll() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbPut(item) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function dbDel(id) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function inspectText(text) {
    const low = text.toLowerCase();
    const profanity = badRoots.filter((w) => low.includes(w));
    const rights = copyrightHints.filter((w) => low.includes(w));
    return { profanity, rights };
  }

  const panel = document.createElement("div");
  panel.className = "panel";
  panel.style.marginTop = "14px";
  panel.innerHTML = `
    <div style="font-weight:700;margin-bottom:6px">Загрузка и проверка трека</div>
    <input id="upTitle" class="input" type="text" placeholder="Название трека">
    <input id="upAuthor" class="input" type="text" placeholder="Исполнитель" value="сив4ик">
    <textarea id="upLyrics" class="input" rows="3" placeholder="Текст трека (необязательно — для проверки матов)" style="resize:vertical"></textarea>
    <input id="upFile" class="input" type="file" accept="audio/*">
    <label style="display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;color:#d1d5db">
      <input id="upLicense" type="checkbox">
      Есть права или лицензия на бит / звук
    </label>
    <div id="upCheck" class="hint">Введи название или текст, чтобы увидеть подсказку.</div>
    <button id="upSave" class="btn full" type="button">Загрузить трек</button>
    <div id="upList" style="margin-top:12px"></div>
  `;

  const host = document.getElementById("viewProfile") || document.querySelector(".app") || document.body;
  host.appendChild(panel);

  const titleEl = document.getElementById("upTitle");
  const authorEl = document.getElementById("upAuthor");
  const lyricsEl = document.getElementById("upLyrics");
  const fileEl = document.getElementById("upFile");
  const licEl = document.getElementById("upLicense");
  const checkEl = document.getElementById("upCheck");
  const listEl = document.getElementById("upList");

  let activeUrl = null;

  function updateHints() {
    const combined = [titleEl.value, authorEl.value, lyricsEl.value].join(" ");
    const { profanity, rights } = inspectText(combined);
    const notes = [];

    if (profanity.length) {
      notes.push("Маты: найдены совпадения (" + profanity.join(", ") + ") — нужна пометка 18+ / Explicit.");
    } else {
      notes.push("Маты: не найдены.");
    }

    if (rights.length && !licEl.checked) {
      notes.push("Авторские права: риск по словам (" + rights.join(", ") + ") — отметь лицензию.");
    } else if (rights.length) {
      notes.push("Авторские права: слова помечены, но лицензия подтверждена.");
    } else {
      notes.push("Авторские права: явных риск-слов нет.");
    }

    checkEl.textContent = notes.join(" ");
    return { profanity, rights };
  }

  [titleEl, authorEl, lyricsEl, licEl].forEach((el) => {
    el.addEventListener("input", updateHints);
    el.addEventListener("change", updateHints);
  });

  async function renderUploaded() {
    const items = await dbAll();
    listEl.innerHTML = "";

    if (!items.length) {
      listEl.innerHTML = '<div class="hint">Загруженных треков пока нет.</div>';
      return;
    }

    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = "track";
      row.style.cursor = "default";

      const info = document.createElement("div");
      info.className = "track-info";

      const name = document.createElement("div");
      name.className = "track-title";
      name.textContent = item.title + (item.explicit ? " [18+]" : "");

      const sub = document.createElement("div");
      sub.className = "track-author";
      sub.textContent = item.author + (item.hasLicense ? " · лицензия ок" : "");

      info.appendChild(name);
      info.appendChild(sub);

      const playBtn = document.createElement("button");
      playBtn.className = "btn";
      playBtn.type = "button";
      playBtn.textContent = "▶";
      playBtn.onclick = () => {
        const audio = document.getElementById("audio");
        if (!audio) return;
        if (activeUrl) URL.revokeObjectURL(activeUrl);
        activeUrl = URL.createObjectURL(item.blob);
        audio.src = activeUrl;
        const miniTitle = document.getElementById("miniTitle");
        const miniAuthor = document.getElementById("miniAuthor");
        if (miniTitle) miniTitle.textContent = name.textContent;
        if (miniAuthor) miniAuthor.textContent = item.author;
        audio.play().catch(() => {});
      };

      const delBtn = document.createElement("button");
      delBtn.className = "btn sec";
      delBtn.type = "button";
      delBtn.textContent = "Удалить (АП)";
      delBtn.onclick = async () => {
        await dbDel(item.id);
        checkEl.textContent = "Трек «" + item.title + "» удалён из-за нарушения авторских прав.";
        renderUploaded();
      };

      row.appendChild(info);
      row.appendChild(playBtn);
      row.appendChild(delBtn);
      listEl.appendChild(row);
    });
  }

  document.getElementById("upSave").onclick = async () => {
    const title = titleEl.value.trim();
    const author = authorEl.value.trim() || "сив4ик";
    const file = fileEl.files && fileEl.files[0];

    if (!title || !file) {
      checkEl.textContent = "Укажи название и выбери аудиофайл.";
      return;
    }

    const { profanity, rights } = updateHints();
    if (rights.length && !licEl.checked) {
      checkEl.textContent = "Загрузка остановлена: возможен риск авторских прав (" + rights.join(", ") + "). Подтверди лицензию.";
      return;
    }

    await dbPut({
      id: "up_" + Date.now(),
      title,
      author,
      explicit: profanity.length > 0,
      hasLicense: licEl.checked,
      blob: file
    });

    titleEl.value = "";
    lyricsEl.value = "";
    fileEl.value = "";
    licEl.checked = false;
    checkEl.textContent = profanity.length
      ? "Трек загружен с пометкой [18+]."
      : "Трек загружен и готов к прослушиванию.";
    renderUploaded();
  };

  renderUploaded();
})();
