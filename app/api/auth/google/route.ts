import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { safeNext } from "@/lib/auth";
import { GOOGLE_AUTH_URL, googleConfig, OAUTH_COOKIE } from "@/lib/google";

export const dynamic = "force-dynamic";

// GET /api/auth/google?next=/topic.html&device=fp_...  -> сторінка згоди Google
export async function GET(req: NextRequest) {
  const config = googleConfig();
  if (!config) return NextResponse.redirect(new URL("/login?error=google_off", req.nextUrl.origin));

  const state = randomBytes(24).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");

  const url = new URL(GOOGLE_AUTH_URL);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: `${req.nextUrl.origin}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    nonce,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_COOKIE, JSON.stringify({
    state, nonce, verifier,
    next: safeNext(req.nextUrl.searchParams.get("next")),
    device: (req.nextUrl.searchParams.get("device") || "").slice(0, 64),
  }), {
    httpOnly: true,
    sameSite: "lax", // Google повертає людину звичайним GET-переходом
    secure: req.nextUrl.protocol === "https:",
    path: "/api/auth/google",
    maxAge: 600,
  });
  return res;
}
