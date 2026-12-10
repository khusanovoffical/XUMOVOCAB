import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({ text: z.string().trim().min(1).max(100), target: z.enum(["uz"]).default("uz") });

// Google v2 javobi HTML entity bilan keladi (&#39; &amp; ...)
function decode(s: string) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export async function POST(req: Request) {
  // Boshqa saytlar sizning Google kvotangizni ishlatib yubormasligi uchun
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const { text, target } = schema.parse(await req.json());
    const key = process.env.GOOGLE_TRANSLATE_API_KEY;
    if (!key) return NextResponse.json({ translation: null, error: "Google Translate API key is not configured" }, { status: 503 });
    const response = await fetch("https://translation.googleapis.com/language/translate/v2", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-goog-api-key": key },
      body: JSON.stringify({ q: text, target, source: "en", format: "text" }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return NextResponse.json({ error: "Translation provider error" }, { status: 502 });
    const data = await response.json();
    const raw: string | undefined = data.data?.translations?.[0]?.translatedText;
    return NextResponse.json({ translation: raw ? decode(raw) : null });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
