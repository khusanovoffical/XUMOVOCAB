import { NextRequest, NextResponse } from "next/server";

// /admin ni parol bilan yopadi (Basic Auth). .env ga ADMIN_PASSWORD qo'ying.
export function middleware(req: NextRequest) {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return new NextResponse("ADMIN_PASSWORD sozlanmagan", { status: 503 });
  const h = req.headers.get("authorization") || "";
  if (h.startsWith("Basic ")) {
    try {
      const d = atob(h.slice(6));
      if (d.slice(d.indexOf(":") + 1) === pass) return NextResponse.next();
    } catch {}
  }
  return new NextResponse("Auth required", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="XUMOVOCAB admin"' } });
}
export const config = { matcher: ["/admin/:path*"] };
