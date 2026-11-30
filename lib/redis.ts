import { Redis } from "@upstash/redis";

export const redis = Redis.fromEnv();

export const KEYS = {
  wordsList: "words:list",                     // ZSet: score=timestamp, member=wordId
  word: (id: string) => `word:${id}`,          // Hash: all word fields
  userKnown: (userId: string) => `user:${userId}:known`,   // Set of known wordIds
  userProgress: (userId: string) => `user:${userId}:progress`, // Hash: wordId -> seen count
  users: "users:all",                          // Hash: userId -> JSON {label, firstSeen, lastSeen}
  bookTopics: "book:topics",                   // Set of unique topic strings
};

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
