import { NextRequest, NextResponse } from "next/server";
import { redis, KEYS } from "@/lib/redis";
import { getSessionUserId } from "@/lib/auth";

export const dynamic = "force-dynamic";

const FILE_RE = /^[A-Za-z0-9][A-Za-z0-9_\-/.]{0,118}\.html$/;
const MAX_FIELDS = 1500; // ~500 матеріалів на акаунт

type Item = { opens: number; last: number; done: number };

// GET /api/materials -> прогрес акаунта по матеріалах topic.html і підсумок словника
export async function GET(req: NextRequest) {
  const userId = await getSessionUserId(req);
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const [raw, known, seen] = await redis.pipeline()
    .hgetall(KEYS.userMaterials(userId))
    .scard(KEYS.userKnown(userId))
    .hlen(KEYS.userProgress(userId))
    .exec() as [Record<string, unknown> | null, number, number];

  const items: Record<string, Item> = {};
  for (const [field, value] of Object.entries(raw || {})) {
    const file = field.slice(2);
    const item = (items[file] ||= { opens: 0, last: 0, done: 0 });
    if (field[0] === "n") item.opens = Number(value) || 0;
    if (field[0] === "l") item.last = Number(value) || 0;
    if (field[0] === "d") item.done = Number(value) || 0;
  }
  return NextResponse.json({ items, vocab: { known, seen } }, { headers: { "Cache-Control": "no-store" } });
}

// POST /api/materials  { file, action: "open" | "done" | "undone" }
export async function POST(req: NextRequest) {
  const userId = await getSessionUserId(req);
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { file, action } = await req.json().catch(() => ({}));
  if (typeof file !== "string" || !FILE_RE.test(file) || !["open", "done", "undone"].includes(action)) {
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
  if (action === "done") await redis.hset(key, { [`d:${file}`]: now });
  else await redis.pipeline().hincrby(key, `n:${file}`, 1).hset(key, { [`l:${file}`]: now }).exec();
  return NextResponse.json({ ok: true });
}
