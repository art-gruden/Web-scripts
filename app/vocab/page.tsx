"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  BookOpen, Upload, Plus, X, Check, ChevronLeft, ChevronRight,
  Trash2, Search, Filter, RotateCcw, Loader2, FileText,
  Brain, List, Eye, EyeOff, AlertCircle, CheckCircle2,
  Fingerprint, Users, Copy, RefreshCw, Save, DownloadCloud,
  Clock, Bell, BellOff, Timer, Flame, CalendarClock,
} from "lucide-react";
import { WordWithProgress, DeviceUser, DueSummary } from "@/lib/types";
import { formatInterval, newLimit, NEW_WORD_COST } from "@/lib/fsrs";
import {
  resolveDeviceIdentity, describeDevice, getDeviceName, setDeviceName,
  overrideDeviceId, legacyAdoptOffered, markLegacyAdoptOffered, USER_ID_RE,
} from "@/lib/fingerprint";

type Tab = "flashcards" | "list" | "import" | "add";

/**
 * Режим колоды. «К повторению» — то, что назначил планировщик, и порядок
 * внутри него по возрастанию R: сначала то, что вот-вот забудется.
 */
type FcMode = "due" | "new" | "unknown" | "all";

export default function Home() {
  const [tab, setTab] = useState<Tab>("flashcards");
  const [words, setWords] = useState<WordWithProgress[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [selectedTopic, setSelectedTopic] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Device identity (browser fingerprint) — one progress profile per device
  const [userId, setUserId] = useState<string>("");
  const [deviceLabel, setDeviceLabel] = useState<string>("");
  // Після входу прогрес ведеться на акаунт, а не на відбиток браузера
  const [isAccount, setIsAccount] = useState(false);
  // Добавлять, импортировать и удалять слова может только администратор (проверяет и сервер)
  const [canEdit, setCanEdit] = useState(false);
  const [showDevices, setShowDevices] = useState(false);
  const [devices, setDevices] = useState<DeviceUser[]>([]);
  const [legacy, setLegacy] = useState<{ userId: string; knownCount: number } | null>(null);
  const [devBusy, setDevBusy] = useState(false);

  // Flashcard state
  const [fcQueue, setFcQueue] = useState<WordWithProgress[]>([]);
  const [fcIndex, setFcIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [fcFilter, setFcFilter] = useState<FcMode>("due");
  const [fcSession, setFcSession] = useState({
    seen: 0,
    known: 0,
    timeMs: 0,
    grades: [0, 0, 0, 0] as number[],
  });

  // Планировщик: сводка по срокам и времени
  const [due, setDue] = useState<DueSummary | null>(null);
  const [dailyBudget, setDailyBudget] = useState(120);
  const [notifyOn, setNotifyOn] = useState(false);
  const [notifyState, setNotifyState] = useState<NotificationPermission | "unsupported">("default");
  // Сколько человек думал над текущей карточкой
  const cardShownAt = useRef<number>(0);
  const [elapsed, setElapsed] = useState(0);
  const [lastResult, setLastResult] = useState<{ de: string; days: number; state: string; leech: boolean } | null>(null);
  // Очередь карточек пересобирается только по этой версии, а не по words:
  // markProgress заменяет words на каждый ответ, и пересборка сбрасывала бы
  // и позицию в колоде, и счётчик сессии.
  const [queueVersion, setQueueVersion] = useState(0);
  const wordsRef = useRef<WordWithProgress[]>([]);

  // Import state
  const [importText, setImportText] = useState("");
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Add word state
  const [addForm, setAddForm] = useState({ de: "", ru: "", synonyms: "", explanation: "", topic: "" });
  const [adding, setAdding] = useState(false);
  const [addSuccess, setAddSuccess] = useState(false);

  // Resolve this browser's fingerprint once, then register it as a profile
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [device, account] = await Promise.all([
        resolveDeviceIdentity(),
        fetch("/api/auth/me").then((r) => r.json()).then((d) => d.user).catch(() => null),
      ]);
      if (cancelled) return;
      const identity = account ? { id: account.id as string, label: account.name as string } : device;
      setIsAccount(!!account);
      setCanEdit(!!account?.admin);
      setUserId(identity.id);
      setDeviceLabel(identity.label);
      try {
        await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: identity.id, label: identity.label }),
        });
      } catch (e) {
        console.error(e);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Load the shared word list with this device's own progress attached
  const loadWords = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ userId });
      if (selectedTopic) params.set("topic", selectedTopic);
      const res = await fetch(`/api/words?${params}`);
      const data = await res.json();
      setWords(data.words || []);
      wordsRef.current = data.words || [];
      setTopics(data.topics || []);
      setQueueVersion((v) => v + 1);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [selectedTopic, userId]);

  useEffect(() => { loadWords(); }, [loadWords]);

  // Profiles of all devices that train with this dictionary
  const loadDevices = useCallback(async () => {
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      setDevices(data.users || []);
      setLegacy(data.legacy || null);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => { if (userId) loadDevices(); }, [userId, loadDevices]);
  useEffect(() => { if (showDevices) loadDevices(); }, [showDevices, loadDevices]);

  // Сводка планировщика: что уже ждёт, что вернётся, сколько времени ушло
  const loadDue = useCallback(async () => {
    if (!userId) return;
    try {
      const params = new URLSearchParams({
        userId,
        tzOffsetMin: String(-new Date().getTimezoneOffset()),
      });
      const res = await fetch(`/api/review?${params}`);
      if (!res.ok) return;
      setDue(await res.json());
    } catch (e) {
      console.error(e);
    }
  }, [userId]);

  useEffect(() => { if (userId) loadDue(); }, [userId, loadDue]);

  // Бюджет карточек в день и согласие на напоминания живут на устройстве
  useEffect(() => {
    try {
      const b = parseInt(localStorage.getItem("vocab:dailyBudget") || "");
      if (b > 0) setDailyBudget(b);
      setNotifyOn(localStorage.getItem("vocab:notify") === "1");
    } catch { /* приватный режим без хранилища */ }
    if (typeof Notification === "undefined") setNotifyState("unsupported");
    else setNotifyState(Notification.permission);
  }, []);

  function saveBudget(value: number) {
    const v = Math.max(10, Math.min(1000, Math.round(value) || 120));
    setDailyBudget(v);
    try { localStorage.setItem("vocab:dailyBudget", String(v)); } catch { /* ignore */ }
  }

  async function toggleNotify() {
    if (typeof Notification === "undefined") return;
    if (notifyOn) {
      setNotifyOn(false);
      try { localStorage.setItem("vocab:notify", "0"); } catch { /* ignore */ }
      return;
    }
    let perm = Notification.permission;
    if (perm === "default") perm = await Notification.requestPermission();
    setNotifyState(perm);
    if (perm !== "granted") return;
    setNotifyOn(true);
    try { localStorage.setItem("vocab:notify", "1"); } catch { /* ignore */ }
  }

  // Сообщаем о повторении: при заходе — если карточки уже ждут, и по таймеру —
  // когда подойдёт срок ближайшей. Браузер шлёт такое, пока открыта вкладка.
  useEffect(() => {
    if (!notifyOn || notifyState !== "granted" || !due) return;

    const notify = (body: string) => {
      try {
        new Notification("Deutsch Vokabeln", { body, tag: "vocab-due", icon: "/favicon.ico" });
      } catch (e) {
        console.error(e);
      }
    };

    let timer: ReturnType<typeof setTimeout> | undefined;

    if (due.dueNow > 0) {
      // не напоминать повторно чаще раза в три часа
      const last = Number(localStorage.getItem("vocab:lastNotify") || 0);
      if (Date.now() - last > 3 * 3600_000) {
        notify(`К повторению ${due.dueNow} ${plural(due.dueNow, "карточка", "карточки", "карточек")}`);
        try { localStorage.setItem("vocab:lastNotify", String(Date.now())); } catch { /* ignore */ }
      }
    } else if (due.nextDue) {
      const wait = due.nextDue - Date.now();
      // таймеры дольше шести часов не ставим: вкладку всё равно перезагрузят
      if (wait > 0 && wait < 6 * 3600_000) {
        timer = setTimeout(() => {
          notify("Подошёл срок повторения — карточки ждут");
          loadDue();
        }, wait + 1000);
      }
    }

    return () => { if (timer) clearTimeout(timer); };
  }, [notifyOn, notifyState, due, loadDue]);

  // Счётчик в заголовке вкладки, чтобы очередь была видна без переключения
  useEffect(() => {
    const n = due?.dueNow || 0;
    document.title = n > 0 ? `(${n}) Deutsch Vokabeln` : "Deutsch Vokabeln";
  }, [due?.dueNow]);

  const myKnownOnServer = devices.find((d) => d.userId === userId)?.knownCount ?? 0;
  const showAdoptHint =
    !!legacy && legacy.knownCount > 0 && myKnownOnServer === 0 &&
    !isAccount && userId !== legacy.userId && !legacyAdoptOffered();

  async function adoptLegacy() {
    if (!legacy) return;
    setDevBusy(true);
    try {
      await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "adopt", from: legacy.userId, label: deviceLabel }),
      });
      markLegacyAdoptOffered();
      await Promise.all([loadWords(), loadDevices()]);
    } catch (e) {
      console.error(e);
    } finally {
      setDevBusy(false);
    }
  }

  async function resetMyProgress() {
    if (!confirm("Сбросить ваш прогресс? Слова останутся, отметки «выучено» исчезнут.")) return;
    setDevBusy(true);
    try {
      await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "reset", label: deviceLabel }),
      });
      await Promise.all([loadWords(), loadDevices()]);
    } catch (e) {
      console.error(e);
    } finally {
      setDevBusy(false);
    }
  }

  async function saveDeviceLabel(name: string) {
    setDeviceName(name);
    const label = name.trim() || describeDevice();
    setDeviceLabel(label);
    setDevBusy(true);
    try {
      await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, label }),
      });
      await loadDevices();
    } finally {
      setDevBusy(false);
    }
  }

  function switchProfile(id: string) {
    if (!overrideDeviceId(id.trim())) {
      alert("ID должен быть из 3-64 символов: латиница, цифры, дефис, подчёркивание.");
      return;
    }
    location.reload();
  }

  // Новая колода нужна только при загрузке слов, смене темы, смене фильтра
  // или по кнопке «Заново» — ответы на карточки её не трогают.
  useEffect(() => {
    setFcQueue(buildQueue(wordsRef.current, fcFilter, dailyBudget, due));
    setFcIndex(0);
    setRevealed(false);
    setFcSession({ seen: 0, known: 0, timeMs: 0, grades: [0, 0, 0, 0] });
    setLastResult(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queueVersion, fcFilter, dailyBudget]);

  wordsRef.current = words;

  const currentCard = fcQueue[fcIndex];

  // Отсчёт времени на карточку начинается, когда она показана
  useEffect(() => {
    cardShownAt.current = Date.now();
    setElapsed(0);
    if (!currentCard) return;
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - cardShownAt.current) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [currentCard?.id]);

  // Клавиатура: пробел — показать, 1..4 — оценка. Руки не уходят с цифр.
  useEffect(() => {
    if (tab !== "flashcards") return;
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (!currentCard) return;
      if (!revealed && (e.code === "Space" || e.key === "Enter")) {
        e.preventDefault();
        setRevealed(true);
        return;
      }
      if (revealed && e.key >= "1" && e.key <= "4") {
        e.preventDefault();
        handleGrade(Number(e.key) as 1 | 2 | 3 | 4);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, revealed, currentCard?.id]);


  async function markProgress(wordId: string, action: "know" | "unsee" | "seen") {
    await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, wordId, action }),
    });
    setWords((prev) =>
      prev.map((w) =>
        w.id === wordId
          ? {
              ...w,
              known: action === "know" ? true : action === "unsee" ? false : w.known,
              seenCount: w.seenCount + (action === "seen" ? 1 : 0),
            }
          : w
      )
    );
  }

  /**
   * Ответ на карточку оценкой 1..4. Время раздумий уходит на сервер вместе с
   * оценкой: планировщику оно не нужно, а статистике и журналу — нужно.
   */
  async function handleGrade(grade: 1 | 2 | 3 | 4) {
    if (!currentCard) return;
    const card = currentCard;
    const durationMs = Date.now() - cardShownAt.current;

    setFcSession((prev) => {
      const grades = [...prev.grades];
      grades[grade - 1] += 1;
      return {
        seen: prev.seen + 1,
        known: prev.known + (grade >= 3 ? 1 : 0),
        timeMs: prev.timeMs + durationMs,
        grades,
      };
    });
    nextCard();

    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          wordId: card.id,
          grade,
          durationMs,
          kind: "RECOGNIZE",
          tzOffsetMin: -new Date().getTimezoneOffset(),
        }),
      });
      if (!res.ok) return;
      const data = await res.json();

      setLastResult({
        de: card.de,
        days: data.intervalDays,
        state: data.state,
        leech: !!data.leech,
      });

      // держим список в согласии с сервером, не перезагружая его целиком
      setWords((prev) =>
        prev.map((w) =>
          w.id === card.id
            ? {
                ...w,
                known: data.mature ? true : grade === 1 ? false : w.known,
                seenCount: w.seenCount + 1,
                card: {
                  state: data.state,
                  due: data.due,
                  S: data.S,
                  D: data.D,
                  reps: data.reps,
                  lapses: data.lapses,
                  r: 1,
                  timeMs: (w.card?.timeMs || 0) + durationMs,
                  leech: !!data.leech,
                },
              }
            : w
        )
      );
      loadDue();
    } catch (e) {
      console.error(e);
    }
  }

  function nextCard() {
    setRevealed(false);
    setFcIndex((i) => i + 1);
  }

  function prevCard() {
    setRevealed(false);
    setFcIndex((i) => Math.max(0, i - 1));
  }

  function restartFlashcards() {
    setQueueVersion((v) => v + 1);
  }

  // Import
  async function handleImport() {
    if (!importText.trim()) return;
    setImporting(true);
    setImportResult(null);
    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: importText }),
      });
      const data = await res.json();
      setImportResult(data);
      if (data.imported > 0) {
        await loadWords();
        setImportText("");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setImporting(false);
    }
  }

  // Wipe the dictionary before loading a new one. Word ids change on import,
  // so the learned-word sets are cleared together with the words.
  const [wiping, setWiping] = useState(false);

  async function handleWipeDictionary() {
    if (totalCount === 0) return;
    const first = confirm(
      `Удалить все слова из базы (${totalCount})?\n\n` +
      "Вместе с ними будут сброшены отметки «выучено» у всех устройств — " +
      "после импорта у слов новые идентификаторы, и старые отметки всё равно не совпадут.\n\n" +
      "Действие необратимо."
    );
    if (!first) return;
    if (!confirm("Точно удалить? Отменить будет нельзя.")) return;

    setWiping(true);
    try {
      const res = await fetch("/api/words?all=1&progress=1", { method: "DELETE" });
      const data = await res.json();
      await Promise.all([loadWords(), loadDevices()]);
      alert(`Удалено слов: ${data.deleted ?? 0}. Профилей очищено: ${data.clearedProfiles ?? 0}.`);
    } catch (e) {
      console.error(e);
      alert("Не удалось очистить словарь — подробности в консоли.");
    } finally {
      setWiping(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setImportText(ev.target?.result as string);
    reader.readAsText(file, "UTF-8");
  }

  // Add single word
  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!addForm.de || !addForm.ru) return;
    setAdding(true);
    try {
      await fetch("/api/words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      setAddForm({ de: "", ru: "", synonyms: "", explanation: "", topic: "" });
      setAddSuccess(true);
      setTimeout(() => setAddSuccess(false), 2500);
      await loadWords();
    } catch (e) {
      console.error(e);
    } finally {
      setAdding(false);
    }
  }

  // Delete word
  async function handleDelete(id: string) {
    if (!confirm("Удалить слово?")) return;
    await fetch(`/api/words?id=${id}`, { method: "DELETE" });
    setWords((prev) => prev.filter((w) => w.id !== id));
  }

  // Filtered list
  const filteredWords = words.filter((w) => {
    const q = search.toLowerCase();
    return !q || w.de.toLowerCase().includes(q) || w.ru.toLowerCase().includes(q);
  });

  // Сколько слов в каждом режиме колоды — для подписей на переключателе
  const nowTs = Date.now();
  const queueCounts = {
    due: words.filter((w) => isCardDue(w, nowTs)).length,
    new: words.filter((w) => !w.card).length,
    unknown: words.filter((w) => !w.known).length,
    all: words.length,
  };

  const knownCount = words.filter((w) => w.known).length;
  const totalCount = words.length;
  const unknownCount = totalCount - knownCount;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      {/* Header */}
      <header style={{
        background: "var(--bg2)",
        borderBottom: "1px solid var(--border)",
        padding: "0 20px",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ maxWidth: 900, margin: "0 auto", display: "flex", alignItems: "center", gap: 16, height: 60 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
            <BookOpen size={22} color="var(--accent)" />
            <span style={{ fontWeight: 700, fontSize: "1.05rem", letterSpacing: "-0.3px" }}>
              Deutsch Vokabeln
            </span>
            <span style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 20,
              padding: "2px 10px",
              fontSize: ".72rem",
              fontFamily: "var(--mono)",
              color: "var(--accent)",
            }}>B1+ / B2</span>
          </div>

          {/* Stats pill */}
          {!loading && (
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              padding: "5px 12px",
              fontSize: ".75rem",
              fontFamily: "var(--mono)",
            }}>
              <span style={{ color: "var(--green)" }}>✓ {knownCount}</span>
              <span style={{ color: "var(--text3)" }}>·</span>
              <span style={{ color: "var(--text2)" }}>? {unknownCount}</span>
              <span style={{ color: "var(--text3)" }}>·</span>
              <span style={{ color: "var(--text3)" }}>∑ {totalCount}</span>
            </div>
          )}

          {/* Очередь планировщика + напоминания */}
          {due && (
            <div
              title={`Ждёт сейчас: ${due.dueNow}. Сегодня всего: ${due.dueToday}. Следующая: ${formatWhen(due.nextDue)}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: due.dueNow > 0 ? "var(--surface3)" : "var(--surface)",
                border: `1px solid ${due.dueNow > 0 ? "var(--accent3)" : "var(--border)"}`,
                borderRadius: 8,
                padding: "5px 10px",
                fontSize: ".74rem",
                fontFamily: "var(--mono)",
              }}
            >
              <CalendarClock size={13} color={due.dueNow > 0 ? "var(--accent3)" : "var(--text3)"} />
              <span style={{ color: due.dueNow > 0 ? "var(--accent3)" : "var(--text3)" }}>
                {due.dueNow > 0 ? `${due.dueNow} к повторению` : formatWhen(due.nextDue)}
              </span>
              {due.today.timeMs > 0 && (
                <span style={{ color: "var(--text3)" }}>· {formatDuration(due.today.timeMs)}</span>
              )}
            </div>
          )}

          {notifyState !== "unsupported" && (
            <button
              onClick={toggleNotify}
              title={
                notifyState === "denied"
                  ? "Уведомления запрещены в настройках браузера для этого сайта"
                  : notifyOn
                    ? "Напоминания включены — выключить"
                    : "Напоминать, когда подойдёт срок повторения"
              }
              style={{
                display: "flex",
                alignItems: "center",
                background: "var(--surface)",
                border: `1px solid ${notifyOn ? "var(--green)" : "var(--border)"}`,
                borderRadius: 8,
                padding: "6px 8px",
                color: notifyOn ? "var(--green)" : "var(--text3)",
                cursor: notifyState === "denied" ? "not-allowed" : "pointer",
                opacity: notifyState === "denied" ? 0.5 : 1,
              }}
            >
              {notifyOn ? <Bell size={14} /> : <BellOff size={14} />}
            </button>
          )}

          {/* Device / profile chip — progress is stored per browser fingerprint */}
          <button
            onClick={() => setShowDevices((v) => !v)}
            title={isAccount ? "Ваш аккаунт" : "Профиль этого устройства"}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              background: showDevices ? "var(--surface3)" : "var(--surface)",
              border: `1px solid ${showDevices ? "var(--accent)" : "var(--border)"}`,
              borderRadius: 8,
              padding: "5px 10px",
              color: showDevices ? "var(--accent)" : "var(--text2)",
              cursor: "pointer",
              fontSize: ".74rem",
              maxWidth: 230,
              transition: "all .15s",
            }}
          >
            <Fingerprint size={14} />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {deviceLabel || "Устройство"}
            </span>
            {!isAccount && (
              <span style={{ fontFamily: "var(--mono)", color: "var(--text3)", fontSize: ".68rem" }}>
                {userId ? shortId(userId) : "…"}
              </span>
            )}
          </button>
        </div>

        {/* Tabs */}
        <div style={{ maxWidth: 900, margin: "0 auto", display: "flex", gap: 2, paddingBottom: 1 }}>
          {([
            ["flashcards", Brain, "Карточки"],
            ["list", List, "Все слова"],
            ...(canEdit ? [["add", Plus, "Добавить"], ["import", Upload, "Импорт"]] : []),
          ] as [Tab, React.ComponentType<{ size: number }>, string][]).map(([id, Icon, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "transparent",
                border: "none",
                borderBottom: tab === id ? "2px solid var(--accent)" : "2px solid transparent",
                color: tab === id ? "var(--accent)" : "var(--text3)",
                cursor: "pointer",
                fontSize: ".82rem",
                fontWeight: tab === id ? 600 : 400,
                transition: "all .15s",
              }}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>
      </header>

      <main style={{ maxWidth: 900, margin: "0 auto", padding: "24px 16px 80px" }}>

        {/* One-time offer: take over the progress of the old shared profile */}
        {showAdoptHint && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            background: "var(--surface)",
            border: "1px solid var(--accent2)",
            borderRadius: 10,
            padding: "12px 14px",
            marginBottom: 16,
            fontSize: ".82rem",
          }}>
            <DownloadCloud size={18} color="var(--accent2)" />
            <span style={{ flex: 1, minWidth: 220, color: "var(--text2)" }}>
              В старом общем профиле осталось{" "}
              <b style={{ color: "var(--green)" }}>{legacy?.knownCount}</b>{" "}
              выученных слов. Если это ваши отметки — перенести на это устройство?
            </span>
            <button onClick={adoptLegacy} disabled={devBusy} style={btnPrimary}>
              {devBusy ? "…" : "Перенести"}
            </button>
            <button onClick={() => { markLegacyAdoptOffered(); setLegacy(null); }} style={btnGhost}>
              Не нужно
            </button>
          </div>
        )}

        {showDevices && (
          <DevicePanel
            userId={userId}
            deviceLabel={deviceLabel}
            isAccount={isAccount}
            devices={devices}
            busy={devBusy}
            legacy={legacy}
            onAdopt={adoptLegacy}
            onClose={() => setShowDevices(false)}
            onSaveName={saveDeviceLabel}
            onReset={resetMyProgress}
            onSwitch={switchProfile}
            onRefresh={loadDevices}
          />
        )}

        {/* Topic filter bar */}
        <div style={{
          display: "flex",
          gap: 8,
          marginBottom: 24,
          overflowX: "auto",
          paddingBottom: 4,
          scrollbarWidth: "none",
        }}>
          <TopicChip label="Все темы" active={!selectedTopic} onClick={() => setSelectedTopic("")} />
          {topics.map((t) => (
            <TopicChip key={t} label={t} active={selectedTopic === t} onClick={() => setSelectedTopic(t === selectedTopic ? "" : t)} />
          ))}
        </div>

        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 80 }}>
            <Loader2 size={32} color="var(--accent)" style={{ animation: "spin 1s linear infinite" }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : (
          <>
            {/* ─── FLASHCARDS ─────────────────────────────────────────────── */}
            {tab === "flashcards" && (
              <FlashcardView
                fcQueue={fcQueue}
                fcIndex={fcIndex}
                currentCard={currentCard}
                revealed={revealed}
                fcFilter={fcFilter}
                fcSession={fcSession}
                counts={queueCounts}
                due={due}
                elapsed={elapsed}
                lastResult={lastResult}
                dailyBudget={dailyBudget}
                onBudget={saveBudget}
                onReveal={() => setRevealed(true)}
                onGrade={handleGrade}
                onPrev={prevCard}
                onNext={nextCard}
                onRestart={restartFlashcards}
                onFilterChange={(f) => setFcFilter(f)}
              />
            )}

            {/* ─── WORD LIST ──────────────────────────────────────────────── */}
            {tab === "list" && (
              <ListView
                words={filteredWords}
                search={search}
                onSearch={setSearch}
                onDelete={canEdit ? handleDelete : undefined}
                onToggleKnown={async (w) => {
                  await markProgress(w.id, w.known ? "unsee" : "know");
                }}
              />
            )}

            {/* ─── ADD WORD ───────────────────────────────────────────────── */}
            {tab === "add" && (
              <AddWordView
                form={addForm}
                adding={adding}
                success={addSuccess}
                topics={topics}
                onChange={(field, val) => setAddForm((f) => ({ ...f, [field]: val }))}
                onSubmit={handleAdd}
              />
            )}

            {/* ─── IMPORT ─────────────────────────────────────────────────── */}
            {tab === "import" && (
              <ImportView
                text={importText}
                importing={importing}
                result={importResult}
                fileRef={fileRef}
                totalCount={totalCount}
                wiping={wiping}
                onWipe={handleWipeDictionary}
                onTextChange={setImportText}
                onFileUpload={handleFileUpload}
                onImport={handleImport}
                onClear={() => { setImportText(""); setImportResult(null); }}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

// ─── Topic chip ────────────────────────────────────────────────────────────────
function TopicChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        whiteSpace: "nowrap",
        padding: "5px 13px",
        borderRadius: 20,
        border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
        background: active ? "var(--accent)" : "var(--surface)",
        color: active ? "#000" : "var(--text2)",
        cursor: "pointer",
        fontSize: ".75rem",
        fontFamily: "var(--mono)",
        fontWeight: active ? 600 : 400,
        flexShrink: 0,
        transition: "all .15s",
      }}
    >
      {label}
    </button>
  );
}

// ─── Flashcard view ─────────────────────────────────────────────────────────────
function FlashcardView({
  fcQueue, fcIndex, currentCard, revealed, fcFilter, fcSession,
  counts, due, elapsed, lastResult, dailyBudget, onBudget,
  onReveal, onGrade, onPrev, onNext, onRestart, onFilterChange,
}: {
  fcQueue: WordWithProgress[];
  fcIndex: number;
  currentCard: WordWithProgress | undefined;
  revealed: boolean;
  fcFilter: FcMode;
  fcSession: { known: number; seen: number; timeMs: number; grades: number[] };
  counts: { due: number; new: number; unknown: number; all: number };
  due: DueSummary | null;
  /** секунд на текущей карточке */
  elapsed: number;
  lastResult: { de: string; days: number; state: string; leech: boolean } | null;
  dailyBudget: number;
  onBudget: (v: number) => void;
  onReveal: () => void;
  onGrade: (g: 1 | 2 | 3 | 4) => void;
  onPrev: () => void;
  onNext: () => void;
  onRestart: () => void;
  onFilterChange: (f: FcMode) => void;
}) {
  const done = fcIndex >= fcQueue.length;
  const progress = fcQueue.length > 0 ? Math.min(fcIndex / fcQueue.length, 1) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>

      {/* Filter toggle + session stats */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
        <div style={{ display: "flex", gap: 4, background: "var(--surface)", borderRadius: 8, padding: 3, border: "1px solid var(--border)", flexWrap: "wrap" }}>
          {([
            ["due", `К повторению (${counts.due})`],
            ["new", `Новые (${counts.new})`],
            ["unknown", `Невыученные (${counts.unknown})`],
            ["all", `Все (${counts.all})`],
          ] as [FcMode, string][]).map(([f, label]) => (
            <button
              key={f}
              onClick={() => onFilterChange(f)}
              style={{
                padding: "5px 12px",
                borderRadius: 6,
                border: "none",
                background: fcFilter === f ? "var(--accent)" : "transparent",
                color: fcFilter === f ? "#000" : "var(--text3)",
                cursor: "pointer",
                fontSize: ".76rem",
                fontWeight: fcFilter === f ? 600 : 400,
                transition: "all .15s",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {fcSession.seen > 0 && (
          <div style={{ fontFamily: "var(--mono)", fontSize: ".74rem", color: "var(--text3)", display: "flex", gap: 10, alignItems: "center" }}>
            <span>Сессия: <span style={{ color: "var(--green)" }}>✓ {fcSession.known}</span>{" / "}{fcSession.seen}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <Clock size={11} /> {formatDuration(fcSession.timeMs)}
            </span>
            <span>~{formatDuration(fcSession.timeMs / Math.max(1, fcSession.seen))} на слово</span>
          </div>
        )}
      </div>

      {/* Когда вернётся слово, на которое только что ответили */}
      {lastResult && (
        <div style={{
          display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "center",
          background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8,
          padding: "6px 12px", fontSize: ".76rem", color: "var(--text2)",
        }}>
          <CalendarClock size={13} color="var(--accent2)" />
          <b style={{ color: "var(--text)" }}>{lastResult.de}</b>
          {lastResult.state === "relearning" ? (
            <span>вернётся через 10 минут</span>
          ) : (
            <span>вернётся через <b style={{ color: "var(--green)" }}>{formatInterval(lastResult.days)}</b></span>
          )}
          {lastResult.leech && (
            <span style={{ color: "var(--red)" }}>· пиявка, стоит переписать</span>
          )}
        </div>
      )}

      {/* Лимит новых слов: очередь завтрашнего дня зависит от сегодняшнего набора */}
      {fcFilter === "new" && (
        <div style={{
          display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", justifyContent: "center",
          background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8,
          padding: "8px 12px", fontSize: ".76rem", color: "var(--text3)", maxWidth: 560,
        }}>
          <span>Бюджет карточек в день</span>
          <input
            type="number"
            min={10}
            max={1000}
            value={dailyBudget}
            onChange={(e) => onBudget(Number(e.target.value))}
            style={{
              width: 72, background: "var(--surface2)", border: "1px solid var(--border)",
              borderRadius: 6, padding: "4px 8px", color: "var(--text)",
              fontFamily: "var(--mono)", fontSize: ".78rem",
            }}
          />
          <span>
            сегодня отвечено {due?.today.reviews ?? 0} → можно взять{" "}
            <b style={{ color: "var(--accent)" }}>{newLimit(dailyBudget, due?.today.reviews || 0)}</b>{" "}
            {plural(newLimit(dailyBudget, due?.today.reviews || 0), "слово", "слова", "слов")}
          </span>
          <span style={{ fontSize: ".68rem" }}>
            (одно новое слово — это ещё ~{NEW_WORD_COST} карточки в ближайшие дни)
          </span>
        </div>
      )}

      {/* Progress bar */}
      <div style={{ width: "100%", maxWidth: 560, height: 3, background: "var(--surface)", borderRadius: 2, overflow: "hidden" }}>
        <div style={{
          height: "100%",
          width: `${progress * 100}%`,
          background: "linear-gradient(90deg, var(--accent), var(--accent2))",
          borderRadius: 2,
          transition: "width .3s",
        }} />
      </div>

      {/* Done screen */}
      {done ? (
        <div style={{
          width: "100%",
          maxWidth: 560,
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: 20,
          padding: "52px 32px",
          textAlign: "center",
        }}>
          <div style={{ fontSize: "3rem", marginBottom: 16 }}>{fcSession.seen > 0 ? "🎉" : "✅"}</div>
          <h2 style={{ fontSize: "1.4rem", fontWeight: 700, marginBottom: 8 }}>
            {fcSession.seen > 0 ? "Сессия завершена" : "На сейчас всё повторено"}
          </h2>

          {fcSession.seen > 0 && (
            <>
              <p style={{ color: "var(--text2)", marginBottom: 6 }}>
                Пройдено: {fcSession.seen} {plural(fcSession.seen, "карточка", "карточки", "карточек")}
                {" · "}{formatDuration(fcSession.timeMs)}
                {" · ~"}{formatDuration(fcSession.timeMs / Math.max(1, fcSession.seen))} на слово
              </p>

              {/* Разбивка по оценкам */}
              <div style={{
                display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap",
                margin: "16px 0 22px", fontFamily: "var(--mono)", fontSize: ".74rem",
              }}>
                {[
                  ["не вспомнил", "var(--red)"],
                  ["с трудом", "var(--yellow)"],
                  ["вспомнил", "var(--green)"],
                  ["сразу", "var(--accent)"],
                ].map(([label, color], i) => (
                  <span key={label} style={{
                    background: "var(--bg2)", border: "1px solid var(--border)",
                    borderRadius: 7, padding: "4px 9px", color: color as string,
                  }}>
                    {i + 1} · {label}: {fcSession.grades[i] || 0}
                  </span>
                ))}
              </div>
            </>
          )}

          {/* Что дальше по плану */}
          {due && (
            <div style={{
              background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 10,
              padding: "12px 14px", marginBottom: 22, fontSize: ".8rem", textAlign: "left",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8 }}>
                <CalendarClock size={14} color="var(--accent2)" />
                <b style={{ fontSize: ".84rem" }}>Планировщик</b>
              </div>
              <div style={{ color: "var(--text2)", lineHeight: 1.7 }}>
                Ждёт сейчас: <b>{due.dueNow}</b>
                {" · "}сегодня ещё: <b>{Math.max(0, due.dueToday - due.dueNow)}</b>
                {" · "}следующая карточка: <b>{formatWhen(due.nextDue)}</b>
                <br />
                За день: {due.today.reviews} {plural(due.today.reviews, "ответ", "ответа", "ответов")}
                {" · "}{formatDuration(due.today.timeMs)}
                {" · "}новых слов можно взять ещё{" "}
                <b>{newLimit(dailyBudget, due.today.reviews)}</b>
                {due.leeches > 0 && (
                  <>
                    <br />
                    <span style={{ color: "var(--red)" }}>
                      Пиявки: {due.leeches} — такие карточки стоит переписать, а не повторять
                    </span>
                  </>
                )}
              </div>

              {/* Прогноз нагрузки на две недели */}
              {due.forecast.some((d) => d.count > 0) && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: ".68rem", color: "var(--text3)", fontFamily: "var(--mono)", marginBottom: 6 }}>
                    НАГРУЗКА НА 14 ДНЕЙ
                  </div>
                  <div style={{ display: "flex", gap: 3, alignItems: "flex-end", height: 44 }}>
                    {due.forecast.map((d, i) => {
                      const max = Math.max(...due.forecast.map((x) => x.count), 1);
                      return (
                        <div key={d.date} title={`${d.date}: ${d.count}`} style={{ flex: 1, textAlign: "center" }}>
                          <div style={{
                            height: Math.max(2, (d.count / max) * 36),
                            background: i === 0 ? "var(--accent)" : "var(--accent2)",
                            opacity: i === 0 ? 1 : 0.55,
                            borderRadius: 2,
                          }} />
                          <div style={{ fontSize: ".55rem", color: "var(--text3)", marginTop: 3, fontFamily: "var(--mono)" }}>
                            {d.date.slice(8)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <button onClick={onRestart} style={btnStyle("var(--accent)")}>
            <RotateCcw size={16} /> Собрать колоду заново
          </button>
        </div>
      ) : currentCard ? (
        <>
          {/* Card */}
          <div
            onClick={!revealed ? onReveal : undefined}
            style={{
              width: "100%",
              maxWidth: 560,
              background: "var(--surface)",
              border: `1px solid ${revealed ? "var(--border2)" : "var(--border)"}`,
              borderRadius: 20,
              padding: "36px 28px",
              cursor: revealed ? "default" : "pointer",
              textAlign: "center",
              position: "relative",
              transition: "border-color .2s, box-shadow .2s",
              boxShadow: revealed ? "0 0 0 1px var(--border2)" : "none",
              minHeight: 280,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
            }}
          >
            {/* Counter */}
            <div style={{
              position: "absolute",
              top: 14,
              right: 18,
              fontFamily: "var(--mono)",
              fontSize: ".7rem",
              color: "var(--text3)",
            }}>
              {fcIndex + 1} / {fcQueue.length}
            </div>

            {/* Сколько секунд человек смотрит на карточку */}
            {elapsed > 2 && (
              <div style={{
                position: "absolute",
                bottom: 12,
                right: 18,
                display: "flex",
                alignItems: "center",
                gap: 4,
                fontFamily: "var(--mono)",
                fontSize: ".66rem",
                color: elapsed > 20 ? "var(--yellow)" : "var(--text3)",
              }}>
                <Timer size={10} /> {elapsed}с
              </div>
            )}

            {/* Topic tag */}
            {currentCard.topic && (
              <div style={{
                position: "absolute",
                top: 14,
                left: 18,
                background: "var(--surface2)",
                borderRadius: 20,
                padding: "2px 10px",
                fontSize: ".67rem",
                fontFamily: "var(--mono)",
                color: "var(--accent2)",
                maxWidth: "55%",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}>{currentCard.topic}</div>
            )}

            {/* German word */}
            <div style={{ paddingTop: 16 }}>
              <div style={{
                fontSize: "2rem",
                fontWeight: 700,
                letterSpacing: "-0.5px",
                marginBottom: 8,
                lineHeight: 1.2,
              }}>{currentCard.de}</div>

              {currentCard.seenCount > 0 && (
                <div style={{ fontFamily: "var(--mono)", fontSize: ".68rem", color: "var(--text3)" }}>
                  видел {currentCard.seenCount}×
                </div>
              )}
            </div>

            {/* Hidden / Revealed content */}
            {!revealed ? (
              <div style={{ color: "var(--text3)", fontSize: ".82rem", marginTop: 8 }}>
                👆 Нажмите или пробел, чтобы увидеть перевод
              </div>
            ) : (
              <div style={{
                width: "100%",
                borderTop: "1px solid var(--border)",
                paddingTop: 20,
                display: "flex",
                flexDirection: "column",
                gap: 12,
                textAlign: "left",
              }}>
                {/* Translation */}
                <div>
                  <div style={{ fontSize: ".68rem", color: "var(--text3)", fontFamily: "var(--mono)", marginBottom: 4 }}>ПЕРЕВОД</div>
                  <div style={{ fontSize: "1.2rem", color: "var(--green)", fontWeight: 600 }}>{currentCard.ru}</div>
                </div>

                {/* Synonyms */}
                {currentCard.synonyms && (
                  <div>
                    <div style={{ fontSize: ".68rem", color: "var(--text3)", fontFamily: "var(--mono)", marginBottom: 4 }}>СИНОНИМЫ</div>
                    <div style={{ fontSize: ".9rem", color: "var(--accent2)" }}>{currentCard.synonyms}</div>
                  </div>
                )}

                {/* Explanation */}
                {currentCard.explanation && (
                  <div>
                    <div style={{ fontSize: ".68rem", color: "var(--text3)", fontFamily: "var(--mono)", marginBottom: 4 }}>ERKLÄRUNG</div>
                    <div style={{ fontSize: ".85rem", color: "var(--text2)", lineHeight: 1.5, fontStyle: "italic" }}>
                      {currentCard.explanation}
                    </div>
                  </div>
                )}

                {/* История слова в планировщике */}
                {currentCard.card && (
                  <div style={{
                    display: "flex", gap: 10, flexWrap: "wrap",
                    fontFamily: "var(--mono)", fontSize: ".66rem", color: "var(--text3)",
                    borderTop: "1px solid var(--border)", paddingTop: 10,
                  }}>
                    <span>показов: {currentCard.card.reps}</span>
                    <span>стабильность: {formatInterval(Math.round(currentCard.card.S))}</span>
                    <span>трудность: {currentCard.card.D.toFixed(1)}</span>
                    {currentCard.card.lapses > 0 && (
                      <span style={{ color: "var(--red)" }}>провалов: {currentCard.card.lapses}</span>
                    )}
                    {currentCard.card.timeMs > 0 && (
                      <span>время: {formatDuration(currentCard.card.timeMs)}</span>
                    )}
                    {currentCard.card.leech && (
                      <span style={{ color: "var(--red)" }}>
                        <Flame size={10} style={{ verticalAlign: "-1px" }} /> пиявка — перепишите карточку
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Оценка ответа: четыре градации, как требует планировщик */}
          {revealed ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center", width: "100%", maxWidth: 560 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                {([
                  [1, "Не вспомнил", "var(--red)"],
                  [2, "С трудом", "var(--yellow)"],
                  [3, "Вспомнил", "var(--green)"],
                  [4, "Сразу", "var(--accent)"],
                ] as [1 | 2 | 3 | 4, string, string][]).map(([g, label, color]) => (
                  <button
                    key={g}
                    onClick={() => onGrade(g)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      padding: "10px 16px",
                      background: "transparent",
                      border: `1px solid ${color}`,
                      borderRadius: 10,
                      color,
                      cursor: "pointer",
                      fontSize: ".83rem",
                      fontWeight: 600,
                    }}
                  >
                    <span style={{
                      fontFamily: "var(--mono)", fontSize: ".7rem", opacity: .7,
                      border: `1px solid ${color}`, borderRadius: 4, padding: "0 4px",
                    }}>{g}</span>
                    {label}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: ".7rem", color: "var(--text3)", fontFamily: "var(--mono)" }}>
                клавиши 1–4 · «не вспомнил» вернёт слово через 10 минут
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={onPrev} disabled={fcIndex === 0} style={navBtnStyle(fcIndex === 0)}>
                <ChevronLeft size={16} />
              </button>
              <button onClick={onReveal} style={btnStyle("var(--accent)")}>
                <Eye size={16} /> Показать
              </button>
              <button onClick={onNext} style={navBtnStyle(fcIndex >= fcQueue.length - 1)}>
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      ) : (
        <div style={{ textAlign: "center", padding: 60, color: "var(--text3)" }}>
          <Brain size={48} style={{ opacity: .3, marginBottom: 16 }} />
          <p>Нет слов для изучения</p>
          <p style={{ fontSize: ".82rem", marginTop: 8 }}>Переключите фильтр или тему</p>
        </div>
      )}
    </div>
  );
}

// ─── Word list view ──────────────────────────────────────────────────────────────
function ListView({
  words, search, onSearch, onDelete, onToggleKnown,
}: {
  words: WordWithProgress[];
  search: string;
  onSearch: (s: string) => void;
  onDelete?: (id: string) => void;
  onToggleKnown: (w: WordWithProgress) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div>
      <div style={{ position: "relative", marginBottom: 16 }}>
        <Search size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text3)" }} />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Поиск по немецкому или русскому..."
          style={{
            width: "100%",
            padding: "10px 14px 10px 36px",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 10,
            color: "var(--text)",
            fontSize: ".87rem",
            outline: "none",
          }}
        />
      </div>

      {words.length === 0 ? (
        <div style={{ textAlign: "center", padding: 60, color: "var(--text3)" }}>
          <FileText size={40} style={{ opacity: .3, marginBottom: 12 }} />
          <p>Слова не найдены</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {words.map((w) => (
            <div key={w.id} style={{
              background: "var(--surface)",
              border: `1px solid ${w.known ? "var(--green)" : "var(--border)"}`,
              borderRadius: 12,
              overflow: "hidden",
              transition: "border-color .2s",
            }}>
              {/* Row header */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "11px 14px",
                  cursor: "pointer",
                }}
                onClick={() => setExpandedId(expandedId === w.id ? null : w.id)}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontWeight: 600, fontSize: ".92rem" }}>{w.de}</span>
                  <span style={{ color: "var(--text3)", margin: "0 8px" }}>—</span>
                  <span style={{ color: "var(--text2)", fontSize: ".88rem" }}>{w.ru}</span>
                </div>

                {w.topic && (
                  <span style={{
                    display: "none",
                    fontSize: ".65rem",
                    fontFamily: "var(--mono)",
                    color: "var(--accent2)",
                    background: "var(--surface2)",
                    padding: "2px 8px",
                    borderRadius: 20,
                    whiteSpace: "nowrap",
                    ["@media(min-width:500px)" as string]: { display: "block" },
                  }}>{w.topic}</span>
                )}

                <button
                  onClick={(e) => { e.stopPropagation(); onToggleKnown(w); }}
                  title={w.known ? "Отметить как незнакомое" : "Отметить как знакомое"}
                  style={{
                    width: 28, height: 28,
                    borderRadius: "50%",
                    border: `1px solid ${w.known ? "var(--green)" : "var(--border)"}`,
                    background: w.known ? "var(--green)" : "transparent",
                    color: w.known ? "#000" : "var(--text3)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  {w.known ? <Check size={13} /> : <EyeOff size={13} />}
                </button>

                {onDelete && <button
                  onClick={(e) => { e.stopPropagation(); onDelete(w.id); }}
                  style={{
                    width: 28, height: 28,
                    borderRadius: "50%",
                    border: "1px solid var(--border)",
                    background: "transparent",
                    color: "var(--red)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <Trash2 size={13} />
                </button>}
              </div>

              {/* Expanded details */}
              {expandedId === w.id && (w.synonyms || w.explanation || w.topic) && (
                <div style={{
                  borderTop: "1px solid var(--border)",
                  padding: "12px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}>
                  {w.topic && (
                    <Row label="Тема" value={w.topic} color="var(--accent2)" />
                  )}
                  {w.synonyms && (
                    <Row label="Синонимы" value={w.synonyms} color="var(--accent)" />
                  )}
                  {w.explanation && (
                    <Row label="Erklärung" value={w.explanation} color="var(--text2)" italic />
                  )}
                  {w.seenCount > 0 && (
                    <Row label="Видел" value={`${w.seenCount}×`} color="var(--text3)" />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Row({ label, value, color, italic }: { label: string; value: string; color: string; italic?: boolean }) {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      <span style={{ fontFamily: "var(--mono)", fontSize: ".67rem", color: "var(--text3)", flexShrink: 0, paddingTop: 2, minWidth: 70 }}>{label.toUpperCase()}</span>
      <span style={{ fontSize: ".82rem", color, fontStyle: italic ? "italic" : "normal", lineHeight: 1.4 }}>{value}</span>
    </div>
  );
}

// ─── Add word view ────────────────────────────────────────────────────────────────
function AddWordView({
  form, adding, success, topics, onChange, onSubmit,
}: {
  form: Record<string, string>;
  adding: boolean;
  success: boolean;
  topics: string[];
  onChange: (field: string, val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 20 }}>
        <Plus size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />
        Добавить слово
      </h2>

      {success && (
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: "rgba(52,211,153,.1)",
          border: "1px solid var(--green)",
          borderRadius: 10,
          padding: "10px 14px",
          marginBottom: 16,
          color: "var(--green)",
          fontSize: ".85rem",
        }}>
          <CheckCircle2 size={16} /> Слово добавлено!
        </div>
      )}

      <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {[
          { field: "de", label: "Немецкое слово *", placeholder: "z.B. die Weiterbildung", required: true },
          { field: "ru", label: "Перевод на русский *", placeholder: "повышение квалификации", required: true },
          { field: "synonyms", label: "Синонимы (на немецком)", placeholder: "z.B. die Fortbildung, die Schulung" },
          { field: "explanation", label: "Объяснение (на немецком)", placeholder: "z.B. Eine Maßnahme, um berufliche Kenntnisse zu verbessern" },
        ].map(({ field, label, placeholder, required }) => (
          <div key={field}>
            <label style={{ fontSize: ".78rem", color: "var(--text3)", fontFamily: "var(--mono)", display: "block", marginBottom: 6 }}>{label}</label>
            {field === "explanation" ? (
              <textarea
                value={form[field]}
                onChange={(e) => onChange(field, e.target.value)}
                placeholder={placeholder}
                rows={3}
                style={inputStyle}
              />
            ) : (
              <input
                type="text"
                value={form[field]}
                onChange={(e) => onChange(field, e.target.value)}
                placeholder={placeholder}
                required={required}
                style={inputStyle}
              />
            )}
          </div>
        ))}

        {/* Topic - datalist */}
        <div>
          <label style={{ fontSize: ".78rem", color: "var(--text3)", fontFamily: "var(--mono)", display: "block", marginBottom: 6 }}>Тема / Глава</label>
          <input
            type="text"
            value={form.topic}
            onChange={(e) => onChange("topic", e.target.value)}
            placeholder="z.B. Kapitel 1 – Schule"
            list="topics-list"
            style={inputStyle}
          />
          <datalist id="topics-list">
            {topics.map((t) => <option key={t} value={t} />)}
          </datalist>
        </div>

        <button
          type="submit"
          disabled={adding || !form.de || !form.ru}
          style={btnStyle("var(--accent)", adding || !form.de || !form.ru)}
        >
          {adding ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> : <Plus size={15} />}
          Добавить слово
        </button>
      </form>
    </div>
  );
}

// ─── Import view ──────────────────────────────────────────────────────────────────
function ImportView({
  text, importing, result, fileRef, totalCount, wiping, onWipe,
  onTextChange, onFileUpload, onImport, onClear,
}: {
  text: string;
  importing: boolean;
  result: { imported: number; skipped: number; errors: string[] } | null;
  fileRef: React.RefObject<HTMLInputElement | null>;
  totalCount: number;
  wiping: boolean;
  onWipe: () => void;
  onTextChange: (t: string) => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onImport: () => void;
  onClear: () => void;
}) {
  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 6 }}>
        <Upload size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />
        Импорт слов
      </h2>

      {/* Format spec */}
      <div style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
      }}>
        <div style={{ fontSize: ".75rem", fontFamily: "var(--mono)", color: "var(--accent2)", marginBottom: 10 }}>
          ФОРМАТ ФАЙЛА (одна строка = одно слово)
        </div>
        <div style={{
          fontFamily: "var(--mono)",
          fontSize: ".8rem",
          color: "var(--text2)",
          lineHeight: 2,
        }}>
          <span style={{ color: "var(--accent)" }}>немецкое слово</span>
          <span style={{ color: "var(--text3)" }}>/</span>
          <span style={{ color: "var(--green)" }}>перевод на русский</span>
          <span style={{ color: "var(--text3)" }}>/</span>
          <span style={{ color: "var(--accent2)" }}>синонимы на немецком</span>
          <span style={{ color: "var(--text3)" }}>/</span>
          <span style={{ color: "var(--yellow)" }}>объяснение на немецком</span>
          <span style={{ color: "var(--text3)" }}>/</span>
          <span style={{ color: "var(--accent3)" }}>тема по книге</span>
        </div>
        <div style={{
          marginTop: 10,
          padding: "10px 14px",
          background: "var(--bg2)",
          borderRadius: 8,
          fontFamily: "var(--mono)",
          fontSize: ".75rem",
          color: "var(--text3)",
          lineHeight: 1.8,
        }}>
          <div style={{ color: "var(--text3)" }}># Знак # = комментарий, строка игнорируется</div>
          <div>
            <span style={{ color: "var(--accent)" }}>die Weiterbildung</span>/
            <span style={{ color: "var(--green)" }}>повышение квалификации</span>/
            <span style={{ color: "var(--accent2)" }}>die Fortbildung</span>/
            <span style={{ color: "var(--yellow)" }}>Maßnahme zur Verbesserung beruflicher Kenntnisse</span>/
            <span style={{ color: "var(--accent3)" }}>Kap. 1</span>
          </div>
          <div>
            <span style={{ color: "var(--accent)" }}>der Betrieb</span>/
            <span style={{ color: "var(--green)" }}>предприятие</span>///
            <span style={{ color: "var(--accent3)" }}>Kap. 2</span>
          </div>
          <div style={{ color: "var(--text3)", fontSize: ".7rem", marginTop: 4 }}>
            ↑ Поля синонимов и объяснения можно оставить пустыми (///)
          </div>
        </div>
      </div>

      {/* File upload */}
      <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
        <button
          onClick={() => fileRef.current?.click()}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            padding: "8px 16px",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            color: "var(--text2)",
            cursor: "pointer",
            fontSize: ".82rem",
          }}
        >
          <FileText size={14} /> Загрузить .txt файл
        </button>
        {text && (
          <button onClick={onClear} style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "8px 14px", background: "transparent",
            border: "1px solid var(--border)", borderRadius: 8,
            color: "var(--red)", cursor: "pointer", fontSize: ".82rem",
          }}>
            <X size={14} /> Очистить
          </button>
        )}
        <input ref={fileRef} type="file" accept=".txt,.csv" style={{ display: "none" }} onChange={onFileUpload} />
      </div>

      {/* Textarea */}
      <textarea
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder={"# Вставьте текст здесь или загрузите файл\ndie Weiterbildung/повышение квалификации/die Fortbildung/Maßnahme zur Verbesserung von Kenntnissen/Kap. 1"}
        rows={14}
        style={{ ...inputStyle, resize: "vertical", fontFamily: "var(--mono)", fontSize: ".78rem", lineHeight: 1.7 }}
      />

      {/* Stats bar */}
      {text && (
        <div style={{ fontSize: ".75rem", color: "var(--text3)", fontFamily: "var(--mono)", marginTop: 6, marginBottom: 12 }}>
          Строк с данными: {text.split("\n").filter(l => l.trim() && !l.trim().startsWith("#")).length}
        </div>
      )}

      <button
        onClick={onImport}
        disabled={importing || !text.trim()}
        style={btnStyle("var(--accent)", importing || !text.trim())}
      >
        {importing ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> : <Upload size={15} />}
        {importing ? "Импортируем..." : "Импортировать"}
      </button>

      {/* Danger zone: clear the dictionary before loading a different one */}
      {totalCount > 0 && (
        <div style={{
          marginTop: 22,
          background: "var(--surface)",
          border: "1px dashed var(--red)",
          borderRadius: 12,
          padding: 16,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <AlertCircle size={16} color="var(--red)" />
            <b style={{ fontSize: ".88rem" }}>Очистить словарь</b>
          </div>
          <p style={{ fontSize: ".78rem", color: "var(--text3)", lineHeight: 1.6, marginBottom: 12 }}>
            Удалит все слова из базы ({totalCount}) и сбросит отметки «выучено» у всех устройств.
            Нужно, если загружаете словарь заново: импорт не заменяет старые слова, а добавляет новые,
            и без очистки получатся дубликаты.
          </p>
          <button
            onClick={onWipe}
            disabled={wiping}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "9px 18px",
              background: "transparent",
              border: "1px solid var(--red)",
              borderRadius: 10,
              color: "var(--red)",
              cursor: wiping ? "not-allowed" : "pointer",
              fontSize: ".83rem",
              fontWeight: 600,
              opacity: wiping ? 0.6 : 1,
            }}
          >
            <Trash2 size={15} />
            {wiping ? "Удаляем..." : `Удалить все слова (${totalCount})`}
          </button>
        </div>
      )}

      {/* Result */}
      {result && (
        <div style={{
          marginTop: 16,
          background: "var(--surface)",
          border: `1px solid ${result.imported > 0 ? "var(--green)" : "var(--border)"}`,
          borderRadius: 12,
          padding: 16,
        }}>
          <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: result.errors.length ? 10 : 0 }}>
            {result.imported > 0
              ? <CheckCircle2 size={16} color="var(--green)" />
              : <AlertCircle size={16} color="var(--yellow)" />
            }
            <span style={{ fontSize: ".85rem", fontWeight: 600 }}>
              {result.imported > 0 ? `Добавлено: ${result.imported} слов` : "Ничего не добавлено"}
              {result.skipped > 0 && ` · Пропущено: ${result.skipped}`}
            </span>
          </div>
          {result.errors.length > 0 && (
            <div style={{ fontSize: ".75rem", fontFamily: "var(--mono)", color: "var(--red)", lineHeight: 1.7 }}>
              {result.errors.map((e, i) => <div key={i}>⚠ {e}</div>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Style helpers ────────────────────────────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 14px",
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  color: "var(--text)",
  fontSize: ".87rem",
  outline: "none",
  fontFamily: "inherit",
  transition: "border-color .15s",
};

function btnStyle(color: string, disabled = false): React.CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    padding: "10px 22px",
    background: disabled ? "var(--surface)" : color,
    border: `1px solid ${disabled ? "var(--border)" : color}`,
    borderRadius: 10,
    color: disabled ? "var(--text3)" : color === "var(--accent)" ? "#000" : "#fff",
    cursor: disabled ? "not-allowed" : "pointer",
    fontSize: ".85rem",
    fontWeight: 600,
    transition: "all .15s",
    opacity: disabled ? 0.6 : 1,
  };
}

function navBtnStyle(disabled: boolean): React.CSSProperties {
  return {
    width: 40,
    height: 40,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: 10,
    color: disabled ? "var(--text3)" : "var(--text)",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.4 : 1,
  };
}

// ─── Shared small button styles ────────────────────────────────────────────
const btnPrimary: React.CSSProperties = {
  padding: "6px 14px",
  borderRadius: 7,
  border: "none",
  background: "var(--accent)",
  color: "#000",
  fontWeight: 600,
  fontSize: ".78rem",
  cursor: "pointer",
};

const btnGhost: React.CSSProperties = {
  padding: "6px 12px",
  borderRadius: 7,
  border: "1px solid var(--border)",
  background: "transparent",
  color: "var(--text3)",
  fontSize: ".78rem",
  cursor: "pointer",
};

/** Русская форма числа: 1 карточка, 2 карточки, 5 карточек. */
function plural(n: number, one: string, few: string, many: string): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 14) return many;
  const mod10 = n % 10;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

/** Время в человеческом виде: 48с, 3м 20с, 1ч 12м. */
function formatDuration(ms: number): string {
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}с`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}м ${sec % 60}с`;
  return `${Math.floor(min / 60)}ч ${min % 60}м`;
}

/** Когда вернётся ближайшая карточка. */
function formatWhen(ts: number | null): string {
  if (!ts) return "—";
  const diff = ts - Date.now();
  if (diff <= 0) return "сейчас";
  if (diff < 3600_000) return `через ${Math.max(1, Math.round(diff / 60000))} мин`;
  if (diff < 86400_000) return `через ${Math.round(diff / 3600_000)} ч`;
  return `через ${formatInterval(Math.round(diff / 86400_000))}`;
}

function isCardDue(w: WordWithProgress, now: number): boolean {
  return !!w.card && w.card.state !== "new" && w.card.due <= now;
}

/**
 * Очередь дня. Повторения идут первыми и сортируются по возрастанию R —
 * по вероятности вспомнить прямо сейчас, а не по дате срока: при накопившемся
 * долге это разные вещи. Новые слова ограничены дневным лимитом, иначе
 * завтрашняя очередь растёт быстрее, чем человек успевает её разгребать.
 */
function buildQueue(
  words: WordWithProgress[],
  mode: FcMode,
  dailyBudget: number,
  due: DueSummary | null,
): WordWithProgress[] {
  const now = Date.now();
  if (mode === "due") {
    return words.filter((w) => isCardDue(w, now)).sort((a, b) => (a.card!.r - b.card!.r));
  }
  if (mode === "new") {
    const limit = newLimit(dailyBudget, due?.today.reviews || 0);
    return words.filter((w) => !w.card).slice(0, Math.max(0, limit));
  }
  if (mode === "unknown") {
    return [...words.filter((w) => !w.known)].sort(() => Math.random() - 0.5);
  }
  return [...words].sort(() => Math.random() - 0.5);
}

/** Short, readable form of a device id for chips and lists. */
function shortId(id: string): string {
  return id.replace(/^fp_/, "").slice(0, 6);
}

// ─── Device / profile panel ─────────────────────────────────────────────
function DevicePanel({
  userId, deviceLabel, isAccount, devices, busy, legacy, onAdopt,
  onClose, onSaveName, onReset, onSwitch, onRefresh,
}: {
  userId: string;
  deviceLabel: string;
  isAccount: boolean;
  devices: DeviceUser[];
  busy: boolean;
  legacy: { userId: string; knownCount: number } | null;
  onAdopt: () => void;
  onClose: () => void;
  onSaveName: (name: string) => void;
  onReset: () => void;
  onSwitch: (id: string) => void;
  onRefresh: () => void;
}) {
  const [name, setName] = useState(getDeviceName());
  const [otherId, setOtherId] = useState("");
  const [copied, setCopied] = useState(false);

  const me = devices.find((d) => d.userId === userId);
  const others = devices.filter((d) => d.userId !== userId);

  function copyId() {
    navigator.clipboard?.writeText(userId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => undefined);
  }

  function fmtDate(ts: number) {
    if (!ts) return "—";
    return new Date(ts).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "2-digit" });
  }

  return (
    <div style={{
      background: "var(--surface)",
      border: "1px solid var(--border2)",
      borderRadius: 12,
      padding: 18,
      marginBottom: 20,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <Users size={18} color="var(--accent)" />
        <b style={{ fontSize: ".95rem", flex: 1 }}>Кто тренируется со словарём</b>
        <button onClick={onRefresh} style={{ ...btnGhost, padding: "5px 9px" }} title="Обновить">
          <RefreshCw size={13} />
        </button>
        <button onClick={onClose} style={{ ...btnGhost, padding: "5px 9px" }} title="Закрыть">
          <X size={13} />
        </button>
      </div>

      <p style={{ fontSize: ".78rem", color: "var(--text3)", marginBottom: 14, lineHeight: 1.5 }}>
        Словарь общий для всех, а отметки «выучено» — у каждого свои. {" "}
        {isAccount
          ? "Вы вошли в аккаунт: прогресс один на всех ваших устройствах."
          : <>Устройство узнаётся по отпечатку браузера. <a href="/login?mode=register&next=/vocab" style={{ color: "var(--accent)" }}>Создайте аккаунт</a>, чтобы прогресс был общим на всех ваших устройствах.</>}
      </p>

      {/* This device */}
      <div style={{
        background: "var(--bg2)",
        border: "1px solid var(--accent)",
        borderRadius: 9,
        padding: 14,
        marginBottom: 14,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
          <Fingerprint size={15} color="var(--accent)" />
          <b style={{ fontSize: ".85rem" }}>{deviceLabel || "Это устройство"}</b>
          <span style={{ fontSize: ".7rem", color: "var(--text3)" }}>— это вы</span>
          <span style={{ flex: 1 }} />
          <span style={{ fontFamily: "var(--mono)", fontSize: ".72rem", color: "var(--green)" }}>
            ✓ {me?.knownCount ?? 0}
          </span>
        </div>

        {!isAccount && <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <code style={{
            flex: 1,
            fontFamily: "var(--mono)",
            fontSize: ".72rem",
            color: "var(--text2)",
            background: "var(--surface2)",
            borderRadius: 6,
            padding: "5px 8px",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}>{userId || "…"}</code>
          <button onClick={copyId} style={{ ...btnGhost, padding: "5px 9px" }} title="Скопировать ID">
            {copied ? <Check size={13} color="var(--green)" /> : <Copy size={13} />}
          </button>
        </div>}

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {!isAccount && <><input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Имя (напр. «Дима — MacBook»)"
            maxLength={40}
            style={{
              flex: 1,
              minWidth: 180,
              background: "var(--surface2)",
              border: "1px solid var(--border)",
              borderRadius: 7,
              padding: "6px 10px",
              color: "var(--text)",
              fontSize: ".78rem",
              fontFamily: "var(--sans)",
            }}
          />
          <button onClick={() => onSaveName(name)} disabled={busy} style={btnPrimary}>
            <Save size={12} style={{ marginRight: 5, verticalAlign: "-2px" }} />
            Сохранить
          </button></>}
          <button onClick={onReset} disabled={busy} style={{ ...btnGhost, color: "var(--red)", borderColor: "var(--red)" }}>
            Сбросить прогресс
          </button>
        </div>
      </div>

      {/* Other devices */}
      {others.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
          {others.map((d) => (
            <div key={d.userId} style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              background: "var(--bg2)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              padding: "9px 12px",
              fontSize: ".8rem",
            }}>
              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {d.label || d.userId}
              </span>
              <span style={{ fontFamily: "var(--mono)", fontSize: ".7rem", color: "var(--text3)" }}>
                {shortId(d.userId)}
              </span>
              <span style={{ fontFamily: "var(--mono)", fontSize: ".72rem", color: "var(--green)" }}>
                ✓ {d.knownCount}
              </span>
              <span style={{ fontFamily: "var(--mono)", fontSize: ".7rem", color: "var(--text3)" }}>
                {fmtDate(d.lastSeen)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ fontSize: ".78rem", color: "var(--text3)", marginBottom: 14 }}>
          Другие устройства пока не тренировались.
        </p>
      )}

      {/* Take over the old shared profile, also available after dismissing the banner */}
      {!!legacy && legacy.knownCount > 0 && legacy.userId !== userId && (
        <div style={{
          display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
          background: "var(--bg2)", border: "1px dashed var(--border2)",
          borderRadius: 8, padding: "9px 12px", marginBottom: 14, fontSize: ".78rem",
        }}>
          <DownloadCloud size={15} color="var(--accent2)" />
          <span style={{ flex: 1, minWidth: 200, color: "var(--text2)" }}>
            Старый общий профиль: {legacy.knownCount} выученных слов
          </span>
          <button onClick={onAdopt} disabled={busy} style={btnGhost}>
            Перенести себе
          </button>
        </div>
      )}

      {/* Manual profile switch */}
      {!isAccount && <details>
        <summary style={{ cursor: "pointer", fontSize: ".76rem", color: "var(--text3)" }}>
          Продолжить под другим ID (объединить браузеры)
        </summary>
        <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
          <input
            value={otherId}
            onChange={(e) => setOtherId(e.target.value)}
            placeholder="fp_1a2b3c4d5e6f7a8b"
            style={{
              flex: 1,
              minWidth: 200,
              background: "var(--surface2)",
              border: "1px solid var(--border)",
              borderRadius: 7,
              padding: "6px 10px",
              color: "var(--text)",
              fontSize: ".78rem",
              fontFamily: "var(--mono)",
            }}
          />
          <button
            onClick={() => onSwitch(otherId)}
            disabled={!USER_ID_RE.test(otherId.trim())}
            style={{ ...btnPrimary, opacity: USER_ID_RE.test(otherId.trim()) ? 1 : .4 }}
          >
            Переключиться
          </button>
        </div>
        <p style={{ fontSize: ".72rem", color: "var(--text3)", marginTop: 8, lineHeight: 1.5 }}>
          Введите ID с другого своего устройства, чтобы тренироваться с тем же прогрессом. Страница перезагрузится.
        </p>
      </details>}
    </div>
  );
}
