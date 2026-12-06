// Структурная схема Forumsbeitrag

export interface Schritt {
  nr: number;
  name: string;
  ru: string;
  muster: string;
}

export const AUFBAU: Schritt[] = [
  {
    nr: 1,
    name: "Anrede",
    ru: "Обращение к коллегам, на «ihr». Одна строка, запятая в конце, потом с маленькой буквы или с новой строки.",
    muster: "Liebe Kolleginnen und Kollegen,",
  },
  {
    nr: 2,
    name: "Einleitung",
    ru: "Назови тему своими словами: что планируется и кем. Не копируй формулировку задания целиком — перефразируй.",
    muster:
      "habt ihr schon gehört, dass in unserer Firma in Zukunft im Großraumbüro gearbeitet werden soll?",
  },
  {
    nr: 3,
    name: "Meinung",
    ru: "Чёткая позиция: за, против или «в целом за, но». Сразу с причиной (weil / denn).",
    muster:
      "Ich finde den Vorschlag eigentlich gut, weil die Kommunikationswege kürzer sind.",
  },
  {
    nr: 4,
    name: "Beispiel / Erfahrung",
    ru: "Личный пример или наблюдение. Это то, чего нет в задании — экзаменатор видит самостоятельную мысль.",
    muster:
      "Aus meiner persönlichen Erfahrung kann ich sagen, dass neue Kollegen sich so schneller einarbeiten.",
  },
  {
    nr: 5,
    name: "Gegenseite",
    ru: "Контраргумент: признай минусы или мнение других. Без этого текст выглядит плоским.",
    muster:
      "Auf der anderen Seite wird es automatisch laut, wenn so viele Menschen in einem Raum sind.",
  },
  {
    nr: 6,
    name: "Vorschlag",
    ru: "Своё решение или компромисс, часто в Konjunktiv II (wäre, könnte, hätte).",
    muster:
      "Mein Vorschlag wäre, zusätzlich zwei Ruheräume einzurichten, in denen man ungestört arbeiten kann.",
  },
  {
    nr: 7,
    name: "Frage",
    ru: "Вопрос к коллегам — обязательный элемент форума.",
    muster: "Was denkt ihr darüber? Ich bin auf eure Meinungen gespannt.",
  },
  {
    nr: 8,
    name: "Gruß",
    ru: "Неформальная подпись и имя.",
    muster: "Viele Grüße\nMax",
  },
];

export const CHECKLISTE: { text: string; ru: string }[] = [
  { text: "Anrede an die Kollegen (ihr-Form)", ru: "Обращение к коллегам, не к начальству" },
  { text: "Thema in eigenen Worten genannt", ru: "Тема названа своими словами" },
  { text: "Eigene Meinung klar formuliert", ru: "Своё мнение сформулировано ясно" },
  { text: "Mindestens ein Beispiel / eigene Erfahrung", ru: "Есть личный пример" },
  { text: "Gegenargument eingeräumt", ru: "Есть контраргумент" },
  { text: "Konkreter Vorschlag (Konjunktiv II)", ru: "Есть конкретное предложение" },
  { text: "Frage an die Kollegen am Ende", ru: "В конце вопрос к коллегам" },
  { text: "Gruß und Name", ru: "Подпись" },
  { text: "Konnektoren variiert (nicht nur „und / aber“)", ru: "Разные коннекторы, не только und/aber" },
  { text: "Absätze gesetzt — kein Textblock", ru: "Текст разбит на абзацы" },
];

export const INFO = {
  aufgabe: "Aufgabe 58 — Schreiben: Forumsbeitrag",
  zeit: "ca. 35 Minuten (inkl. Notizen)",
  umfang: "ca. 150–200 Wörter (Orientierung, keine offizielle Vorgabe)",
  hinweis:
    "In der Prüfung wählst du eines von zwei Themen (A oder B). Die Aufgabe nennt nur den Vorschlag der Geschäftsleitung — Meinung, Beispiel, Gegenargument und Vorschlag musst du selbst liefern.",
};
