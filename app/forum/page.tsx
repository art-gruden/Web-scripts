"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  MessageSquare, Search, Copy, Check, ChevronDown, ChevronUp, Shuffle,
  Play, Pause, RotateCcw, Eye, EyeOff, ListChecks, BookOpen, PenLine, AlertTriangle,
} from "lucide-react";
import { THEMEN, KATEGORIEN, type Kategorie, type Thema } from "./data";
import { REDEMITTEL, TYPISCHE_FEHLER } from "./redemittel";
import { AUFBAU, CHECKLISTE, INFO } from "./aufbau";

type Tab = "themen" | "aufbau" | "redemittel" | "ueben";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "themen", label: "Themen", icon: <MessageSquare size={14} /> },
  { id: "aufbau", label: "Aufbau", icon: <ListChecks size={14} /> },
  { id: "redemittel", label: "Redemittel", icon: <BookOpen size={14} /> },
  { id: "ueben", label: "Üben", icon: <PenLine size={14} /> },
];

const KAT_FARBE: Record<Kategorie, string> = {
  "Arbeitszeit": "var(--accent)",
  "Büro & Arbeitsplatz": "var(--accent2)",
  "Kantine & Essen": "var(--accent3)",
  "Gesundheit & Sport": "var(--green)",
  "Geld & Kosten": "var(--yellow)",
  "Weiterbildung": "#f472b6",
  "Mobilität": "#38bdf8",
  "Miteinander": "#a78bfa",
  "Umwelt": "#4ade80",
};

function woerter(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

// ============================================================
// Кнопка «скопировать»
// ============================================================
function CopyBtn({ text, label }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1200);
        } catch {
          /* ignore */
        }
      }}
      style={{
        display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px",
        borderRadius: 7, border: "1px solid var(--border)", background: "var(--surface2)",
        color: ok ? "var(--green)" : "var(--text2)", fontSize: "0.72rem", cursor: "pointer",
      }}
    >
      {ok ? <Check size={12} /> : <Copy size={12} />}
      {label ?? (ok ? "kopiert" : "kopieren")}
    </button>
  );
}

function KatBadge({ k }: { k: Kategorie }) {
  return (
    <span
      style={{
        fontSize: "0.65rem", fontWeight: 600, letterSpacing: "0.03em", padding: "2px 8px",
        borderRadius: 20, border: `1px solid ${KAT_FARBE[k]}44`, color: KAT_FARBE[k],
        background: `${KAT_FARBE[k]}14`, whiteSpace: "nowrap",
      }}
    >
      {k}
    </span>
  );
}

// ============================================================
// Карточка темы
// ============================================================
function ThemaCard({ t, offenInit }: { t: Thema; offenInit?: boolean }) {
  const [offen, setOffen] = useState(!!offenInit);
  const [bsp, setBsp] = useState(0);
  const beispiel = t.beispiele[bsp];

  return (
    <div
      className="fb-card"
      style={{
        background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12,
        overflow: "hidden", transition: "border-color .15s",
      }}
    >
      <button
        onClick={() => setOffen((o) => !o)}
        style={{
          width: "100%", textAlign: "left", background: "transparent", border: "none",
          padding: "14px 16px", cursor: "pointer", color: "var(--text)", display: "flex",
          gap: 12, alignItems: "flex-start",
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
            <KatBadge k={t.kategorie} />
            {t.beispiele.length > 1 && (
              <span style={{ fontSize: "0.65rem", color: "var(--text3)", fontFamily: "var(--mono)" }}>
                {t.beispiele.length} Muster
              </span>
            )}
          </div>
          <div style={{ fontSize: "0.95rem", fontWeight: 600, lineHeight: 1.35 }}>{t.titel}</div>
          <div style={{ fontSize: "0.78rem", color: "var(--text3)", marginTop: 4 }}>{t.ru}</div>
        </div>
        <span style={{ color: "var(--text3)", marginTop: 2 }}>
          {offen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </span>
      </button>

      {offen && (
        <div style={{ padding: "0 16px 16px" }}>
          {/* Aufgabe */}
          <div
            style={{
              background: "var(--bg2)", border: "1px solid var(--border)", borderLeft: "3px solid var(--accent)",
              borderRadius: 8, padding: "12px 14px", marginBottom: 14,
            }}
          >
            <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--accent)", fontWeight: 700, marginBottom: 6 }}>
              Aufgabe
            </div>
            <div style={{ fontSize: "0.86rem", lineHeight: 1.6 }}>{t.aufgabe}</div>
          </div>

          {/* Argumente */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, marginBottom: 14 }}>
            <div style={{ background: "var(--surface2)", borderRadius: 8, padding: "10px 12px", border: "1px solid var(--border)" }}>
              <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "var(--green)", marginBottom: 6 }}>+ Argumente dafür</div>
              <ul style={{ listStyle: "none", fontSize: "0.8rem", lineHeight: 1.7, color: "var(--text2)" }}>
                {t.pro.map((p, i) => <li key={i}>· {p}</li>)}
              </ul>
            </div>
            <div style={{ background: "var(--surface2)", borderRadius: 8, padding: "10px 12px", border: "1px solid var(--border)" }}>
              <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "var(--red)", marginBottom: 6 }}>− Argumente dagegen</div>
              <ul style={{ listStyle: "none", fontSize: "0.8rem", lineHeight: 1.7, color: "var(--text2)" }}>
                {t.contra.map((p, i) => <li key={i}>· {p}</li>)}
              </ul>
            </div>
          </div>

          {/* Musterlösung */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text3)", fontWeight: 700 }}>
              Lösungsbeispiel
            </div>
            {t.beispiele.length > 1 &&
              t.beispiele.map((b, i) => (
                <button
                  key={i}
                  onClick={() => setBsp(i)}
                  style={{
                    padding: "3px 10px", borderRadius: 6, fontSize: "0.7rem", cursor: "pointer",
                    border: "1px solid var(--border)",
                    background: bsp === i ? "var(--accent)" : "var(--surface2)",
                    color: bsp === i ? "#06131a" : "var(--text2)", fontWeight: 600,
                  }}
                >
                  {b.label ?? `Beispiel ${String.fromCharCode(65 + i)}`}
                </button>
              ))}
            <span style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ fontSize: "0.68rem", color: "var(--text3)", fontFamily: "var(--mono)" }}>
                {woerter(beispiel.text)} Wörter
              </span>
              <CopyBtn text={beispiel.text} />
            </span>
          </div>
          <div
            className="fb-musterText"
            style={{
              background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8,
              padding: "14px 16px", fontSize: "0.88rem", lineHeight: 1.75, color: "var(--text)",
            }}
          >
            {beispiel.text}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Вкладка «Темы»
// ============================================================
function TabThemen() {
  const [q, setQ] = useState("");
  const [kat, setKat] = useState<Kategorie | "">("");

  const liste = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return THEMEN.filter((t) => {
      if (kat && t.kategorie !== kat) return false;
      if (!needle) return true;
      return (
        t.titel.toLowerCase().includes(needle) ||
        t.aufgabe.toLowerCase().includes(needle) ||
        t.ru.toLowerCase().includes(needle) ||
        t.beispiele.some((b) => b.text.toLowerCase().includes(needle))
      );
    });
  }, [q, kat]);

  return (
    <>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 240px" }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: 11, color: "var(--text3)" }} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Suche: Thema, Stichwort, Redewendung…"
            style={{
              width: "100%", padding: "9px 12px 9px 34px", borderRadius: 9,
              border: "1.5px solid var(--border)", background: "var(--surface2)",
              color: "var(--text)", fontSize: "0.85rem", outline: "none",
            }}
          />
        </div>
        <span style={{ fontSize: "0.75rem", color: "var(--text3)", alignSelf: "center", fontFamily: "var(--mono)" }}>
          {liste.length} / {THEMEN.length}
        </span>
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
        <button
          onClick={() => setKat("")}
          style={{
            padding: "4px 11px", borderRadius: 20, fontSize: "0.7rem", cursor: "pointer", fontWeight: 600,
            border: "1px solid var(--border)",
            background: kat === "" ? "var(--surface3)" : "transparent",
            color: kat === "" ? "var(--text)" : "var(--text3)",
          }}
        >
          alle
        </button>
        {KATEGORIEN.map((k) => (
          <button
            key={k}
            onClick={() => setKat(kat === k ? "" : k)}
            style={{
              padding: "4px 11px", borderRadius: 20, fontSize: "0.7rem", cursor: "pointer", fontWeight: 600,
              border: `1px solid ${kat === k ? KAT_FARBE[k] : "var(--border)"}`,
              background: kat === k ? `${KAT_FARBE[k]}22` : "transparent",
              color: kat === k ? KAT_FARBE[k] : "var(--text3)",
            }}
          >
            {k}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {liste.map((t) => <ThemaCard key={t.id} t={t} />)}
        {liste.length === 0 && (
          <div style={{ textAlign: "center", padding: 40, color: "var(--text3)", fontSize: "0.85rem" }}>
            Nichts gefunden.
          </div>
        )}
      </div>
    </>
  );
}

// ============================================================
// Вкладка «Aufbau»
// ============================================================
function TabAufbau() {
  return (
    <>
      <div
        style={{
          background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12,
          padding: "14px 16px", marginBottom: 16, fontSize: "0.84rem", lineHeight: 1.65, color: "var(--text2)",
        }}
      >
        <div style={{ color: "var(--text)", fontWeight: 600, marginBottom: 6 }}>{INFO.aufgabe}</div>
        <div style={{ fontFamily: "var(--mono)", fontSize: "0.76rem", color: "var(--accent)", marginBottom: 8 }}>
          {INFO.zeit} · {INFO.umfang}
        </div>
        {INFO.hinweis}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
        {AUFBAU.map((s) => (
          <div
            key={s.nr}
            style={{
              display: "flex", gap: 12, background: "var(--surface)", border: "1px solid var(--border)",
              borderRadius: 10, padding: "12px 14px",
            }}
          >
            <div
              style={{
                width: 26, height: 26, borderRadius: 8, background: "var(--surface3)", color: "var(--accent)",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.78rem",
                fontWeight: 700, flexShrink: 0, fontFamily: "var(--mono)",
              }}
            >
              {s.nr}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: 3 }}>{s.name}</div>
              <div style={{ fontSize: "0.79rem", color: "var(--text3)", lineHeight: 1.6, marginBottom: 7 }}>{s.ru}</div>
              <div
                className="fb-musterText"
                style={{
                  fontSize: "0.83rem", color: "var(--accent)", fontStyle: "italic",
                  background: "var(--bg2)", borderRadius: 6, padding: "7px 10px", lineHeight: 1.6,
                }}
              >
                {s.muster}
              </div>
            </div>
          </div>
        ))}
      </div>

      <h2 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: 10, display: "flex", alignItems: "center", gap: 7 }}>
        <ListChecks size={16} style={{ color: "var(--green)" }} /> Checkliste
      </h2>
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", marginBottom: 24 }}>
        {CHECKLISTE.map((c, i) => (
          <div key={i} style={{ display: "flex", gap: 9, padding: "6px 0", borderBottom: i < CHECKLISTE.length - 1 ? "1px solid var(--border)" : "none" }}>
            <Check size={14} style={{ color: "var(--green)", flexShrink: 0, marginTop: 3 }} />
            <div>
              <div style={{ fontSize: "0.85rem" }}>{c.text}</div>
              <div style={{ fontSize: "0.74rem", color: "var(--text3)" }}>{c.ru}</div>
            </div>
          </div>
        ))}
      </div>

      <h2 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: 10, display: "flex", alignItems: "center", gap: 7 }}>
        <AlertTriangle size={16} style={{ color: "var(--yellow)" }} /> Typische Fehler
      </h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {TYPISCHE_FEHLER.map((f, i) => (
          <div key={i} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "11px 14px" }}>
            <div style={{ fontSize: "0.84rem", color: "var(--red)", textDecoration: "line-through", marginBottom: 3 }}>{f.falsch}</div>
            <div style={{ fontSize: "0.84rem", color: "var(--green)", marginBottom: 5 }}>{f.richtig}</div>
            <div style={{ fontSize: "0.75rem", color: "var(--text3)", lineHeight: 1.55 }}>{f.hinweis}</div>
          </div>
        ))}
      </div>
    </>
  );
}

// ============================================================
// Вкладка «Redemittel»
// ============================================================
function TabRedemittel() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {REDEMITTEL.map((b) => (
        <div key={b.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
            <h3 style={{ fontSize: "0.92rem", fontWeight: 700 }}>{b.titel}</h3>
            <span style={{ marginLeft: "auto" }}>
              <CopyBtn text={b.phrasen.join("\n")} label="alle" />
            </span>
          </div>
          <div style={{ fontSize: "0.77rem", color: "var(--text3)", marginBottom: 10, lineHeight: 1.55 }}>{b.ru}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {b.phrasen.map((p, i) => (
              <div
                key={i}
                className="fb-phrase"
                onClick={() => navigator.clipboard?.writeText(p)}
                title="klicken = kopieren"
                style={{
                  background: "var(--surface2)", borderRadius: 7, padding: "7px 11px",
                  fontSize: "0.84rem", lineHeight: 1.5, cursor: "pointer", transition: "background .12s",
                }}
              >
                {p}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// Вкладка «Üben» — тренировка с таймером
// ============================================================
function TabUeben() {
  const [themaId, setThemaId] = useState<string>(THEMEN[0].id);
  const thema = THEMEN.find((t) => t.id === themaId) ?? THEMEN[0];
  const [text, setText] = useState("");
  const [muster, setMuster] = useState(false);
  const [hilfe, setHilfe] = useState(false);
  const [checks, setChecks] = useState<boolean[]>(() => CHECKLISTE.map(() => false));

  const [sek, setSek] = useState(35 * 60);
  const [laeuft, setLaeuft] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // черновик хранится локально, чтобы не терялся при перезагрузке
  useEffect(() => {
    try {
      const d = localStorage.getItem("fb-draft-" + themaId);
      setText(d ?? "");
    } catch {
      setText("");
    }
    setMuster(false);
    setChecks(CHECKLISTE.map(() => false));
  }, [themaId]);

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem("fb-draft-" + themaId, text);
      } catch {
        /* ignore */
      }
    }, 600);
    return () => clearTimeout(id);
  }, [text, themaId]);

  useEffect(() => {
    if (laeuft) {
      timer.current = setInterval(() => setSek((s) => (s > 0 ? s - 1 : 0)), 1000);
    }
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [laeuft]);

  const mm = String(Math.floor(sek / 60)).padStart(2, "0");
  const ss = String(sek % 60).padStart(2, "0");
  const anzahl = woerter(text);

  const zufall = () => {
    const rest = THEMEN.filter((t) => t.id !== themaId);
    setThemaId(rest[Math.floor(Math.random() * rest.length)].id);
  };

  return (
    <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
        <select
          value={themaId}
          onChange={(e) => setThemaId(e.target.value)}
          style={{
            flex: "1 1 240px", padding: "9px 11px", borderRadius: 9, border: "1.5px solid var(--border)",
            background: "var(--surface2)", color: "var(--text)", fontSize: "0.84rem", outline: "none",
          }}
        >
          {THEMEN.map((t) => (
            <option key={t.id} value={t.id}>{t.titel}</option>
          ))}
        </select>
        <button
          onClick={zufall}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 13px", borderRadius: 9,
            border: "1px solid var(--border)", background: "var(--surface2)", color: "var(--text)",
            fontSize: "0.8rem", cursor: "pointer", fontWeight: 600,
          }}
        >
          <Shuffle size={14} /> Zufallsthema
        </button>
      </div>

      <div
        style={{
          background: "var(--bg2)", border: "1px solid var(--border)", borderLeft: "3px solid var(--accent)",
          borderRadius: 8, padding: "12px 14px", marginBottom: 12,
        }}
      >
        <div style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--accent)", fontWeight: 700, marginBottom: 6 }}>
          Thema: {thema.titel}
        </div>
        <div style={{ fontSize: "0.86rem", lineHeight: 1.6 }}>{thema.aufgabe}</div>
      </div>

      {/* Таймер и счётчик слов */}
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
        <div
          style={{
            fontFamily: "var(--mono)", fontSize: "1.3rem", fontWeight: 500, letterSpacing: "0.04em",
            color: sek === 0 ? "var(--red)" : sek < 300 ? "var(--yellow)" : "var(--text)",
            background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 9, padding: "6px 14px",
          }}
        >
          {mm}:{ss}
        </div>
        <button
          onClick={() => setLaeuft((l) => !l)}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 9,
            border: "none", background: laeuft ? "var(--surface3)" : "var(--accent)",
            color: laeuft ? "var(--text)" : "#06131a", fontSize: "0.8rem", fontWeight: 700, cursor: "pointer",
          }}
        >
          {laeuft ? <Pause size={14} /> : <Play size={14} />} {laeuft ? "Pause" : "Start"}
        </button>
        <button
          onClick={() => { setLaeuft(false); setSek(35 * 60); }}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 12px", borderRadius: 9,
            border: "1px solid var(--border)", background: "var(--surface2)", color: "var(--text2)",
            fontSize: "0.78rem", cursor: "pointer",
          }}
        >
          <RotateCcw size={13} /> 35:00
        </button>
        <span
          style={{
            marginLeft: "auto", fontFamily: "var(--mono)", fontSize: "0.8rem",
            color: anzahl >= 150 ? "var(--green)" : "var(--text3)",
          }}
        >
          {anzahl} Wörter
        </span>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={"Liebe Kolleginnen und Kollegen,\n\n…"}
        style={{
          width: "100%", minHeight: 300, padding: "14px 16px", borderRadius: 10,
          border: "1.5px solid var(--border)", background: "var(--surface)", color: "var(--text)",
          fontSize: "0.9rem", lineHeight: 1.75, outline: "none", resize: "vertical", marginBottom: 12,
        }}
      />

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        <button
          onClick={() => setHilfe((h) => !h)}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 9,
            border: "1px solid var(--border)", background: "var(--surface2)", color: "var(--text2)",
            fontSize: "0.78rem", cursor: "pointer",
          }}
        >
          {hilfe ? <EyeOff size={13} /> : <Eye size={13} />} Argumente {hilfe ? "ausblenden" : "anzeigen"}
        </button>
        <button
          onClick={() => setMuster((m) => !m)}
          style={{
            display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 9,
            border: "1px solid var(--border2)", background: muster ? "var(--surface3)" : "var(--surface2)",
            color: "var(--text)", fontSize: "0.78rem", cursor: "pointer", fontWeight: 600,
          }}
        >
          {muster ? <EyeOff size={13} /> : <Eye size={13} />} Musterlösung {muster ? "ausblenden" : "vergleichen"}
        </button>
      </div>

      {hilfe && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, marginBottom: 14 }}>
          <div style={{ background: "var(--surface2)", borderRadius: 8, padding: "10px 12px", border: "1px solid var(--border)" }}>
            <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "var(--green)", marginBottom: 6 }}>+ dafür</div>
            <ul style={{ listStyle: "none", fontSize: "0.8rem", lineHeight: 1.7, color: "var(--text2)" }}>
              {thema.pro.map((p, i) => <li key={i}>· {p}</li>)}
            </ul>
          </div>
          <div style={{ background: "var(--surface2)", borderRadius: 8, padding: "10px 12px", border: "1px solid var(--border)" }}>
            <div style={{ fontSize: "0.68rem", fontWeight: 700, color: "var(--red)", marginBottom: 6 }}>− dagegen</div>
            <ul style={{ listStyle: "none", fontSize: "0.8rem", lineHeight: 1.7, color: "var(--text2)" }}>
              {thema.contra.map((p, i) => <li key={i}>· {p}</li>)}
            </ul>
          </div>
        </div>
      )}

      {/* Самопроверка */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", marginBottom: 14 }}>
        <div style={{ fontSize: "0.8rem", fontWeight: 700, marginBottom: 8 }}>Selbstkontrolle</div>
        {CHECKLISTE.map((c, i) => (
          <label key={i} style={{ display: "flex", gap: 9, padding: "4px 0", cursor: "pointer", alignItems: "flex-start" }}>
            <input
              type="checkbox"
              checked={checks[i]}
              onChange={() => setChecks((cs) => cs.map((v, j) => (j === i ? !v : v)))}
              style={{ marginTop: 4, accentColor: "var(--green)" }}
            />
            <span style={{ fontSize: "0.83rem", color: checks[i] ? "var(--text3)" : "var(--text)", textDecoration: checks[i] ? "line-through" : "none" }}>
              {c.text}
            </span>
          </label>
        ))}
      </div>

      {muster && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {thema.beispiele.map((b, i) => (
            <div key={i}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text3)", fontWeight: 700 }}>
                  {b.label ?? `Lösungsbeispiel ${String.fromCharCode(65 + i)}`}
                </div>
                <span style={{ fontSize: "0.68rem", color: "var(--text3)", fontFamily: "var(--mono)" }}>{woerter(b.text)} Wörter</span>
                <span style={{ marginLeft: "auto" }}><CopyBtn text={b.text} /></span>
              </div>
              <div
                className="fb-musterText"
                style={{
                  background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 8,
                  padding: "14px 16px", fontSize: "0.87rem", lineHeight: 1.75,
                }}
              >
                {b.text}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// ============================================================
// Страница
// ============================================================
export default function ForumPage() {
  const [tab, setTab] = useState<Tab>("themen");

  return (
    <main style={{ maxWidth: 860, margin: "0 auto", padding: "24px 16px 64px" }}>
      <header style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 6 }}>
          <MessageSquare size={20} style={{ color: "var(--accent)" }} />
          <h1 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Forumsbeitrag</h1>
          <span style={{ fontSize: "0.7rem", fontFamily: "var(--mono)", color: "var(--text3)", border: "1px solid var(--border)", borderRadius: 6, padding: "2px 7px" }}>
            B2 Beruf
          </span>
        </div>
        <p style={{ fontSize: "0.83rem", color: "var(--text3)", lineHeight: 1.6 }}>
          {THEMEN.length} Themen mit Musterlösungen, Redemittel und Übungsmodus · Deutsch-Test für den Beruf B2
        </p>
      </header>

      <nav style={{ display: "flex", gap: 4, background: "var(--surface2)", borderRadius: 10, padding: 4, border: "1px solid var(--border)", marginBottom: 18, overflowX: "auto" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 7,
              border: "none", background: tab === t.id ? "var(--accent)" : "transparent",
              color: tab === t.id ? "#06131a" : "var(--text2)", fontSize: "0.8rem", fontWeight: 700,
              cursor: "pointer", whiteSpace: "nowrap",
            }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </nav>

      {tab === "themen" && <TabThemen />}
      {tab === "aufbau" && <TabAufbau />}
      {tab === "redemittel" && <TabRedemittel />}
      {tab === "ueben" && <TabUeben />}
    </main>
  );
}
