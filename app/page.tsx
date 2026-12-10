
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";

import {
  Camera,
  BookOpen,
  Flame,
  Target,
  Moon,
  Sun,
  Search,
  Plus,
  Languages,
  RotateCcw,
  Sparkles,
  CalendarDays,
  X,
  Download,
} from "lucide-react";

import { createWorker } from "tesseract.js";
import { db, makeWord, type VocabWord } from "@/lib/db";
import { methods } from "@/lib/methods";
import { nextReview, type ReviewGrade } from "@/lib/review";

type Lang = "uz" | "en";

const ui = {
  uz: {
    subtitle: "So‘zlarni yodla. Bilimingni mustahkamla.",
    today: "BUGUNGI MAQSAD",
    learned: "Jami lug‘at",
    due: "Bugun takrorlash",
    streak: "Kunlik streak",
    add: "So‘z qo‘shish",
    methods: "30 ta o‘rganish metodi",
    library: "Mening lug‘atlarim",
    search: "So‘z qidirish...",
    camera: "Rasm orqali so‘z olish",
    english: "English word",
    uzbek: "O‘zbekcha tarjima",
    save: "Saqlash",
    review: "Takrorlashni boshlash",
    all: "Barchasi",
    empty: "Hali lug‘at yo‘q. Birinchi so‘zingizni qo‘shing.",
    dueTitle: "Bugungi takrorlash",
    again: "Qayta",
    hard: "Qiyin",
    good: "Yaxshi",
    easy: "Oson",
    close: "Yopish",
    scan: "Rasmdan so‘zlarni aniqlash",
    select: "Kerakli so‘zlarni tanlang",
    translate: "Tarjima",
    dark: "Tungi rejim",
    light: "Kunduzgi rejim",
    daily: "Kunlik reja",
    done: "Bugun bajarildi",
    words: "so‘z",
    ocrWait: "Rasm tekshirilmoqda...",
    noDue: "Bugun takrorlash vaqti kelgan so‘z yo‘q.",
    cameraHelp: "Kamera ochish yoki galereyadan rasm tanlash",
  },

  en: {
    subtitle: "Learn words. Make them stick.",
    today: "TODAY'S GOAL",
    learned: "Total vocabulary",
    due: "Due today",
    streak: "Day streak",
    add: "Add a word",
    methods: "30 learning methods",
    library: "My vocabulary",
    search: "Search words...",
    camera: "Capture words from image",
    english: "English word",
    uzbek: "Uzbek translation",
    save: "Save",
    review: "Start review",
    all: "All words",
    empty: "No words yet. Add your first word.",
    dueTitle: "Today's review",
    again: "Again",
    hard: "Hard",
    good: "Good",
    easy: "Easy",
    close: "Close",
    scan: "Extract words from image",
    select: "Select the words you need",
    translate: "Translate",
    dark: "Night mode",
    light: "Day mode",
    daily: "Daily target",
    done: "Completed today",
    words: "words",
    ocrWait: "Scanning image...",
    noDue: "No words are due today.",
    cameraHelp: "Open camera or choose an image",
  },
};

export default function Home() {
  const [lang, setLang] = useState<Lang>("uz");
  const [words, setWords] = useState<VocabWord[]>([]);

  const [query, setQuery] = useState("");
  const [english, setEnglish] = useState("");
  const [uzbek, setUzbek] = useState("");
  const [example, setExample] = useState("");

  const [modal, setModal] = useState<
    "add" | "camera" | "review" | null
  >(null);

  const [dark, setDark] = useState(true);
  const [goal, setGoal] = useState(10);

  const [ocrText, setOcrText] = useState("");
  const [scanning, setScanning] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  const [translations, setTranslations] = useState<
    Record<string, string>
  >({});

  const [reviewIndex, setReviewIndex] = useState(0);
  const [notice, setNotice] = useState("");

  const fileRef = useRef<HTMLInputElement>(null);
  const t = ui[lang];

  useEffect(() => {
    db.words.toArray().then(setWords);
  }, []);

  const due = useMemo(
    () =>
      words.filter(
        (w) => new Date(w.dueAt) <= new Date()
      ),
    [words]
  );

  const filtered = useMemo(
    () =>
      words.filter((w) =>
        (w.english + " " + w.uzbek)
          .toLowerCase()
          .includes(query.toLowerCase())
      ),
    [words, query]
  );

  const learned = words.filter(
    (w) => w.repetitions >= 3
  ).length;

  async function saveWord(e?: FormEvent) {
    e?.preventDefault();

    if (!english.trim() || !uzbek.trim()) return;

    const w = makeWord(english, uzbek);
    w.example = example;

    await db.words.put(w);

    setWords(await db.words.toArray());

    setEnglish("");
    setUzbek("");
    setExample("");

    setModal(null);

    setNotice(
      lang === "uz" ? "So‘z saqlandi" : "Word saved"
    );
  }

  async function translateWord(word: string) {
    setTranslations((p) => ({
      ...p,
      [word]: "Tarjima olinmoqda…",
    }));

    try {
      const r = await fetch("/api/translate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: word,
          target: "uz",
        }),
      });

      if (!r.ok) {
        throw new Error("Translation request failed");
      }

      const j = await r.json();

      setTranslations((p) => ({
        ...p,
        [word]:
          j.translation ||
          "Tarjima topilmadi — qo‘lda kiriting",
      }));
    } catch {
      setTranslations((p) => ({
        ...p,
        [word]: "Tarjima xizmati ulanmagan",
      }));
    }
  }

  async function scanFile(file?: File) {
    if (!file) return;

    setScanning(true);
    setOcrText("");
    setPicked([]);

    let worker: Awaited<ReturnType<typeof createWorker>> | null =
      null;

    try {
      worker = await createWorker("eng");

      const { data } = await worker.recognize(file);

      setOcrText(data.text);

      const found = Array.from(
        new Set(
          data.text.match(/[A-Za-z][A-Za-z'-]{2,}/g) || []
        )
      );

      setPicked(found);

      found.slice(0, 30).forEach((w) => {
        translateWord(w);
      });
    } catch {
      setNotice("OCR xatosi. Boshqa rasmni sinab ko‘ring.");
    } finally {
      if (worker) {
        await worker.terminate().catch(() => {});
      }

      setScanning(false);
    }
  }

  async function savePicked() {
    for (const w of picked) {
      const tr = translations[w];

      if (
        tr &&
        tr !== "Tarjima olinmoqda…" &&
        !tr.includes("ulanmagan") &&
        !tr.includes("topilmadi")
      ) {
        await db.words.put(
          makeWord(w, tr, "camera")
        );
      }
    }

    setWords(await db.words.toArray());
    setModal(null);
    setNotice("Tanlangan so‘zlar saqlandi");
  }

  async function grade(g: ReviewGrade) {
    const w = due[reviewIndex];

    if (!w) return;

    const next = nextReview(w, g);

    await db.words.update(w.id, {
      ...next,
      lastGrade: g,
    });

    const fresh = await db.words.toArray();

    setWords(fresh);

    if (reviewIndex >= due.length - 1) {
      setModal(null);
      setReviewIndex(0);
      setNotice("Bugungi takrorlash yakunlandi");
    } else {
      setReviewIndex((i) => i + 1);
    }
  }

  async function exportWords() {
    const blob = new Blob(
      [JSON.stringify(words, null, 2)],
      { type: "application/json" }
    );

    const a = document.createElement("a");

    const url = URL.createObjectURL(blob);

    a.href = url;
    a.download = "xumovocab-backup.json";
    a.click();

    URL.revokeObjectURL(url);
  }

  const todayDone = words.filter(
    (w) =>
      w.lastGrade &&
      new Date(w.dueAt) > new Date()
  ).length;

  return (
    <main
      className="app-shell"
      data-theme={dark ? "dark" : "light"}
    >
      <header className="topbar">
        <div className="brand">
          XUMO<span>VOCAB</span>

          <div
            className="muted"
            style={{
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: 0,
            }}
          >
            VOCABULARY THAT STAYS
          </div>
        </div>

        <div className="row">
          <button
            className="pill"
            onClick={() =>
              setLang(lang === "uz" ? "en" : "uz")
            }
          >
            <Languages size={15} />
            {lang === "uz" ? "UZ" : "EN"}
          </button>

          <button
            className="pill"
            onClick={() => setDark(!dark)}
            title={dark ? t.light : t.dark}
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button
            className="pill"
            onClick={exportWords}
            title="Backup"
          >
            <Download size={16} />
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="panel hero-main">
          <div>
            <div className="eyebrow">
              <Sparkles
                size={13}
                style={{
                  display: "inline",
                  verticalAlign: "middle",
                }}
              />
              {" "}YOUR PERSONAL WORD SYSTEM
            </div>

            <h1>{t.subtitle}</h1>

            <p className="muted">
              Bitta lug‘at — 30 xil mashq.
              O‘zingizga mos ritmda o‘rganing.
            </p>
          </div>

          <div className="row">
            <button
              className="primary"
              onClick={() => {
                setReviewIndex(0);
                setModal("review");
              }}
            >
              <RotateCcw
                size={16}
                style={{
                  display: "inline",
                  verticalAlign: "middle",
                  marginRight: 7,
                }}
              />
              {t.review}
            </button>

            <button
              className="secondary"
              onClick={() => setModal("add")}
            >
              <Plus
                size={16}
                style={{
                  display: "inline",
                  verticalAlign: "middle",
                  marginRight: 6,
                }}
              />
              {t.add}
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="eyebrow">{t.today}</div>

          <div className="stats" style={{ marginTop: 15 }}>
            <div className="stat">
              <BookOpen size={17} />
              <strong>{words.length.toLocaleString()}</strong>
              <small>{t.learned}</small>
            </div>

            <div className="stat">
              <CalendarDays size={17} />
              <strong>{due.length.toLocaleString()}</strong>
              <small>{t.due}</small>
            </div>

            <div className="stat">
              <Flame size={17} />
              <strong>0</strong>
              <small>{t.streak}</small>
            </div>

            <div className="stat">
              <Target size={17} />
              <strong>
                {Math.min(todayDone, goal)}/{goal}
              </strong>
              <small>{t.daily}</small>
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <div
              className="row"
              style={{
                justifyContent: "space-between",
                fontSize: 12,
              }}
            >
              <span className="muted">{t.done}</span>

              <span>
                {Math.min(todayDone, goal) * 100 / goal | 0}%
              </span>
            </div>

            <div
              className="progress"
              style={{ marginTop: 8 }}
            >
              <span
                style={{
                  width: `${Math.min(
                    100,
                    (todayDone * 100) / goal
                  )}%`,
                }}
              />
            </div>

            <div
              className="row"
              style={{ marginTop: 12 }}
            >
              <span
                className="muted"
                style={{ fontSize: 12 }}
              >
                Maqsad:
              </span>

              <select
                className="field"
                value={goal}
                onChange={(e) =>
                  setGoal(Number(e.target.value))
                }
                style={{ padding: 6 }}
              >
                {[5, 10, 15, 20, 30, 50].map((n) => (
                  <option key={n} value={n}>
                    {n} {t.words}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="section-head">
        <h2>{t.methods}</h2>
        <span className="tag">30 METHODS</span>
      </section>

      <div className="grid">
        {methods.map(([name, desc], i) => (
          <button
            className="method"
            key={name}
            onClick={() => {
              setNotice(
                `${name}: Ushbu metod lug‘atlaringiz bilan mashq rejimida ishlaydi.`
              );

              setReviewIndex(0);
              setModal("review");
            }}
            style={{
              textAlign: "left",
              color: "inherit",
            }}
          >
            <div
              className="row"
              style={{ justifyContent: "space-between" }}
            >
              <span className="tag">
                {String(i + 1).padStart(2, "0")}
              </span>

              <Sparkles size={15} color="#a78bfa" />
            </div>

            <b>{name}</b>
            <p>{desc}</p>
          </button>
        ))}
      </div>

      <section className="section-head">
        <h2>{t.library}</h2>

        <span className="muted">
          {words.length.toLocaleString()} {t.words}
        </span>
      </section>

      <div className="row" style={{ marginBottom: 13 }}>
        <div
          style={{
            position: "relative",
            flex: 1,
          }}
        >
          <Search
            size={16}
            style={{
              position: "absolute",
              left: 12,
              top: 13,
              color: "#9297a8",
            }}
          />

          <input
            className="field"
            style={{
              width: "100%",
              paddingLeft: 38,
            }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
          />
        </div>

        <button
          className="secondary"
          onClick={exportWords}
        >
          Export
        </button>
      </div>

      <div className="word-list">
        {filtered.slice(0, 100).map((w) => (
          <div className="word" key={w.id}>
            <div>
              <b>{w.english}</b>

              <small>
                {w.uzbek}
                {w.example ? ` · ${w.example}` : ""}
              </small>
            </div>

            <span className="tag">
              {w.repetitions >= 3
                ? "Learned"
                : `+${w.intervalDays}d`}
            </span>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="panel muted">
            {t.empty}
          </div>
        )}

        {filtered.length > 100 && (
          <p className="muted">
            Birinchi 100 ta ko‘rsatilmoqda.
            Qidiruvdan foydalaning.
          </p>
        )}
      </div>

      <button
        className="camera-fab"
        aria-label={t.camera}
        onClick={() => setModal("camera")}
      >
        <Camera size={27} />
      </button>

      {notice && (
        <div
          style={{
            position: "fixed",
            bottom: 105,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#27263a",
            padding: "12px 18px",
            borderRadius: 14,
            zIndex: 8,
          }}
          onClick={() => setNotice("")}
        >
          {notice}　
          <X size={13} style={{ display: "inline" }} />
        </div>
      )}

      {modal && (
        <div
          className="modal-backdrop"
          onClick={() => setModal(null)}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="row"
              style={{
                justifyContent: "space-between",
                marginBottom: 18,
              }}
            >
              <h2 style={{ margin: 0 }}>
                {modal === "add"
                  ? t.add
                  : modal === "camera"
                    ? t.scan
                    : t.dueTitle}
              </h2>

              <button
                className="pill"
                onClick={() => setModal(null)}
              >
                <X size={17} />
              </button>
            </div>

            {modal === "add" && (
              <form
                onSubmit={saveWord}
                className="word-list"
              >
                <label className="muted">
                  {t.english}

                  <input
                    className="field"
                    style={{
                      width: "100%",
                      marginTop: 6,
                    }}
                    value={english}
                    onChange={(e) =>
                      setEnglish(e.target.value)
                    }
                    required
                  />
                </label>

                <label className="muted">
                  {t.uzbek}

                  <input
                    className="field"
                    style={{
                      width: "100%",
                      marginTop: 6,
                    }}
                    value={uzbek}
                    onChange={(e) =>
                      setUzbek(e.target.value)
                    }
                    required
                  />
                </label>

                <label className="muted">
                  Example (optional)

                  <input
                    className="field"
                    style={{
                      width: "100%",
                      marginTop: 6,
                    }}
                    value={example}
                    onChange={(e) =>
                      setExample(e.target.value)
                    }
                  />
                </label>

                <button className="primary" type="submit">
                  {t.save}
                </button>
              </form>
            )}

            {modal === "camera" && (
              <div>
                <p className="muted">
                  {t.cameraHelp}. OCR matndan inglizcha
                  so‘zlarni ajratadi.
                </p>

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) =>
                    scanFile(e.target.files?.[0])
                  }
                  style={{ display: "none" }}
                />

                <button
                  className="primary"
                  onClick={() =>
                    fileRef.current?.click()
                  }
                >
                  <Camera
                    size={16}
                    style={{
                      display: "inline",
                      marginRight: 7,
                    }}
                  />
                  {t.cameraHelp}
                </button>

                {scanning && (
                  <p className="muted">{t.ocrWait}</p>
                )}

                {picked.length > 0 && (
                  <>
                    <p className="muted">{t.select}</p>

                    <div className="word-list">
                      {picked.map((w) => (
                        <label
                          className="word"
                          key={w}
                          style={{
                            justifyContent: "flex-start",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={picked.includes(w)}
                            onChange={(e) =>
                              setPicked((p) =>
                                e.target.checked
                                  ? [...p, w]
                                  : p.filter((x) => x !== w)
                              )
                            }
                          />

                          <div style={{ flex: 1 }}>
                            <b>{w}</b>
                            <small>
                              {translations[w] || "..."}
                            </small>
                          </div>

                          <button
                            className="secondary"
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              translateWord(w);
                            }}
                          >
                            Translate
                          </button>
                        </label>
                      ))}
                    </div>

                    <button
                      className="primary"
                      style={{ marginTop: 15 }}
                      onClick={savePicked}
                    >
                      {t.save} ({picked.length})
                    </button>
                  </>
                )}

                {ocrText && picked.length === 0 && (
                  <p className="muted">
                    Matn topilmadi. Aniqroq rasm tanlang.
                  </p>
                )}
              </div>
            )}

            {modal === "review" && (
              <div>
                {due.length === 0 ? (
                  <p className="muted">{t.noDue}</p>
                ) : reviewIndex < due.length ? (
                  <>
                    <div className="eyebrow">
                      CARD {reviewIndex + 1} / {due.length}
                    </div>

                    <div
                      style={{
                        textAlign: "center",
                        padding: "35px 8px",
                      }}
                    >
                      <h1 style={{ fontSize: 38 }}>
                        {due[reviewIndex].english}
                      </h1>

                      <p className="muted">
                        Tarjimasini xotiradan eslang,
                        keyin javobni oching.
                      </p>

                      <details style={{ marginTop: 20 }}>
                        <summary
                          className="secondary"
                          style={{
                            display: "inline-block",
                            listStyle: "none",
                          }}
                        >
                          Javobni ko‘rish
                        </summary>

                        <h2>
                          {due[reviewIndex].uzbek}
                        </h2>
                      </details>
                    </div>

                    <div
                      className="grid"
                      style={{
                        gridTemplateColumns:
                          "repeat(4,1fr)",
                      }}
                    >
                      <button
                        className="secondary"
                        onClick={() => grade("again")}
                      >
                        {t.again}
                      </button>

                      <button
                        className="secondary"
                        onClick={() => grade("hard")}
                      >
                        {t.hard}
                      </button>

                      <button
                        className="secondary"
                        onClick={() => grade("good")}
                      >
                        {t.good}
                      </button>

                      <button
                        className="primary"
                        onClick={() => grade("easy")}
                      >
                        {t.easy}
                      </button>
                    </div>

                    <p
                      className="muted"
                      style={{
                        fontSize: 12,
                        marginTop: 15,
                      }}
                    >
                      Keyingi takrorlash: 2 → 4 → 6 kun,
                      so‘ng interval bosqichma-bosqich uzayadi.
                    </p>
                  </>
                ) : null}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
