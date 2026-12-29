import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { redis, KEYS, isValidUserId } from "@/lib/redis";
import { endAllSessions, isAccountId, randomHex } from "@/lib/auth";
import { ADMIN_EMAIL } from "@/lib/admin";

export type Account = { id: string; email: string; name: string; passHash: string; googleSub: string; role: string };

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(email) ? email : null;
}

function cleanName(raw: unknown, email: string): string {
  const name = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().slice(0, 60) : "";
  return name || email.split("@")[0].slice(0, 60);
}

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 32, { N: 16384, r: 8, p: 1 }, (err, key) =>
      err ? reject(err) : resolve(key)),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, key] = stored.split(":");
  // Без збереженого хеша рахуємо однаково довго, щоб час відповіді нічого не видавав
  const expected = scheme === "scrypt" && key ? Buffer.from(key, "hex") : Buffer.alloc(32);
  const actual = await derive(password, Buffer.from(salt || "00", "hex"));
  return timingSafeEqual(actual, expected) && scheme === "scrypt";
}

export async function getAccount(id: string): Promise<Account | null> {
  const raw = (await redis.hgetall(KEYS.account(id))) as Record<string, unknown> | null;
  if (!raw?.email) return null;
  return {
    id,
    email: String(raw.email),
    name: String(raw.name ?? ""),
    passHash: String(raw.passHash ?? ""),
    googleSub: String(raw.googleSub ?? ""),
    role: String(raw.role ?? ""),
  };
}

export async function findByEmail(email: string): Promise<Account | null> {
  const id = await redis.get(KEYS.accountByEmail(email));
  return typeof id === "string" ? getAccount(id) : null;
}

/** null — пошту вже зайнято. */
export async function createAccount(input: {
  email: string; name?: unknown; passHash?: string; googleSub?: string; role?: string; deviceId?: unknown;
}): Promise<Account | null> {
  const id = `acc_${randomHex(16)}`;
  const { email, passHash = "", googleSub = "", role = "" } = input;
  const name = cleanName(input.name, email);

  // NX робить перевірку й бронювання адреси однією дією
  if (!(await redis.set(KEYS.accountByEmail(email), id, { nx: true }))) return null;

  const now = Date.now();
  try {
    const tx = redis.multi();
    // "g" попереду: sub з самих цифр клієнт Redis повернув би як неточне число
    tx.hset(KEYS.account(id), {
      email, name, createdAt: now,
      ...(passHash ? { passHash } : {}),
      ...(role ? { role } : {}),
      ...(googleSub ? { googleSub: `g${googleSub}` } : {}),
    });
    if (googleSub) tx.set(KEYS.accountByGoogle(googleSub), id);
    // Запис у спільному списку профілів, щоб /vocab і очищення словника бачили акаунт
    tx.hset(KEYS.users, { [id]: JSON.stringify({ label: name, firstSeen: now, lastSeen: now }) });
    await tx.exec();
  } catch (err) {
    await redis.del(KEYS.accountByEmail(email)).catch(() => undefined);
    throw err;
  }

  // Прогрес словника з цього пристрою; профіль пристрою лишається на місці
  const from = input.deviceId;
  if (isValidUserId(from) && !isAccountId(from)) {
    await redis.pipeline()
      .copy(KEYS.userKnown(from), KEYS.userKnown(id))
      .copy(KEYS.userProgress(from), KEYS.userProgress(id))
      .copy(KEYS.userCards(from), KEYS.userCards(id))
      .copy(KEYS.userDaily(from), KEYS.userDaily(id))
      .exec();
  }
  return { id, email, name, passHash, googleSub, role };
}

/** Перший вхід адміністратора за одноразовим посиланням; null — роль уже видано. */
export async function setupAdmin(email: string, password: string): Promise<Account | null> {
  const passHash = await hashPassword(password);
  const created = await createAccount({ email, name: "Admin", passHash, role: "admin" });
  if (created) return created;

  // Хтось уже зареєстрував цю пошту без перевірки: акаунт переходить власникові ключа
  const existing = await findByEmail(email);
  if (!existing) throw new Error("admin account is broken");
  if (existing.role === "admin") return null;
  await redis.hset(KEYS.account(existing.id), { passHash, role: "admin" });
  await endAllSessions(existing.id);
  return { ...existing, passHash, role: "admin" };
}

/** Вхід через Google: знайти за sub, інакше за підтвердженою поштою, інакше створити. */
export async function accountForGoogle(profile: {
  sub: string; email: string; name?: string; deviceId?: unknown;
}): Promise<Account> {
  const linked = await redis.get(KEYS.accountByGoogle(profile.sub));
  if (typeof linked === "string") {
    const account = await getAccount(linked);
    if (account?.email === ADMIN_EMAIL && account.role !== "admin") return linkGoogle(account, profile.sub);
    if (account) return account;
  }

  const existing = await findByEmail(profile.email);
  if (existing) return linkGoogle(existing, profile.sub);

  const created = await createAccount({
    email: profile.email, name: profile.name, googleSub: profile.sub, deviceId: profile.deviceId,
    // Google підтвердив, що це справді пошта адміністратора
    role: profile.email === ADMIN_EMAIL ? "admin" : "",
  });
  if (created) return created;

  // Паралельний запит встиг створити акаунт першим
  const raced = await findByEmail(profile.email);
  if (!raced) throw new Error("account creation conflict");
  return linkGoogle(raced, profile.sub);
}

/**
 * Пошту при реєстрації паролем ніхто не підтверджував, тож акаунт міг
 * створити хтось інший. Власник пошти, що ввійшов через Google, забирає
 * акаунт собі: старий пароль і всі відкриті сесії перестають діяти.
 */
async function linkGoogle(account: Account, sub: string): Promise<Account> {
  const role = account.email === ADMIN_EMAIL ? "admin" : "";
  await redis.multi()
    .hdel(KEYS.account(account.id), "passHash")
    .hset(KEYS.account(account.id), { googleSub: `g${sub}`, role })
    .set(KEYS.accountByGoogle(sub), account.id)
    .exec();
  await endAllSessions(account.id);
  return { ...account, passHash: "", googleSub: sub, role };
}
