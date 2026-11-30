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
}

export interface DeviceUser {
  userId: string;       // Fingerprint-based id, e.g. "fp_1a2b3c4d5e6f7a8b"
  label: string;        // "Chrome · macOS" or a name the user typed
  firstSeen: number;
  lastSeen: number;
  knownCount: number;   // words this device marked as learned
  seenCount: number;    // how many words it has looked at at least once
}
