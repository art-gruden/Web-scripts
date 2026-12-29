export type PageActivity = { opens: number; last: number; done: number; seconds: number };

const FIELDS: Record<string, keyof PageActivity> = { n: "opens", l: "last", d: "done", t: "seconds" };

/** Hash user:<id>:materials з полями "<літера>:<сторінка>" -> об'єкт за сторінками. */
export function parseMaterials(raw: unknown): Record<string, PageActivity> {
  const items: Record<string, PageActivity> = {};
  for (const [field, value] of Object.entries((raw as Record<string, unknown>) || {})) {
    const key = FIELDS[field[0]];
    if (!key || field[1] !== ":") continue;
    const item = (items[field.slice(2)] ||= { opens: 0, last: 0, done: 0, seconds: 0 });
    item[key] = Number(value) || 0;
  }
  return items;
}
