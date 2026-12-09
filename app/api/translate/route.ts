import { NextResponse } from "next/server";
import { z } from "zod";
const schema = z.object({ text: z.string().min(1).max(500), target: z.string().default("uz") });
export async function POST(req: Request) {
  try {
    const {text,target} = schema.parse(await req.json());
    const key = process.env.GOOGLE_TRANSLATE_API_KEY;
    if (!key) return NextResponse.json({translation:null, error:"Google Translate API key is not configured"}, {status:503});
    const response = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${key}`, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({q:text,target,source:"en",format:"text"})
    });
    if(!response.ok) return NextResponse.json({error:"Translation provider error"}, {status:502});
    const data = await response.json();
    return NextResponse.json({translation:data.data?.translations?.[0]?.translatedText ?? null});
  } catch { return NextResponse.json({error:"Invalid request"}, {status:400}); }
}
