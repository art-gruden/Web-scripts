import { NextRequest, NextResponse } from "next/server";
import { redis, KEYS } from "@/lib/redis";
import { isAccountId } from "@/lib/auth";
import { denyUnlessAdmin } from "@/lib/admin";
import { parseMaterials } from "@/lib/activity";

export const dynamic = "force-dynamic";

// GET /api/admin/users -> усі акаунти з активністю
export async function GET(req: NextRequest) {
  const denied = await denyUnlessAdmin(req);
  if (denied) return denied;

  const ids = ((await redis.hkeys(KEYS.users)) as string[]).filter(isAccountId);
  const users: ({ lastSeen: number } & Record<string, unknown>)[] = [];

  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const pipeline = redis.pipeline();
    chunk.forEach((id) => {
      pipeline.hgetall(KEYS.account(id));
      pipeline.hgetall(KEYS.userMaterials(id));
      pipeline.scard(KEYS.userKnown(id));
      pipeline.hlen(KEYS.userProgress(id));
    });
    const rows = (await pipeline.exec()) as unknown[];

    chunk.forEach((id, n) => {
      const account = rows[n * 4] as Record<string, unknown> | null;
      if (!account?.email) return;
      const pages = Object.entries(parseMaterials(rows[n * 4 + 1]))
        .map(([file, p]) => ({ file, ...p }))
        .sort((a, b) => b.last - a.last);
      users.push({
        id,
        email: String(account.email),
        name: String(account.name ?? ""),
        google: !!account.googleSub,
        admin: account.role === "admin",
        createdAt: Number(account.createdAt) || 0,
        lastSeen: Number(account.lastSeen) || Number(account.createdAt) || 0,
        opens: pages.reduce((sum, p) => sum + p.opens, 0),
        seconds: pages.reduce((sum, p) => sum + p.seconds, 0),
        done: pages.filter((p) => p.done).length,
        wordsKnown: Number(rows[n * 4 + 2]) || 0,
        wordsSeen: Number(rows[n * 4 + 3]) || 0,
        pages,
      });
    });
  }

  users.sort((a, b) => b.lastSeen - a.lastSeen);
  return NextResponse.json({ users }, { headers: { "Cache-Control": "no-store" } });
}
