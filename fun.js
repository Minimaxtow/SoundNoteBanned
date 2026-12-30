(() => {
  const predictions = [
    "Пирог",
    "Гаврюша",
    "Дочка в 10 лет",
    "Новый трек залетит в реки",
    "В лагере снимешь лучший переход",
    "11 января релиз без единой правки",
    "Старый домофон снова в тренде"
  ];

  const box = document.createElement("div");
  box.className = "panel";
  box.style.marginTop = "14px";
  box.innerHTML = `
    <div style="font-weight:700;margin-bottom:8px">Приколюхи</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button id="funSpin" class="btn" type="button">Рулетка</button>
      <button id="funBell" class="btn sec" type="button">Домофон</button>
      <button id="funTree" class="btn sec" type="button">Уронить ёлку</button>
    </div>
    <div id="funOut" class="hint">Нажми любую кнопку.</div>
  `;

  const host = document.getElementById("viewHome") || document.querySelector(".app") || document.body;
  host.appendChild(box);

  const out = document.getElementById("funOut");

  document.getElementById("funSpin").onclick = () => {
    const pick = predictions[Math.floor(Math.random() * predictions.length)];
    out.textContent = "Выпало: " + pick;
  };

  document.getElementById("funBell").onclick = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      out.textContent = "Браузер не поддерживает звук домофона.";
      return;
    }
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume();
    [520, 390].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime + i * 0.22;
      osc.start(start);
      osc.stop(start + 0.18);
    });
    out.textContent = "Пик-пик! Дверь открыта.";
  };

  let tiltTimer = null;
  document.getElementById("funTree").onclick = () => {
    const target = document.querySelector(".app") || document.body;
    target.style.transition = "transform 0.45s ease";
    target.style.transform = "rotate(12deg)";
    out.textContent = "Ёлка пошла набок!";
    clearTimeout(tiltTimer);
    tiltTimer = setTimeout(() => {
      target.style.transform = "rotate(0deg)";
    }, 1400);
  };
})();
