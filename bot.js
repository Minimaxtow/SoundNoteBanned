const TOKEN = process.env.BOT_TOKEN;
if (!TOKEN) {
  throw new Error("9124172031:AAGxYyE474dMzMnQqNfA6NT6CcJe0578
WX8");
}

const API = `https://telegram.org{TOKEN}`;
let offset = 0;

async function tg(method, body = {}) {
  const res = await fetch(`${API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!data.ok) {
    throw new Error(`${method}: ${data.description || "ошибка API"}`);
  }
  return data.result;
}

async function sendText(chatId, text, replyMarkup) {
  const payload = { chat_id: chatId, text };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  await tg("sendMessage", payload);
}

async function handleUpdate(upd) {
  if (upd.pre_checkout_query) {
    await tg("answerPreCheckoutQuery", {
      pre_checkout_query_id: upd.pre_checkout_query.id,
      ok: true
    });
    return;
  }

  const msg = upd.message;
  if (!msg) return;
  const chatId = msg.chat.id;

  if (msg.successful_payment) {
    const p = msg.successful_payment;
    await sendText(
      chatId,
      `Подписка SNB Plus оплачена (${p.total_amount} ★). Код платежа для поддержки: ${p.telegram_payment_charge_id}`
    );
    return;
  }

  const text = (msg.text || "").trim();

  if (text.startsWith("/start") || text.startsWith("/plus")) {
    const invoiceUrl = await tg("createInvoiceLink", {
      title: "SNB Plus (30 дней)",
      description: "Подписка SoundNoteBanned: ранние демки и бонусные треки.",
      payload: `snb_plus_${msg.from.id}`,
      currency: "XTR",
      subscription_period: 2592000,
      prices: [{ label: "30 дней", amount: 25 }]
    });

    await sendText(chatId, "Подписка SNB Plus стоит 25 ★ каждые 30 дней:", {
      inline_keyboard: [[{ text: "Оплатить 25 ★", url: invoiceUrl }]]
    });
    return;
  }

  if (text.startsWith("/terms")) {
    await sendText(
      chatId,
      "Условия SNB Plus: 25 Telegram Stars каждые 30 дней. Отменить продление можно в настройках подписок Telegram."
    );
    return;
  }

  if (text.startsWith("/support") || text.startsWith("/paysupport")) {
    await sendText(
      chatId,
      "По вопросам оплаты и возврата пиши на soundnotebanned@yandex.ru и приложи код платежа."
    );
  }
}

async function loop() {
  while (true) {
    try {
      const updates = await tg("getUpdates", { offset, timeout: 25 });
      for (const upd of updates) {
        offset = upd.update_id + 1;
        await handleUpdate(upd);
      }
    } catch (err) {
      console.error(err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

loop();
