import { NextRequest, NextResponse } from "next/server";
import { redis, KEYS, isValidUserId, MATURE_DAYS } from "@/lib/redis";
import { mayUseProfile, forbidden } from "@/lib/auth";
import { DayStats, DueSummary } from "@/lib/types";
import {
  Card, CardKind, Grade, newCard, review, isDue,
  LEECH_THRESHOLD, previewIntervals,
} from "@/lib/fsrs";

export const dynamic = "force-dynamic";

const DAY_MS = 86400000;
const FORECAST_DAYS = 14;

/** Локальный день пользователя; смещение приходит с клиента в минутах. */
function dayKey(ts: number, tzOffsetMin: number): string {
  return new Date(ts - tzOffsetMin * 60000).toISOString().slice(0, 10);
}

function parseCard(raw: unknown, kind: CardKind): Card {
  if (!raw) return newCard(kind);
  try {
    const obj = (typeof raw === "string" ? JSON.parse(raw) : raw) as Partial<Card>;
    const base = newCard(obj.kind || kind);
    return {
      ...base,
      ...obj,
      kind: obj.kind || kind,
      log: Array.isArray(obj.log) ? obj.log : [],
    } as Card;
  } catch {
    return newCard(kind);
  }
}

function emptyDay(date: string): DayStats {
  return { date, reviews: 0, newCards: 0, timeMs: 0, grades: [0, 0, 0, 0] };
}

function parseDay(raw: unknown, date: string): DayStats {
  if (!raw) return emptyDay(date);
  try {
    const obj = (typeof raw === "string" ? JSON.parse(raw) : raw) as Partial<DayStats>;
    const grades = Array.isArray(obj.grades) && obj.grades.length === 4
      ? (obj.grades as [number, number, number, number])
      : ([0, 0, 0, 0] as [number, number, number, number]);
    return {
      date,
      reviews: Number(obj.reviews) || 0,
      newCards: Number(obj.newCards) || 0,
      timeMs: Number(obj.timeMs) || 0,
      grades,
    };
  } catch {
    return emptyDay(date);
  }
}

/**
 * POST /api/review
 * Body: { userId, wordId, grade: 1..4, durationMs, kind?, tzOffsetMin? }
 *
 * Один ответ на карточку: пересчитывает S и D, назначает дату следующего
 * показа и дописывает время раздумий в журнал дня.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const {
    userId, wordId, grade, durationMs = 0, kind = "RECOGNIZE", tzOffsetMin = 0,
  } = body as {
    userId?: string; wordId?: string; grade?: number;
    durationMs?: number; kind?: CardKind; tzOffsetMin?: number;
  };

  if (!isValidUserId(userId)) {
    return NextResponse.json({ error: "valid userId required" }, { status: 400 });
  }
  if (!(await mayUseProfile(req, userId))) return forbidden();
  if (!wordId || typeof wordId !== "string") {
    return NextResponse.json({ error: "wordId required" }, { status: 400 });
  }
  if (grade !== 1 && grade !== 2 && grade !== 3 && grade !== 4) {
    return NextResponse.json({ error: "grade must be 1..4" }, { status: 400 });
  }

  const now = Date.now();
  const stored = await redis.hget(KEYS.userCards(userId), wordId);
  const card = parseCard(stored, kind);
  const wasNew = card.state === "new";

  const outcome = review(card, grade as Grade, now, Number(durationMs) || 0);

  // Время и объём за локальный день — для лимита новых слов и статистики
  const key = dayKey(now, Number(tzOffsetMin) || 0);
  const day = parseDay(await redis.hget(KEYS.userDaily(userId), key), key);
  day.reviews += 1;
  day.timeMs += Math.max(0, Math.round(Number(durationMs) || 0));
  day.grades[(grade as Grade) - 1] += 1;
  if (wasNew) day.newCards += 1;

  const pipeline = redis.pipeline();
  pipeline.hset(KEYS.userCards(userId), { [wordId]: JSON.stringify(outcome.card) });
  pipeline.hset(KEYS.userDaily(userId), { [key]: JSON.stringify(day) });

  // Старый флаг «выучено» держим в согласии с планировщиком: слово считается
  // выученным, когда интервал дорос до зрелого, и снимается при провале.
  if (grade === 1) {
    pipeline.srem(KEYS.userKnown(userId), wordId);
  } else if (outcome.intervalDays >= MATURE_DAYS) {
    pipeline.sadd(KEYS.userKnown(userId), wordId);
  }
  pipeline.hincrby(KEYS.userProgress(userId), wordId, 1);
  await pipeline.exec();

  return NextResponse.json({
    ok: true,
    intervalDays: outcome.intervalDays,
    due: outcome.card.due,
    state: outcome.card.state,
    S: Number(outcome.card.S.toFixed(2)),
    D: Number(outcome.card.D.toFixed(2)),
    reps: outcome.card.reps,
    lapses: outcome.card.lapses,
    leech: outcome.leech,
    rPred: Number(outcome.rPred.toFixed(3)),
    mature: outcome.intervalDays >= MATURE_DAYS,
    preview: previewIntervals(outcome.card, outcome.card.due),
    day,
  });
}

/**
 * GET /api/review?userId=...&tzOffsetMin=...
 * Сводка планировщика: сколько карточек ждёт сейчас и сегодня, когда
 * ближайшее повторение, прогноз нагрузки на две недели, время за день.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") || "";
  const tzOffsetMin = Number(searchParams.get("tzOffsetMin")) || 0;

  if (!isValidUserId(userId)) {
    return NextResponse.json({ error: "valid userId required" }, { status: 400 });
  }
  if (!(await mayUseProfile(req, userId))) return forbidden();

  const now = Date.now();
  const [rawCards, rawDays] = await Promise.all([
    redis.hgetall(KEYS.userCards(userId)) as Promise<Record<string, unknown> | null>,
    redis.hgetall(KEYS.userDaily(userId)) as Promise<Record<string, unknown> | null>,
  ]);

  const cards = Object.entries(rawCards || {}).map(([id, raw]) => ({
    id, card: parseCard(raw, "RECOGNIZE"),
  }));

  // Конец локальных суток пользователя
  const todayKey = dayKey(now, tzOffsetMin);
  const endOfDay = new Date(`${todayKey}T23:59:59.999Z`).getTime() + tzOffsetMin * 60000;

  let dueNow = 0, dueToday = 0, learning = 0, leeches = 0, timeMs = 0, reviews = 0;
  let nextDue: number | null = null;
  const buckets = new Map<string, number>();

  for (const { card } of cards) {
    timeMs += card.timeMs || 0;
    reviews += card.reps || 0;
    if (card.lapses >= LEECH_THRESHOLD) leeches += 1;
    if (card.state === "relearning" || card.state === "learning") learning += 1;
    if (isDue(card, now)) dueNow += 1;
    else if (card.due <= endOfDay) dueToday += 1;
    if (card.due > now && (nextDue === null || card.due < nextDue)) nextDue = card.due;

    if (card.due > now && card.due <= now + FORECAST_DAYS * DAY_MS) {
      const k = dayKey(card.due, tzOffsetMin);
      buckets.set(k, (buckets.get(k) || 0) + 1);
    }
  }

  const forecast: { date: string; count: number }[] = [];
  for (let i = 0; i < FORECAST_DAYS; i++) {
    const k = dayKey(now + i * DAY_MS, tzOffsetMin);
    forecast.push({ date: k, count: (i === 0 ? dueNow + dueToday : buckets.get(k) || 0) });
  }

  const summary: DueSummary = {
    dueNow,
    dueToday: dueNow + dueToday,
    learning,
    leeches,
    nextDue,
    forecast,
    today: parseDay((rawDays || {})[todayKey], todayKey),
    totals: { reviews, timeMs, cards: cards.length },
  };

  return NextResponse.json(summary);
}
