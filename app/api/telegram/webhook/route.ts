import { NextResponse } from "next/server";
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "Webhook secret not configured" }, { status: 503 });
  if (req.headers.get("x-telegram-bot-api-secret-token") !== secret)
    return NextResponse.json({ ok: false }, { status: 401 });
  const update = await req.json().catch(() => null);
  const message = update?.message;
  const chatId = message?.chat?.id;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (chatId && token) {
    const text = message?.text || "";
    const reply = text.startsWith("/start")
      ? "XUMOVOCAB'ga xush kelibsiz. Account ulash uchun sayt ichidagi Telegram ulash jarayonidan foydalaning."
      : "XUMOVOCAB bot faol. Lug‘at sinxronlash account bog‘langandan keyin yoqiladi.";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    try {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({chat_id:chatId,text:reply}),
        signal: controller.signal
      });
      if (!response.ok) console.error("Telegram sendMessage failed", response.status);
    } catch (error) {
      console.error("Telegram sendMessage error", error instanceof Error ? error.message : "unknown");
    } finally {
      clearTimeout(timeout);
    }
  }
  return NextResponse.json({ ok: true });
}
