import { NextRequest, NextResponse } from "next/server";
import { redis, KEYS, isValidUserId, LEGACY_USER_ID } from "@/lib/redis";
import { Word } from "@/lib/types";
import { randomUUID } from "crypto";

// GET /api/words?topic=...&userId=...
// The word list is shared by everyone; `known` / `seenCount` are per userId
// (= per browser fingerprint), so a word another device already learned still
// shows up as unlearned here.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const topic = searchParams.get("topic") || "";
  const userIdParam = searchParams.get("userId") || "";
  const userId = isValidUserId(userIdParam) ? userIdParam : "";

  // Get all word IDs sorted by creation time (newest first)
  const wordIds = await redis.zrange(KEYS.wordsList, 0, -1, { rev: true }) as string[];

  if (!wordIds.length) return NextResponse.json({ words: [], topics: [] });

  // Fetch all words
  const pipeline = redis.pipeline();
  wordIds.forEach((id) => pipeline.hgetall(KEYS.word(id)));
  const results = await pipeline.exec();

  let words = results
    .map((r, i) => ({ ...(r as object), id: wordIds[i] } as Word))
    .filter((w) => w.de); // filter nulls

  // Filter by topic
  if (topic) words = words.filter((w) => w.topic === topic);

  // Attach progress of this device only
  const knownSet = new Set<string>(
    userId ? (((await redis.smembers(KEYS.userKnown(userId))) as string[]) || []) : []
  );
  const progressHash = (
    userId ? ((await redis.hgetall(KEYS.userProgress(userId))) || {}) : {}
  ) as Record<string, string>;

  const withProgress = words.map((w) => ({
    ...w,
    known: knownSet.has(w.id),
    seenCount: parseInt(progressHash[w.id] || "0"),
  }));

  // Get unique topics
  const topics = Array.from(new Set(
    results
      .map((r) => (r as Word)?.topic)
      .filter(Boolean)
  )).sort();

  return NextResponse.json({ words: withProgress, topics });
}

// POST /api/words - add single word
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { de, ru, synonyms, explanation, topic } = body;

  if (!de || !ru) {
    return NextResponse.json({ error: "de and ru are required" }, { status: 400 });
  }

  const id = randomUUID();
  const now = Date.now();

  const word: Word = {
    id,
    de: de.trim(),
    ru: ru.trim(),
    synonyms: (synonyms || "").trim(),
    explanation: (explanation || "").trim(),
    topic: (topic || "").trim(),
    createdAt: now,
  };

  await redis.pipeline()
    .hset(KEYS.word(id), word as unknown as Record<string, unknown>)
    .zadd(KEYS.wordsList, { score: now, member: id })
    .exec();

  return NextResponse.json({ word });
}

// DELETE /api/words?id=...            -> remove one word
// DELETE /api/words?all=1&progress=1   -> wipe the whole dictionary
//
// Re-importing gives every word a fresh id, so the learned-word sets of each
// device would otherwise keep pointing at words that no longer exist and the
// counters would stay wrong. progress=1 clears those sets as well; the device
// profiles themselves (ids and names) are kept.
export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const all = searchParams.get("all");

  if (all === "1") {
    const wordIds = (await redis.zrange(KEYS.wordsList, 0, -1)) as string[];

    for (let i = 0; i < wordIds.length; i += 200) {
      const pipeline = redis.pipeline();
      wordIds.slice(i, i + 200).forEach((wid) => pipeline.del(KEYS.word(wid)));
      await pipeline.exec();
    }
    await redis.del(KEYS.wordsList);

    let clearedProfiles = 0;
    if (searchParams.get("progress") === "1") {
      const users = ((await redis.hgetall(KEYS.users)) || {}) as Record<string, unknown>;
      const userIds = Object.keys(users);
      // the pre-fingerprint shared profile is not in users:all, so clear it too
      const targets = userIds.includes(LEGACY_USER_ID) ? userIds : [...userIds, LEGACY_USER_ID];

      if (targets.length) {
        const pipeline = redis.pipeline();
        targets.forEach((uid) => {
          pipeline.del(KEYS.userKnown(uid));
          pipeline.del(KEYS.userProgress(uid));
        });
        await pipeline.exec();
      }
      clearedProfiles = targets.length;
    }

    return NextResponse.json({ ok: true, deleted: wordIds.length, clearedProfiles });
  }

  if (!id) return NextResponse.json({ error: "id or all=1 required" }, { status: 400 });

  await redis.pipeline()
    .del(KEYS.word(id))
    .zrem(KEYS.wordsList, id)
    .exec();

  return NextResponse.json({ ok: true });
}
