import { NextRequest, NextResponse } from "next/server";
import { clientIp, rateLimited, startSession } from "@/lib/auth";
import { ADMIN_EMAIL } from "@/lib/admin";
import { createAccount, findByEmail, hashPassword, normalizeEmail, PASSWORD_MAX, PASSWORD_MIN } from "@/lib/accounts";

// POST /api/auth/register  { email, password, name?, deviceId? }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = normalizeEmail(body?.email);
    const password = body?.password;

    if (!email) {
      return NextResponse.json({ error: "Перевірте адресу пошти.", field: "email" }, { status: 400 });
    }
    if (email === ADMIN_EMAIL) {
      return NextResponse.json({ error: "Для цієї пошти пароль задається за окремим посиланням адміністратора.", field: "email" }, { status: 403 });
    }
    if (typeof password !== "string" || password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
      return NextResponse.json({ error: `Пароль має містити щонайменше ${PASSWORD_MIN} символів.`, field: "password" }, { status: 400 });
    }
    if (await rateLimited(`register:${clientIp(req)}`, 30, 3600)) {
      return NextResponse.json({ error: "Забагато реєстрацій з цієї мережі. Спробуйте за годину." }, { status: 429 });
    }

    const account = await createAccount({
      email, name: body.name, passHash: await hashPassword(password), deviceId: body.deviceId,
    });
    if (!account) {
      const viaGoogle = !(await findByEmail(email))?.passHash;
      return NextResponse.json({
        error: viaGoogle
          ? "Ця пошта вже зареєстрована через Google. Увійдіть кнопкою Google."
          : "Ця пошта вже зареєстрована. Увійдіть зі своїм паролем.",
        field: "email",
      }, { status: 409 });
    }

    const res = NextResponse.json({ user: { id: account.id, email, name: account.name } });
    await startSession(req, res, account.id);
    return res;
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return NextResponse.json({ error: "Не вдалося створити акаунт. Спробуйте ще раз за хвилину." }, { status: 500 });
  }
}
