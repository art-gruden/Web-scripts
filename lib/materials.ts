import fs from "fs";
import path from "path";

export type Section = { id: string; title: string; sub: string; items: { f: string; t: string }[] };

/** Перелік матеріалів живе в public/topic.html; читаємо його лише під час збірки. */
export function readSections(): Section[] {
  const html = fs.readFileSync(path.join(process.cwd(), "public", "topic.html"), "utf8");
  const json = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
  if (!json) throw new Error("public/topic.html: блок даних не знайдено");
  return JSON.parse(json[1]).sections.map(({ id, title, sub, items }: Section) => ({
    id, title, sub, items: items.map(({ f, t }) => ({ f, t })),
  }));
}
