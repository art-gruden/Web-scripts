// Redemittel для Forumsbeitrag (Deutsch-Test für den Beruf B2)

export interface RmBlock {
  id: string;
  titel: string;
  ru: string;
  phrasen: string[];
}

export const REDEMITTEL: RmBlock[] = [
  {
    id: "anrede",
    titel: "Anrede",
    ru: "Обращение. Всегда «ihr» — пишем коллегам, не начальству.",
    phrasen: [
      "Hallo zusammen,",
      "Hallo an alle,",
      "Guten Morgen an alle,",
      "Liebe Kolleginnen und Kollegen,",
      "Liebe Kolleginnen, liebe Kollegen,",
    ],
  },
  {
    id: "einleitung",
    titel: "Einleitung",
    ru: "Вступление: назови тему своими словами (не переписывай задание дословно).",
    phrasen: [
      "Auch ich möchte meine Meinung zum Thema … äußern.",
      "Auch ich möchte heute in unserem Blog etwas zum Thema … schreiben.",
      "Habt ihr schon gehört, dass wir in Zukunft … sollen?",
      "Ich habe gehört, dass in unserer Firma in Zukunft …",
      "Gerade habe ich gelesen, dass …",
      "In Zukunft sollen wir … Dafür ist … aber nicht mehr kostenlos.",
      "Da dies uns alle betrifft, ist es wichtig, darüber in unserem Blog zu schreiben.",
    ],
  },
  {
    id: "meinung",
    titel: "Meinung darstellen",
    ru: "Своя позиция. Один-два таких оборота — достаточно, не повторяй «ich finde» пять раз.",
    phrasen: [
      "Meiner Meinung nach ist das eine / keine gute Idee, weil …",
      "Ich finde die Idee / den Vorschlag / die Entscheidung (nicht) gut, weil …",
      "Ich halte das für eine gute / keine gute Entscheidung.",
      "Ich bin mit dem Vorschlag (nicht) einverstanden, weil …",
      "Ich bin dafür / dagegen, dass …",
      "Ich bin der Ansicht / der Überzeugung, dass …",
      "Ich halte das für außerordentlich problematisch.",
      "Ich freue mich / ärgere mich über diese Entscheidung, denn …",
    ],
  },
  {
    id: "beispiel",
    titel: "Beispiel & eigene Erfahrung",
    ru: "Личный пример — обязательный элемент: он показывает, что ты не просто пересказываешь задание.",
    phrasen: [
      "Aus meiner persönlichen Erfahrung kann ich sagen, dass …",
      "Ich habe die Erfahrung gemacht, dass …",
      "Ich persönlich habe eher positive / negative Erfahrungen gemacht.",
      "Zum Beispiel kommen viele Kollegen und auch ich mit dem Fahrrad.",
      "Eine Kollegin von mir war davon gar nicht begeistert, weil …",
      "Nachdem ich … gemacht hatte, …",
      "Bei uns in der Abteilung ist es so, dass …",
    ],
  },
  {
    id: "abwaegen",
    titel: "Abwägen: Vorteile und Nachteile",
    ru: "Взвешивание «за» и «против» — ядро текста. Используй парные конструкции.",
    phrasen: [
      "Einerseits … , andererseits …",
      "Auf der einen Seite … , auf der anderen Seite …",
      "Ein Vorteil ist, dass … , ein Nachteil ist aber, dass …",
      "Ein großer Vorteil / Nachteil wäre, dass …",
      "Dafür spricht, dass … Als Gegenargument lässt sich anführen, dass …",
      "Dazu kommt noch, dass …",
      "Außerdem / Darüber hinaus / Ferner …",
      "Das führt dazu, dass …",
      "Das hat zur Folge, dass …",
      "In meinen Augen überwiegen die Vorteile / Nachteile.",
    ],
  },
  {
    id: "gegenseite",
    titel: "Gegenseite einräumen",
    ru: "Признать точку зрения других — показывает уровень B2.",
    phrasen: [
      "Zwar verstehe ich, dass einige Kollegen …, aber ich …",
      "Allerdings kann ich auch verstehen, wenn manche …",
      "Man sollte aber auch bedenken, dass …",
      "Es darf dabei jedoch nicht vergessen werden, dass …",
      "Ich frage mich aber, ob es richtig ist, … zu …",
      "Es stimmt schon, dass … , aber …",
      "Es klingt zunächst gut, dass … , aber …",
      "Trotz einiger Nachteile finde ich es richtig, dass …",
    ],
  },
  {
    id: "vorschlag",
    titel: "Vorschlag / Lösung",
    ru: "Своё предложение — за него дают баллы. Часто используется Konjunktiv II.",
    phrasen: [
      "Ich hätte den Vorschlag, dass …",
      "Mein Vorschlag wäre, … zu …",
      "Deshalb schlage ich vor, … zu …",
      "Eine andere Möglichkeit wäre, dass …",
      "Sinnvoll wäre es, … zu …",
      "Besser wäre ein Kompromiss: …",
      "Wir könnten uns auf einen Kompromiss einigen: …",
      "Wichtig wäre mir außerdem, dass …",
      "Am besten sprechen wir noch einmal mit dem Chef / dem Betriebsrat darüber.",
      "Wir müssen eine andere / bessere Lösung finden.",
    ],
  },
  {
    id: "schluss",
    titel: "Frage an die Kollegen & Schluss",
    ru: "Финальный вопрос обязателен — это форум, ты ждёшь ответов.",
    phrasen: [
      "Was denkt ihr darüber?",
      "Was meint ihr? / Wie findet ihr das? / Was haltet ihr davon?",
      "Was ist eure Meinung zu dem Thema?",
      "Ich bin auf eure Meinungen gespannt.",
      "Ich bin gespannt auf eure Beiträge.",
      "Ich freue mich, eure Meinungen zu dem Thema zu lesen.",
      "Schreibt doch mal, was ihr darüber denkt. Es würde mich freuen, etwas von euch zu hören.",
      "Ich bin schon auf eure Vorschläge und Ideen gespannt.",
    ],
  },
  {
    id: "gruss",
    titel: "Gruß",
    ru: "Подпись: неформально, с именем.",
    phrasen: ["Viele Grüße", "Liebe Grüße", "Grüße", "Gruß", "Eure Genia / Euer Max"],
  },
];

export interface Fehler {
  falsch: string;
  richtig: string;
  hinweis: string;
}

export const TYPISCHE_FEHLER: Fehler[] = [
  {
    falsch: "Ich möchte meine Meinung außen.",
    richtig: "Ich möchte meine Meinung äußern.",
    hinweis: "äußern — глагол; «außen» = снаружи. Частая ошибка в образцах.",
  },
  {
    falsch: "Die Geschäftsführung der Meinung, dass …",
    richtig: "Die Geschäftsführung ist der Meinung, dass …",
    hinweis: "Не теряй глагол-связку sein.",
  },
  {
    falsch: "Ich bin in der Meinung, dass …",
    richtig: "Ich bin der Meinung, dass …",
    hinweis: "Без предлога: der Meinung sein / der Ansicht sein.",
  },
  {
    falsch: "weil wir haben viel Arbeit",
    richtig: "weil wir viel Arbeit haben",
    hinweis: "В Nebensatz с weil / dass / obwohl глагол уходит в конец.",
  },
  {
    falsch: "Ich bin damit einverstanden, dass Überstunden reduziert werden, denke aber nicht, dass man sie ganz verbieten sollte.",
    richtig: "— так правильно —",
    hinweis: "Образец хорошей B2-конструкции: согласие + ограничение в одном предложении.",
  },
  {
    falsch: "Man sollte aber auch bedenken dass …",
    richtig: "Man sollte aber auch bedenken, dass …",
    hinweis: "Перед dass всегда запятая.",
  },
  {
    falsch: "Sehr geehrte Damen und Herren, … (im Forumsbeitrag)",
    richtig: "Hallo zusammen, / Liebe Kolleginnen und Kollegen,",
    hinweis: "Forumsbeitrag — для коллег, на «ihr». Формальное обращение и «Sie» — это задание про Beschwerde.",
  },
  {
    falsch: "Текст без вопроса в конце",
    richtig: "Was denkt ihr darüber? Ich bin auf eure Meinungen gespannt.",
    hinweis: "Отсутствие обращения к коллегам в конце стоит баллов за Kommunikation.",
  },
];
