/** Google OAuth 2.0 / OpenID Connect, authorization code + PKCE, без сторонніх бібліотек. */

export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const OAUTH_COOKIE = "dbh_oauth";

export function googleConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export type GoogleProfile = { sub: string; email: string; name: string };

/**
 * Підпис не перевіряємо окремо: токен прийшов напряму від Google по TLS
 * (OpenID Connect Core, 3.1.3.7, п. 6). Решту полів перевіряємо.
 */
export function readIdToken(idToken: string, clientId: string, nonce: string): GoogleProfile {
  const claims = JSON.parse(Buffer.from(idToken.split(".")[1] || "", "base64url").toString("utf8"));
  if (claims.iss !== "https://accounts.google.com" && claims.iss !== "accounts.google.com") throw new Error("bad iss");
  if (claims.aud !== clientId) throw new Error("bad aud");
  if (!(Number(claims.exp) * 1000 > Date.now())) throw new Error("expired id_token");
  if (claims.nonce !== nonce) throw new Error("bad nonce");
  if (!claims.sub || !claims.email || claims.email_verified !== true) throw new Error("email is not verified");
  return { sub: String(claims.sub), email: String(claims.email), name: String(claims.name || "") };
}
