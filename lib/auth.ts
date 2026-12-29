import { NextRequest, NextResponse } from "next/server";
import { redis, KEYS } from "@/lib/redis";

/**
 * Сесії. Модуль працює і в middleware (edge), тому тут лише Web Crypto;
 * паролі та створення акаунтів — у lib/accounts.ts.
 */

export const SESSION_COOKIE = "dbh_session";
const SESSION_TTL_SEC = 90 * 24 * 3600;
const ACCOUNT_ID_RE = /^acc_[a-f0-9]{32}$/;

/** Акаунти мають префікс acc_, відбитки пристроїв — fp_. */
export function isAccountId(id: unknown): id is string {
  return typeof id === "string" && id.startsWith("acc_");
}

export function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** У базі лежить лише хеш токена: витік бази не дає готових сесій. */
async function hashToken(token: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function getSessionUserId(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const id = await redis.get(KEYS.session(await hashToken(token)));
  return typeof id === "string" && ACCOUNT_ID_RE.test(id) ? id : null;
}

export async function startSession(req: NextRequest, res: NextResponse, userId: string) {
  const token = randomHex(32);
  const hash = await hashToken(token);
  await redis.pipeline()
    .set(KEYS.session(hash), userId, { ex: SESSION_TTL_SEC })
    .sadd(KEYS.userSessions(userId), hash)
    .expire(KEYS.userSessions(userId), SESSION_TTL_SEC)
    .exec();
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.nextUrl.protocol === "https:",
    path: "/",
    maxAge: SESSION_TTL_SEC,
  });
}

export async function endSession(req: NextRequest, res: NextResponse) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const hash = await hashToken(token);
    const userId = await getSessionUserId(req);
    await redis.del(KEYS.session(hash));
    if (userId) await redis.srem(KEYS.userSessions(userId), hash);
  }
  res.cookies.delete(SESSION_COOKIE);
}

export async function endAllSessions(userId: string) {
  const hashes = (await redis.smembers(KEYS.userSessions(userId))) as string[];
  const pipeline = redis.pipeline();
  hashes.forEach((h) => pipeline.del(KEYS.session(h)));
  pipeline.del(KEYS.userSessions(userId));
  await pipeline.exec();
}

/**
 * API словника приймає userId від клієнта. Для відбитків пристроїв це
 * лишається як було, а прогрес акаунта доступний тільки його власнику.
 */
export async function mayUseProfile(req: NextRequest, userId: string): Promise<boolean> {
  return !isAccountId(userId) || (await getSessionUserId(req)) === userId;
}

export function forbidden() {
  return NextResponse.json({ error: "profile belongs to another account" }, { status: 403 });
}

/** Лише внутрішні шляхи, щоб ?next= не став відкритим редиректом. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && /^\/(?!\/)[A-Za-z0-9_\-/.]*$/.test(next) ? next : "/topic.html";
}

export function clientIp(req: NextRequest): string {
  return (req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0] || "local").trim();
}

/** true, якщо ліміт спроб вичерпано. */
export async function rateLimited(name: string, limit: number, windowSec: number): Promise<boolean> {
  const [count] = await redis.pipeline()
    .incr(KEYS.rate(name))
    .expire(KEYS.rate(name), windowSec, "NX")
    .exec();
  return Number(count) > limit;
}
