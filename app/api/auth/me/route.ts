import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { getAccount } from "@/lib/accounts";
import { isAdmin } from "@/lib/admin";
import { googleConfig } from "@/lib/google";

export const dynamic = "force-dynamic";

// GET /api/auth/me -> { user: {id, email, name, admin} | null, google: чи налаштовано вхід через Google }
export async function GET(req: NextRequest) {
  const id = await getSessionUserId(req);
  const account = id ? await getAccount(id) : null;
  return NextResponse.json({
    user: account ? { id: account.id, email: account.email, name: account.name, admin: isAdmin(account) } : null,
    google: !!googleConfig(),
  }, { headers: { "Cache-Control": "no-store" } });
}
