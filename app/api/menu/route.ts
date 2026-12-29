import { NextResponse } from "next/server";
import { readSections } from "@/lib/materials";

// Будується один раз під час збірки: на сервері файлів із public може не бути
export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({ sections: readSections().map(({ id, title, items }) => ({ id, title, items })) });
}
