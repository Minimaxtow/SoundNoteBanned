(() => {
  const INVOICE_URL = "";
  const INVOICE_API = "";
  const BOT_LINK = "https://t.me";
  const PLAN_PRICE = "25 ★ / 30 дней";
  const STORAGE_KEY = "snb_plus_active";

  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  if (tg) {
    tg.ready();
    tg.expand();
  }

  const panel = document.createElement("div");
  panel.className = "panel";
  panel.style.marginTop = "14px";
  panel.style.background = "linear-gradient(135deg,#182342 0%,#2d1947 100%)";
  panel.style.borderColor = "#3b82f6";

  const host = document.getElementById("viewProfile") || document.querySelector(".app") || document.body;
  host.appendChild(panel);

  async function resolveInvoiceLink() {
    if (INVOICE_URL) return INVOICE_URL;
    if (!INVOICE_API) return "";
    const res = await fetch(INVOICE_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: tg ? tg.initData : "" })
    });
    const data = await res.json();
    return data.invoiceLink || "";
  }

  function render(statusText = "") {
    const active = localStorage.getItem(STORAGE_KEY) === "1";
    panel.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <b>Подписка SNB Plus</b>
        <span class="badge">${active ? "АКТИВНА" : PLAN_PRICE}</span>
      </div>
      <div class="hint" style="color:#d1d5db">
        Оплата в Telegram Stars: 25 звёзд каждые 30 дней.
      </div>
      <button id="subPayBtn" class="btn full" type="button">
        ${active ? "Продлить за 25 ★" : "Оплатить 25 ★"}
      </button>
      <div id="subStatus" class="hint">${statusText}</div>
    `;

    document.getElementById("subPayBtn").onclick = async () => {
      try {
        const link = await resolveInvoiceLink();
        if (tg && link && typeof tg.openInvoice === "function") {
          tg.openInvoice(link, (status) => {
            if (status === "paid") {
              localStorage.setItem(STORAGE_KEY, "1");
              if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred("success");
              render("Оплата прошла — SNB Plus включена.");
            } else if (status === "cancelled") {
              render("Оплата отменена.");
            } else {
              render("Статус оплаты: " + status);
            }
          });
          return;
        }
        window.open(link || BOT_LINK, "_blank", "noopener,noreferrer");
      } catch (err) {
        render("Не удалось открыть счёт: " + err.message);
      }
    };
  }

  render();
})();
