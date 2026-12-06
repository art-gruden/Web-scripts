/**
 * Планировщик повторений (FSRS-5) по исследованию
 * «Тренажёр немецких слов: алгоритм запоминания и повторений».
 *
 * Карточка описывается двумя числами: S — стабильность в днях (через сколько
 * вероятность вспомнить упадёт до 0,9) и D — трудность от 1 до 10.
 * Интервал считается из S под целевое удержание, а не из таблицы множителей.
 */

/** Веса w[0..20] — значения по умолчанию, подогнанные на открытом наборе журналов. */
export const W: number[] = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666,
  0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658,
  0.1542,
];

/** Форма кривой забывания; это же w[20]. */
export const DECAY = W[20];
/** Выводится из DECAY так, чтобы R(S, S) = 0,9. Руками не задаётся. */
export const FACTOR = Math.pow(0.9, -1 / DECAY) - 1;

export const S_MIN = 0.01;
export const S_MAX = 36500;
/** Один шаг доучивания, а не цепочка: иначе выходит массированное повторение. */
export const RELEARN_MINUTES = 10;
/** Чтобы пачка не возвращалась целиком в один день. */
export const FUZZ = 0.05;
/** Дальше дешевле переписать карточку, чем повторять. */
export const LEECH_THRESHOLD = 6;
/** Цена одного нового слова в карточках сегодняшнего дня. */
export const NEW_WORD_COST = 4;

export type CardKind = "RECOGNIZE" | "PRODUCE" | "GENDER" | "FORM";
export type CardState = "new" | "learning" | "review" | "relearning";
/** 1 — не вспомнил, 2 — с трудом, 3 — вспомнил, 4 — сразу. */
export type Grade = 1 | 2 | 3 | 4;

/** Целевое удержание: за узнавание не жалко платить пятью процентами риска. */
export const RETENTION: Record<CardKind, number> = {
  RECOGNIZE: 0.85,
  PRODUCE: 0.9,
  GENDER: 0.9,
  FORM: 0.9,
};

/** Активный навык ржавеет не так, как узнавание, и модель этого не видит. */
export const MAX_INTERVAL: Record<CardKind, number> = {
  RECOGNIZE: 365,
  PRODUCE: 180,
  GENDER: 365,
  FORM: 365,
};

export interface ReviewLogEntry {
  /** когда ответили, ms */
  ts: number;
  grade: Grade;
  /** сколько дней прошло с прошлого показа */
  t: number;
  /** что модель предсказывала на этот момент */
  rPred: number;
  /** сколько секунд человек думал над карточкой */
  sec: number;
}

export interface Card {
  kind: CardKind;
  state: CardState;
  /** стабильность в днях */
  S: number;
  /** трудность 1..10 */
  D: number;
  /** когда показать, ms */
  due: number;
  /** от чего считать t, ms */
  lastReview: number | null;
  reps: number;
  lapses: number;
  /** суммарное время раздумий, мс */
  timeMs: number;
  /** журнал для последующей подгонки весов под человека */
  log: ReviewLogEntry[];
}

const DAY_MS = 86400000;
/** Журнал нужен для подгонки весов; больше этого хранить незачем. */
const LOG_LIMIT = 40;

export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(Math.max(x, lo), hi);
}

export function newCard(kind: CardKind = "RECOGNIZE", now = Date.now()): Card {
  return {
    kind,
    state: "new",
    S: 0,
    D: 0,
    due: now,
    lastReview: null,
    reps: 0,
    lapses: 0,
    timeMs: 0,
    log: [],
  };
}

/** R(t, S) = (1 + f·t/S)^(−d) — вероятность вспомнить через t дней. */
export function retrievability(t: number, S: number): number {
  if (S <= 0) return 0;
  if (t <= 0) return 1;
  return Math.pow(1 + (FACTOR * t) / S, -DECAY);
}

/** I(r, S) = S/f · (r^(−1/d) − 1) — интервал под целевое удержание r. */
export function interval(S: number, retention: number): number {
  return (S / FACTOR) * (Math.pow(retention, -1 / DECAY) - 1);
}

/** S₀(g) = w[g−1]: 0,21 / 1,29 / 2,31 / 8,30 дня. */
export function initialStability(g: Grade): number {
  return clamp(W[g - 1], S_MIN, S_MAX);
}

/** D₀(g) = w₄ − e^(w₅(g−1)) + 1: 6,41 / 5,11 / 2,12 / 1,00. */
export function initialDifficulty(g: Grade): number {
  return clamp(W[4] - Math.exp(W[5] * (g - 1)) + 1, 1, 10);
}

/** D' = D − w₆(g−3)(10−D)/9, затем снос к D₀(4). */
export function nextDifficulty(D: number, g: Grade): number {
  const delta = D - W[6] * (g - 3) * ((10 - D) / 9);
  const reverted = W[7] * initialDifficulty(4) + (1 - W[7]) * delta;
  return clamp(reverted, 1, 10);
}

/** S' при успешном вспоминании: прирост гасят трудность, прочность и свежесть. */
export function stabilityOnRecall(D: number, S: number, R: number, g: Grade): number {
  const hard = g === 2 ? W[15] : 1; // штраф за «с трудом»
  const easy = g === 4 ? W[16] : 1; // бонус за «сразу»
  const growth =
    1 +
    hard *
      easy *
      Math.exp(W[8]) *
      (11 - D) *
      Math.pow(S, -W[9]) *
      (Math.exp(W[10] * (1 - R)) - 1);
  return clamp(S * growth, S_MIN, S_MAX);
}

/**
 * S'_f при провале. Главное свойство: память не обнуляется, а откатывается —
 * после долгого интервала остаётся заметный остаток.
 */
export function stabilityOnLapse(D: number, S: number, R: number): number {
  const decayed =
    W[11] *
    Math.pow(D, -W[12]) *
    (Math.pow(S + 1, W[13]) - 1) *
    Math.exp(W[14] * (1 - R));
  const ceiling = S / Math.exp(W[17] * W[18]);
  return clamp(Math.min(decayed, ceiling), S_MIN, S_MAX);
}

/** Повторение в тот же день почти не двигает S. */
export function stabilitySameDay(S: number, g: Grade): number {
  return clamp(S * Math.exp(W[17] * (g - 3 + W[18])), S_MIN, S_MAX);
}

export interface ReviewOutcome {
  card: Card;
  /** запланированный интервал в днях (0 для доучивания через 10 минут) */
  intervalDays: number;
  /** что модель предсказывала перед ответом */
  rPred: number;
  /** карточка исчерпала лимит провалов и требует переписывания */
  leech: boolean;
}

/**
 * Один ответ на карточку. now и durationMs приходят от вызывающего, чтобы
 * функция осталась чистой и тестируемой.
 */
export function review(
  card: Card,
  g: Grade,
  now = Date.now(),
  durationMs = 0,
  fuzzRandom = Math.random(),
): ReviewOutcome {
  const next: Card = { ...card, log: [...card.log] };
  let t = 0;
  let rPred = 1;

  if (next.state === "new" || next.lastReview === null) {
    next.S = initialStability(g);
    next.D = initialDifficulty(g);
    next.state = g === 1 ? "relearning" : "review";
    if (g === 1) next.lapses += 1;
  } else {
    t = (now - next.lastReview) / DAY_MS;
    rPred = retrievability(t, next.S);

    if (g === 1) {
      next.S = stabilityOnLapse(next.D, next.S, rPred);
      next.lapses += 1;
      next.state = "relearning";
    } else if (t < 1) {
      next.S = stabilitySameDay(next.S, g);
      next.state = "review";
    } else {
      next.S = stabilityOnRecall(next.D, next.S, rPred, g);
      next.state = "review";
    }
    next.D = nextDifficulty(next.D, g);
  }

  next.reps += 1;
  next.timeMs += Math.max(0, Math.round(durationMs));
  next.lastReview = now;

  let intervalDays = 0;
  if (next.state === "relearning") {
    next.due = now + RELEARN_MINUTES * 60000;
  } else {
    const raw = interval(next.S, RETENTION[next.kind]);
    const days = clamp(Math.round(raw), 1, MAX_INTERVAL[next.kind]);
    // размазывание ±5%, чтобы пачка не возвращалась одним днём
    const spread = 1 - FUZZ + fuzzRandom * FUZZ * 2;
    intervalDays = Math.max(1, Math.round(days * spread));
    next.due = now + intervalDays * DAY_MS;
  }

  next.log.push({
    ts: now,
    grade: g,
    t: Number(t.toFixed(4)),
    rPred: Number(rPred.toFixed(4)),
    sec: Number((Math.max(0, durationMs) / 1000).toFixed(1)),
  });
  if (next.log.length > LOG_LIMIT) next.log = next.log.slice(-LOG_LIMIT);

  return {
    card: next,
    intervalDays,
    rPred,
    leech: next.lapses >= LEECH_THRESHOLD,
  };
}

/** Интервалы, которые получит карточка за каждую из четырёх оценок. */
export function previewIntervals(
  card: Card,
  now = Date.now(),
): Record<Grade, number> {
  const out = {} as Record<Grade, number>;
  ([1, 2, 3, 4] as Grade[]).forEach((g) => {
    // fuzzRandom = 0.5 — середина разброса, чтобы подпись не прыгала
    out[g] = review(card, g, now, 0, 0.5).intervalDays;
  });
  return out;
}

/**
 * Очередь дня: сначала просроченные и горящие, потом остальные.
 * Сортировка по возрастанию R на момент сессии, а не по дате due — при
 * накопившемся долге это разные вещи.
 */
export function dueSort(cards: { card: Card }[], now = Date.now()) {
  return [...cards].sort((a, b) => {
    const ra = cardRetrievability(a.card, now);
    const rb = cardRetrievability(b.card, now);
    return ra - rb;
  });
}

export function cardRetrievability(card: Card, now = Date.now()): number {
  if (card.state === "new" || card.lastReview === null) return 0;
  return retrievability((now - card.lastReview) / DAY_MS, card.S);
}

export function isDue(card: Card, now = Date.now()): boolean {
  return card.state !== "new" && card.due <= now;
}

/** Сколько новых слов можно взять, чтобы завтрашняя очередь не выросла. */
export function newLimit(dailyBudget: number, reviewsToday: number): number {
  return Math.max(0, Math.floor((dailyBudget - reviewsToday) / NEW_WORD_COST));
}

export function formatInterval(days: number): string {
  if (days <= 0) return "10 мин";
  if (days === 1) return "1 день";
  if (days < 5) return `${days} дня`;
  if (days < 30) return `${days} дней`;
  const months = Math.round(days / 30);
  if (months < 12) return months === 1 ? "1 месяц" : months < 5 ? `${months} месяца` : `${months} месяцев`;
  const years = (days / 365).toFixed(days % 365 === 0 ? 0 : 1);
  return `${years} года`;
}
