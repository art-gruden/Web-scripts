import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";

/**
 * Головна з завданнями — лише після входу. Щоб закрити ще якусь сторінку,
 * додайте її шлях у matcher (напр. "/trainer.html" або "/grammatik-aktiv/:path*").
 */
export const config = {
  // "/topic(.*)", а не "/topic.html": інакше /topic%2Ehtml обходить перевірку
  matcher: ["/topic(.*)"],
};

export async function middleware(req: NextRequest) {
  let userId: string | null = null;
  try {
    userId = await getSessionUserId(req);
  } catch (err) {
    console.error("middleware session check failed:", err);
  }
  if (userId) return NextResponse.next();

  const url = new URL("/login", req.url);
  url.searchParams.set("next", "/topic.html");
  return NextResponse.redirect(url);
}
