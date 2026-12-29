import { NextRequest, NextResponse } from "next/server";
import { redis, KEYS, isValidUserId, parseUserRecord, LEGACY_USER_ID, UserRecord } from "@/lib/redis";
import { mayUseProfile, forbidden, isAccountId, getSessionUserId } from "@/lib/auth";
import { DeviceUser } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/users
 * Every device (browser fingerprint) that has ever trained, with its own
 * learned-word counts, plus whether progress from the old shared profile
 * is still lying around and could be taken over.
 */
export async function GET(req: NextRequest) {
  const raw = ((await redis.hgetall(KEYS.users)) || {}) as Record<string, unknown>;
  // Акаунти інших людей (ім'я, id) не показуємо — лише пристрої та власний акаунт
  const me = await getSessionUserId(req);
  const ids = Object.keys(raw).filter((id) => !isAccountId(id) || id === me);

  const users: DeviceUser[] = [];
  if (ids.length) {
    const pipeline = redis.pipeline();
    ids.forEach((id) => {
      pipeline.scard(KEYS.userKnown(id));
      pipeline.hlen(KEYS.userProgress(id));
    });
    const counts = await pipeline.exec();

    ids.forEach((id, i) => {
      const rec = parseUserRecord(raw[id]);
      users.push({
        userId: id,
        label: rec?.label || id,
        firstSeen: rec?.firstSeen || 0,
        lastSeen: rec?.lastSeen || 0,
        knownCount: Number(counts[i * 2]) || 0,
        seenCount: Number(counts[i * 2 + 1]) || 0,
      });
    });
    users.sort((a, b) => b.lastSeen - a.lastSeen);
  }

  const legacyKnown = (Number(await redis.scard(KEYS.userKnown(LEGACY_USER_ID))) || 0);

  return NextResponse.json({
    users,
    legacy: { userId: LEGACY_USER_ID, knownCount: legacyKnown },
  });
}

/**
 * POST /api/users
 * Body: { userId, label }                      -> register or refresh a device
 * Body: { userId, action: "adopt", from }       -> copy another profile's progress in
 * Body: { userId, action: "reset" }             -> wipe this device's progress only
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { userId, label, action, from } = body as {
    userId?: string; label?: string; action?: string; from?: string;
  };

  if (!isValidUserId(userId)) {
    return NextResponse.json({ error: "valid userId required" }, { status: 400 });
  }
  if (!(await mayUseProfile(req, userId))) return forbidden();

  if (action === "reset") {
    await redis.pipeline()
      .del(KEYS.userKnown(userId))
      .del(KEYS.userProgress(userId))
      .exec();
    await touchUser(userId, label);
    return NextResponse.json({ ok: true, reset: true });
  }

  if (action === "adopt") {
    const source = isValidUserId(from) ? from : LEGACY_USER_ID;
    if (!(await mayUseProfile(req, source))) return forbidden();
    if (source === userId) {
      return NextResponse.json({ error: "cannot adopt from itself" }, { status: 400 });
    }

    const [known, progress] = await Promise.all([
      redis.smembers(KEYS.userKnown(source)) as Promise<string[]>,
      redis.hgetall(KEYS.userProgress(source)) as Promise<Record<string, string> | null>,
    ]);

    if (known?.length) {
      // chunked: one SADD with thousands of members can exceed the request limit
      for (let i = 0; i < known.length; i += 500) {
        const chunk = known.slice(i, i + 500);
        await redis.sadd(KEYS.userKnown(userId), chunk[0], ...chunk.slice(1));
      }
    }
    if (progress && Object.keys(progress).length) {
      await redis.hset(KEYS.userProgress(userId), progress as Record<string, unknown>);
    }

    await touchUser(userId, label);
    return NextResponse.json({ ok: true, adopted: known?.length || 0, from: source });
  }

  await touchUser(userId, label);
  return NextResponse.json({ ok: true });
}

async function touchUser(userId: string, label?: string) {
  const now = Date.now();
  const existing = parseUserRecord(await redis.hget(KEYS.users, userId));
  const record: UserRecord = {
    label: (label || existing?.label || "").slice(0, 80),
    firstSeen: existing?.firstSeen || now,
    lastSeen: now,
  };
  await redis.hset(KEYS.users, { [userId]: JSON.stringify(record) });
}
