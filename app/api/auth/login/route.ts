import { NextRequest, NextResponse } from "next/server";
import { clientIp, rateLimited, startSession } from "@/lib/auth";
import { findByEmail, normalizeEmail, PASSWORD_MAX, verifyPassword } from "@/lib/accounts";

const WINDOW_SEC = 15 * 60;

// POST /api/auth/login  { email, password }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = normalizeEmail(body?.email);
    const password = body?.password;

    if (!email) {
      return NextResponse.json({ error: "Перевірте адресу пошти.", field: "email" }, { status: 400 });
    }
    if (typeof password !== "string" || !password || password.length > PASSWORD_MAX) {
      return NextResponse.json({ error: "Введіть пароль.", field: "password" }, { status: 400 });
    }

    const ip = clientIp(req);
    const [byPair, byIp] = await Promise.all([
      rateLimited(`login:${ip}:${email}`, 10, WINDOW_SEC),
      rateLimited(`login:${ip}`, 60, WINDOW_SEC),
    ]);
    if (byPair || byIp) {
      return NextResponse.json({ error: "Забагато спроб входу. Спробуйте за 15 хвилин." }, { status: 429 });
    }

    const account = await findByEmail(email);
    if (account && !account.passHash) {
      return NextResponse.json({ error: "Для цієї пошти діє вхід через Google. Натисніть кнопку Google.", field: "email" }, { status: 401 });
    }
    if (!(await verifyPassword(password, account?.passHash || "")) || !account) {
      return NextResponse.json({ error: "Пошта або пароль не збігаються.", field: "password" }, { status: 401 });
    }

    const res = NextResponse.json({ user: { id: account.id, email, name: account.name } });
    await startSession(req, res, account.id);
    return res;
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json({ error: "Не вдалося увійти. Спробуйте ще раз за хвилину." }, { status: 500 });
  }
}
