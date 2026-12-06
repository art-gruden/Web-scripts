// Типы и категории для страницы /forum
export type Kategorie =
  | "Arbeitszeit"
  | "Büro & Arbeitsplatz"
  | "Kantine & Essen"
  | "Gesundheit & Sport"
  | "Geld & Kosten"
  | "Weiterbildung"
  | "Mobilität"
  | "Miteinander"
  | "Umwelt";

export interface Beispiel {
  label?: string;
  text: string;
}

export interface Thema {
  id: string;
  titel: string;
  kategorie: Kategorie;
  aufgabe: string;
  ru: string;
  pro: string[];
  contra: string[];
  beispiele: Beispiel[];
}

export const KATEGORIEN: Kategorie[] = [
  "Arbeitszeit",
  "Büro & Arbeitsplatz",
  "Kantine & Essen",
  "Gesundheit & Sport",
  "Geld & Kosten",
  "Weiterbildung",
  "Mobilität",
  "Miteinander",
  "Umwelt",
];
