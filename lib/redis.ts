import { Redis } from "@upstash/redis";

/**
 * The Upstash database for this app is connected in Vercel with the VOCAB_
 * prefix, so Redis.fromEnv() would silently pick up the older, unprefixed
 * KV_* variables of a different database. Resolve the names explicitly,
 * newest naming first, and fall back to the standard ones for local use.
 */
function firstSet(...values: (string | undefined)[]): string | undefined {
  return values.map((v) => v?.trim()).find(Boolean);
}

function createClient(): Redis {
  // Written out in full, not process.env[name]: this module also runs in
  // middleware (edge runtime), where only static references are guaranteed.
  const url = firstSet(
    process.env.VOCAB_KV_REST_API_URL,
    process.env.UPSTASH_REDIS_REST_URL,
    process.env.KV_REST_API_URL,
  );
  const token = firstSet(
    process.env.VOCAB_KV_REST_API_TOKEN,
    process.env.UPSTASH_REDIS_REST_TOKEN,
    process.env.KV_REST_API_TOKEN,
  );

  if (!url || !token) {
    throw new Error(
      "Upstash is not configured: set VOCAB_KV_REST_API_URL and VOCAB_KV_REST_API_TOKEN " +
      "(or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN) in the environment.",
    );
  }

  return new Redis({ url, token });
}

let client: Redis | null = null;

/**
 * Lazy singleton: the connection is built on first use, so a build without
 * environment variables still succeeds and a missing variable surfaces as a
 * readable error in the request logs instead of a crash at import time.
 */
export const redis: Redis = new Proxy({} as Redis, {
  get(_target, prop, receiver) {
    if (!client) client = createClient();
    const value = Reflect.get(client as object, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export const KEYS = {
  wordsList: "words:list",                     // ZSet: score=timestamp, member=wordId
  word: (id: string) => `word:${id}`,          // Hash: all word fields
  userKnown: (userId: string) => `user:${userId}:known`,   // Set of known wordIds
  userProgress: (userId: string) => `user:${userId}:progress`, // Hash: wordId -> seen count
  users: "users:all",                          // Hash: userId -> JSON {label, firstSeen, lastSeen}
  bookTopics: "book:topics",                   // Set of unique topic strings

  // Планировщик повторений: состояние карточки FSRS на каждое слово
  userCards: (userId: string) => `user:${userId}:cards`,     // Hash: wordId -> JSON Card
  // Учёт времени и объёма по дням, ключ — YYYY-MM-DD
  userDaily: (userId: string) => `user:${userId}:daily`,     // Hash: день -> JSON DayStats

  // Акаунти (реєстрація поштою або через Google)
  account: (id: string) => `account:${id}`,                  // Hash: email, name, passHash?, googleSub?, createdAt
  accountByEmail: (email: string) => `account:email:${email}`, // String: accountId
  accountByGoogle: (sub: string) => `account:google:${sub}`,   // String: accountId
  session: (tokenHash: string) => `session:${tokenHash}`,      // String з TTL: accountId
  userSessions: (userId: string) => `user:${userId}:sessions`, // Set: tokenHash
  // Матеріали з topic.html; поля "n:<файл>" відкриттів, "l:<файл>" востаннє, "d:<файл>" готово
  userMaterials: (userId: string) => `user:${userId}:materials`,
  rate: (name: string) => `rate:${name}`,
};

/** Интервал, с которого слово считается выученным (как «зрелая» карточка). */
export const MATURE_DAYS = 21;

/** Progress of everyone who trained before per-device ids were introduced. */
export const LEGACY_USER_ID = "user1";

const USER_ID_RE = /^[A-Za-z0-9_-]{3,64}$/;

/** Keeps a client-supplied id from reaching into other Redis keys. */
export function isValidUserId(id: unknown): id is string {
  return typeof id === "string" && USER_ID_RE.test(id);
}

export type UserRecord = {
  label: string;
  firstSeen: number;
  lastSeen: number;
};

export function parseUserRecord(raw: unknown): UserRecord | null {
  if (!raw) return null;
  try {
    const obj = typeof raw === "string" ? JSON.parse(raw) : (raw as UserRecord);
    if (!obj || typeof obj !== "object") return null;
    return {
      label: typeof obj.label === "string" ? obj.label : "",
      firstSeen: Number(obj.firstSeen) || 0,
      lastSeen: Number(obj.lastSeen) || 0,
    };
  } catch {
    return null;
  }
}
