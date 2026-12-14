import crypto from "node:crypto";
import type { NextRequest } from "next/server";
const COOKIE = "cr_operator";
export { COOKIE };
function secret() {
  const key = process.env.SESSION_SECRET;
  if (key && key.length >= 32) return key;
  if (process.env.VERCEL || process.env.NODE_ENV === "production")
    throw new Error("SESSION_SECRET must contain at least 32 characters");
  return "local-development-session-secret-change-before-deploy";
}
export function safeEqual(a: string, b: string) {
  const ah = crypto.createHash("sha256").update(a).digest();
  const bh = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ah, bh);
}
export function passwordMatches(password: string) {
  const expected = process.env.DEMO_PASSWORD;
  return !!expected && expected.length >= 12 && safeEqual(password, expected);
}
export function createSession() {
  const body = `${Date.now() + 12 * 3600000}.${crypto.randomBytes(16).toString("hex")}`;
  return (
    body +
    "." +
    crypto.createHmac("sha256", secret()).update(body).digest("hex")
  );
}
export function authorized(request: NextRequest) {
  const token = request.cookies.get(COOKIE)?.value;
  if (!token) return false;
  const [expires, nonce, signature, extra] = token.split(".");
  if (
    extra ||
    !signature ||
    !nonce ||
    !Number.isFinite(Number(expires)) ||
    Number(expires) < Date.now()
  )
    return false;
  return safeEqual(
    signature,
    crypto
      .createHmac("sha256", secret())
      .update(`${expires}.${nonce}`)
      .digest("hex"),
  );
}
export function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    // Next's internal URL can use the bind address behind a proxy; compare the browser's actual Host.
    const parsed = new URL(origin);
    return (
      ["http:", "https:"].includes(parsed.protocol) &&
      parsed.host === request.headers.get("host")
    );
  } catch {
    return false;
  }
}
export function schedulerAuthorized(request: NextRequest) {
  const token = process.env.SCHEDULER_TOKEN;
  return (
    !!token &&
    token.length >= 32 &&
    safeEqual(request.headers.get("authorization") ?? "", `Bearer ${token}`)
  );
}
