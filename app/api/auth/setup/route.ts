import { NextRequest, NextResponse } from "next/server";
import { clientIp, rateLimited, startSession } from "@/lib/auth";
import { PASSWORD_MAX, PASSWORD_MIN, setupAdmin } from "@/lib/accounts";
import { ADMIN_EMAIL, isSetupKey } from "@/lib/admin";

// POST /api/auth/setup { key, password } — перший вхід адміністратора
export async function POST(req: NextRequest) {
  try {
    const { key, password } = await req.json().catch(() => ({}));
    if (await rateLimited(`setup:${clientIp(req)}`, 20, 3600)) {
      return NextResponse.json({ error: "Забагато спроб. Спробуйте за годину." }, { status: 429 });
    }
    if (!isSetupKey(key)) {
      return NextResponse.json({ error: "Посилання недійсне. Перевірте, чи скопійовано його повністю." }, { status: 403 });
    }
    if (typeof password !== "string" || password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
      return NextResponse.json({ error: `Пароль має містити щонайменше ${PASSWORD_MIN} символів.` }, { status: 400 });
    }

    const account = await setupAdmin(ADMIN_EMAIL, password);
    if (!account) {
      return NextResponse.json({ error: "Пароль уже задано раніше, посилання більше не діє. Увійдіть з паролем." }, { status: 409 });
    }
    const res = NextResponse.json({ ok: true });
    await startSession(req, res, account.id);
    return res;
  } catch (err) {
    console.error("POST /api/auth/setup error:", err);
    return NextResponse.json({ error: "Не вдалося зберегти пароль. Спробуйте ще раз за хвилину." }, { status: 500 });
  }
}
