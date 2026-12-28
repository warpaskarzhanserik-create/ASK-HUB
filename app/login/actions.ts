"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, MAX_AGE, safeEqual, sessionToken, sitePassword } from "@/lib/auth";

export async function login(_: string | null, f: FormData) {
  const p = sitePassword();
  if (!p) return "Пароль ещё не задан на сервере: Vercel → Settings → Environment Variables → SITE_PASSWORD, потом Redeploy";
  const given = String(f.get("password") ?? "").trim();
  if (!safeEqual(given, p)) {
    await new Promise((r) => setTimeout(r, 600));
    return "Неверный пароль";
  }
  (await cookies()).set(COOKIE, await sessionToken(p), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: MAX_AGE,
    path: "/",
  });
  redirect("/");
}
