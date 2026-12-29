import { NextRequest, NextResponse } from "next/server";
import { safeNext, startSession } from "@/lib/auth";
import { accountForGoogle, normalizeEmail } from "@/lib/accounts";
import { GOOGLE_TOKEN_URL, googleConfig, OAUTH_COOKIE, readIdToken } from "@/lib/google";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const finish = (path: string) => {
    const res = NextResponse.redirect(new URL(path, origin));
    res.cookies.set(OAUTH_COOKIE, "", { path: "/api/auth/google", maxAge: 0 });
    return res;
  };

  const params = req.nextUrl.searchParams;
  if (params.get("error")) return finish("/login?error=google_cancel");

  try {
    const config = googleConfig();
    const code = params.get("code");
    const saved = JSON.parse(req.cookies.get(OAUTH_COOKIE)?.value || "{}");
    if (!config || !code || !saved.state || params.get("state") !== saved.state) {
      return finish("/login?error=google");
    }

    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
        code_verifier: saved.verifier,
      }),
      cache: "no-store",
    });
    if (!tokenRes.ok) throw new Error(`token endpoint ${tokenRes.status}: ${await tokenRes.text()}`);

    const profile = readIdToken((await tokenRes.json()).id_token || "", config.clientId, saved.nonce);
    const email = normalizeEmail(profile.email);
    if (!email) throw new Error("bad email in id_token");

    const account = await accountForGoogle({ ...profile, email, deviceId: saved.device });
    const res = finish(safeNext(saved.next));
    await startSession(req, res, account.id);
    return res;
  } catch (err) {
    console.error("GET /api/auth/google/callback error:", err);
    return finish("/login?error=google");
  }
}
