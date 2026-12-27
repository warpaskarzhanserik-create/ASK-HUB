import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifySession } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  if (await verifySession(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  // /login is the sign-in page; /f/ and /s/ are public client links;
  // /api/upload checks the session itself (Vercel Blob calls it back without a cookie).
  matcher: ["/((?!login|f/|s/|api/upload|_next/static|_next/image|favicon.ico|icon).*)"],
};
