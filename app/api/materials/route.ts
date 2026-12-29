import { NextRequest, NextResponse } from "next/server";
import { redis, KEYS } from "@/lib/redis";
import { getSessionUserId } from "@/lib/auth";
import { parseMaterials } from "@/lib/activity";

export const dynamic = "force-dynamic";

// Файли з public і сторінки самого застосунку
const PAGE_RE = /^(?:vocab|forum|[A-Za-z0-9][A-Za-z0-9_\-/.]{0,118}\.html)$/;
const MAX_FIELDS = 2000; // ~500 сторінок на акаунт
const MAX_SECONDS = 120; // menu.js надсилає час щохвилини

// GET /api/materials -> прогрес акаунта по матеріалах topic.html і підсумок словника
export async function GET(req: NextRequest) {
  const userId = await getSessionUserId(req);
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const [raw, known, seen] = await redis.pipeline()
    .hgetall(KEYS.userMaterials(userId))
    .scard(KEYS.userKnown(userId))
    .hlen(KEYS.userProgress(userId))
    .exec() as [unknown, number, number];

  return NextResponse.json(
    { items: parseMaterials(raw), vocab: { known, seen } },
    { headers: { "Cache-Control": "no-store" } },
  );
}

// POST /api/materials  { file, action: "open" | "done" | "undone" | "time", seconds? }
export async function POST(req: NextRequest) {
  const userId = await getSessionUserId(req);
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { file, action, seconds } = await req.json().catch(() => ({}));
  if (typeof file !== "string" || !PAGE_RE.test(file) || !["open", "done", "undone", "time"].includes(action)) {
    return NextResponse.json({ error: "file and action required" }, { status: 400 });
  }

  const key = KEYS.userMaterials(userId);
  if (action === "undone") {
    await redis.hdel(key, `d:${file}`);
    return NextResponse.json({ ok: true });
  }
  if ((await redis.hlen(key)) >= MAX_FIELDS) {
    return NextResponse.json({ error: "too many materials" }, { status: 400 });
  }

  const now = Date.now();
  const pipeline = redis.pipeline();
  if (action === "done") pipeline.hset(key, { [`d:${file}`]: now });
  if (action === "open") pipeline.hincrby(key, `n:${file}`, 1).hset(key, { [`l:${file}`]: now });
  if (action === "time") {
    const add = Math.min(MAX_SECONDS, Math.round(Number(seconds) || 0));
    if (add <= 0) return NextResponse.json({ error: "seconds required" }, { status: 400 });
    pipeline.hincrby(key, `t:${file}`, add);
  }
  pipeline.hset(KEYS.account(userId), { lastSeen: now });
  await pipeline.exec();
  return NextResponse.json({ ok: true });
}
