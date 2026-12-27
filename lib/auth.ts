// Simple single-password login. The session cookie is an HMAC of the password,
// so no extra secret is needed and changing the password logs everyone out.
export const COOKIE = "ask_session";
export const MAX_AGE = 60 * 60 * 24 * 90; // 90 days

const clean = (v: string | undefined) => (v ?? "").trim().replace(/^["']|["']$/g, "").trim();

export function sitePassword() {
  return clean(process.env.SITE_PASSWORD) || clean(process.env.ADMIN_PASSWORD);
}

function hex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sessionToken(password: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode("ask-session-v1")));
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function verifySession(token: string | undefined) {
  const p = sitePassword();
  if (!p || !token) return false;
  return safeEqual(token, await sessionToken(p));
}
