import { createHash, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { Account, getAccount } from "@/lib/accounts";

/** Єдиний, хто редагує словник і бачить /admin. */
export const ADMIN_EMAIL = "artgruden@ukr.net";

/**
 * SHA-256 одноразового ключа з посилання /admin#setup=<ключ>, за яким
 * адміністратор задає пароль під час першого входу. Сам ключ у коді не лежить.
 * Новий ключ: KEY=$(openssl rand -hex 24); printf %s "$KEY" | shasum -a 256
 */
const SETUP_KEY_SHA256 = "0726df42e4fb1977665bca5ee9d172409a30f512d39fd5fb9f5e93519052124e";

export function isSetupKey(key: unknown): boolean {
  if (typeof key !== "string" || !key || key.length > 200) return false;
  const actual = createHash("sha256").update(key).digest();
  return timingSafeEqual(actual, Buffer.from(SETUP_KEY_SHA256, "hex"));
}

/** Самої пошти мало: роль видається лише за ключем або після входу через Google. */
export function isAdmin(account: Account | null): boolean {
  return !!account && account.role === "admin" && account.email === ADMIN_EMAIL;
}

/** Повертає відповідь-відмову або null, якщо запит від адміністратора. */
export async function denyUnlessAdmin(req: NextRequest): Promise<NextResponse | null> {
  const id = await getSessionUserId(req);
  if (id && isAdmin(await getAccount(id))) return null;
  return NextResponse.json({ error: "admin only" }, { status: id ? 403 : 401 });
}
