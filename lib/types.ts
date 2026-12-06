export interface Word {
  id: string;
  de: string;           // немецкое слово
  ru: string;            // перевод на русский
  synonyms: string;     // синонимы на немецком
  explanation: string;  // объяснение на немецком
  topic: string;        // Номер и тема по книге (напр. "Kapitel 1 – Schule")
  createdAt: number;    // timestamp
}

export interface ImportResult {
  imported: number;
  skipped: number;
  errors: string[];
}

export interface WordWithProgress extends Word {
  known: boolean;
  seenCount: number;
  /** Состояние в планировщике; отсутствует у слов, которые ещё не показывали. */
  card?: CardBrief;
}

/** Сжатая проекция карточки для списка слов — без журнала повторений. */
export interface CardBrief {
  state: "new" | "learning" | "review" | "relearning";
  /** когда показать, ms */
  due: number;
  /** стабильность, дни */
  S: number;
  /** трудность 1..10 */
  D: number;
  reps: number;
  lapses: number;
  /** вероятность вспомнить прямо сейчас */
  r: number;
  /** суммарное время раздумий над карточкой, мс */
  timeMs: number;
  leech: boolean;
}

/** Сводка планировщика на сегодня. */
export interface DueSummary {
  dueNow: number;
  dueToday: number;
  learning: number;
  leeches: number;
  nextDue: number | null;
  /** прогноз нагрузки: сколько карточек вернётся в каждый из следующих дней */
  forecast: { date: string; count: number }[];
  today: DayStats;
  totals: { reviews: number; timeMs: number; cards: number };
}

export interface DayStats {
  date: string;
  reviews: number;
  newCards: number;
  timeMs: number;
  /** сколько раз поставлена каждая оценка: индекс 0 = оценка 1 */
  grades: [number, number, number, number];
}

export interface DeviceUser {
  userId: string;       // Fingerprint-based id, e.g. "fp_1a2b3c4d5e6f7a8b"
  label: string;        // "Chrome · macOS" or a name the user typed
  firstSeen: number;
  lastSeen: number;
  knownCount: number;   // words this device marked as learned
  seenCount: number;    // how many words it has looked at at least once
}
