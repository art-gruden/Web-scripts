import { NextRequest, NextResponse } from "next/server";
import { redis, KEYS, isValidUserId } from "@/lib/redis";
import { mayUseProfile, forbidden } from "@/lib/auth";

// POST /api/progress
// Body: { userId, wordId, action: "know" | "unsee" | "seen" }
// userId is the device fingerprint, so every browser keeps its own learned set.
export async function POST(req: NextRequest) {
  const { userId, wordId, action } = await req.json();

  if (!isValidUserId(userId)) {
    return NextResponse.json({ error: "valid userId required" }, { status: 400 });
  }
  if (!(await mayUseProfile(req, userId))) return forbidden();
  if (!wordId || !action) {
    return NextResponse.json({ error: "wordId and action required" }, { status: 400 });
  }

  const pipeline = redis.pipeline();

  if (action === "know") {
    pipeline.sadd(KEYS.userKnown(userId), wordId);
    pipeline.hincrby(KEYS.userProgress(userId), wordId, 1);
  } else if (action === "unsee") {
    pipeline.srem(KEYS.userKnown(userId), wordId);
  } else if (action === "seen") {
    pipeline.hincrby(KEYS.userProgress(userId), wordId, 1);
  }

  // keep the device visible in the profile list without a second round trip
  pipeline.hsetnx(KEYS.users, userId, JSON.stringify({
    label: "",
    firstSeen: Date.now(),
    lastSeen: Date.now(),
  }));

  await pipeline.exec();
  return NextResponse.json({ ok: true });
}

// GET /api/progress?userId=...
export async function GET(req: NextRequest) {
  const userId = new URL(req.url).searchParams.get("userId") || "";
  if (!isValidUserId(userId)) {
    return NextResponse.json({ error: "valid userId required" }, { status: 400 });
  }
  if (!(await mayUseProfile(req, userId))) return forbidden();

  const [known, progress] = await Promise.all([
    redis.smembers(KEYS.userKnown(userId)),
    redis.hgetall(KEYS.userProgress(userId)),
  ]);

  return NextResponse.json({
    known: (known as string[]) || [],
    progress: (progress as Record<string, string>) || {},
  });
}
