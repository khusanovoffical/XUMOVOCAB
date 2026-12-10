"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Camera, ImageIcon, BookOpen, Flame, Target, Moon, Sun, Search, Plus, Languages,
  RotateCcw, Sparkles, CalendarDays, X, Download, Upload, Trash2,
} from "lucide-react";
import { db, addWord, calcStreak, dayKey, uid, type VocabWord } from "@/lib/db";
import { methods, type Method } from "@/lib/methods";
import Practice from "@/components/Practice";

type Lang = "uz" | "en";

const ui = {
  uz: {
    subtitle: "So‘zlarni yodla. Bilimingni mustahkamla.", today: "BUGUNGI MAQSAD", learned: "Jami lug‘at",
    due: "Bugun takrorlash", streak: "Kunlik streak", add: "So‘z qo‘shish", methods: "30 ta o‘rganish metodi",
    library: "Mening lug‘atlarim", search: "So‘z qidirish...", camera: "Rasm orqali so‘z olish",
    english: "English word", uzbek: "O‘zbekcha tarjima", save: "Saqlash", review: "Takrorlashni boshlash",
    empty: "Hali lug‘at yo‘q. Birinchi so‘zingizni qo‘shing.", dueTitle: "Bugungi takrorlash",
    scan: "Rasmdan so‘zlarni aniqlash", select: "Kerakli so‘zlarni tanlang va tarjimani tekshiring",
    dark: "Tungi rejim", light: "Kunduzgi rejim", daily: "Kunlik reja", done: "Bugun bajarildi", words: "so‘z",
    ocrWait: "Rasm tekshirilmoqda...", cameraBtn: "Kamera", galleryBtn: "Galereya",
  },
  en: {
    subtitle: "Learn words. Make them stick.", today: "TODAY'S GOAL", learned: "Total vocabulary",
    due: "Due today", streak: "Day streak", add: "Add a word", methods: "30 learning methods",
    library: "My vocabulary", search: "Search words...", camera: "Capture words from image",
    english: "English word", uzbek: "Uzbek translation", save: "Save", review: "Start review",
    empty: "No words yet. Add your first word.", dueTitle: "Today's review",
    scan: "Extract words from image", select: "Select words and check translations",
    dark: "Night mode", light: "Day mode", daily: "Daily target", done: "Completed today", words: "words",
    ocrWait: "Scanning image...", cameraBtn: "Camera", galleryBtn: "Gallery",
  },
};

const STOP = new Set("the and for are but not you all any can had her was one our out has him his how its may new now old see two way who did get let put say she too use that with have this will your from they been were what when which their there would about could other into than then them these some".split(" "));
const srsMethod = methods.find((m) => m.srs)!;

export default function Home() {
  const [lang, setLang] = useState<Lang>("uz");
  const [dark, setDark] = useState(true);
  const [goal, setGoal] = useState(10);
  const [ready, setReady] = useState(false);

  const [words, setWords] = useState<VocabWord[]>([]);
  const [streak, setStreak] = useState(0);
  const [todayCount, setTodayCount] = useState(0);

  const [query, setQuery] = useState("");
  const [english, setEnglish] = useState("");
  const [uzbek, setUzbek] = useState("");
  const [example, setExample] = useState("");

  const [modal, setModal] = useState<"add" | "camera" | "practice" | null>(null);
  const [practice, setPractice] = useState<Method | null>(null);

  const [scanning, setScanning] = useState(false);
  const [found, setFound] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [trans, setTrans] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [noText, setNoText] = useState(false);

  const [notice, setNotice] = useState("");
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const t = ui[lang];

  const refresh = useCallback(async () => {
    setWords(await db.words.toArray());
    const acts = await db.activity.toArray();
    setStreak(calcStreak(acts));
    setTodayCount(acts.find((a) => a.day === dayKey())?.count ?? 0);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("xv-settings") || "{}");
      if (s.lang) setLang(s.lang);
      if (typeof s.dark === "boolean") setDark(s.dark);
      if (s.goal) setGoal(s.goal);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem("xv-settings", JSON.stringify({ lang, dark, goal })); } catch {}
  }, [ready, lang, dark, goal]);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(id);
  }, [notice]);

  const due = useMemo(() => words.filter((w) => new Date(w.dueAt) <= new Date()), [words]);
  const filtered = useMemo(
    () => words.filter((w) => (w.english + " " + w.uzbek).toLowerCase().includes(query.toLowerCase())),
    [words, query]
  );

  function closeModal() { setModal(null); setPractice(null); refresh(); }
  function openMethod(m: Method) {
    if (!words.length) { setNotice("Avval kamida bitta so‘z qo‘shing"); return; }
    setPractice(m); setModal("practice");
  }

  async function saveWord(e?: FormEvent) {
    e?.preventDefault();
    if (!english.trim() || !uzbek.trim()) return;
    const ok = await addWord(english, uzbek, "manual", example);
    if (!ok) { setNotice("Bu so‘z allaqachon lug‘atda bor"); return; }
    setEnglish(""); setUzbek(""); setExample("");
    setModal(null); await refresh();
    setNotice(lang === "uz" ? "So‘z saqlandi" : "Word saved");
  }

  async function translateWord(word: string, force = false) {
    setBusy((p) => ({ ...p, [word]: true }));
    try {
      const r = await fetch("/api/translate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: word, target: "uz" }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.translation) {
        setTrans((p) => (p[word] && !force ? p : { ...p, [word]: j.translation })); // qo'lda yozilganni bosmaymiz
      } else if (r.status === 503) {
        setNotice("Google Translate kaliti sozlanmagan — tarjimani qo‘lda yozing");
      }
    } catch {
      setNotice("Tarjima xizmatiga ulanib bo‘lmadi — tarjimani qo‘lda yozing");
    } finally {
      setBusy((p) => ({ ...p, [word]: false }));
    }
  }
  async function translateMany(list: string[]) {
    const queue = [...list];
    const run = async () => { while (queue.length) await translateWord(queue.shift()!); };
    await Promise.all([run(), run(), run()]); // bir vaqtda 3 ta so'rov
  }

  async function scanFile(file?: File) {
    if (!file) return;
    setScanning(true); setFound([]); setSelected([]); setTrans({}); setNoText(false);
    let worker: { recognize: (f: File) => Promise<{ data: { text: string } }>; terminate: () => Promise<unknown> } | null = null;
    try {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker("eng");
      const { data } = await worker.recognize(file);
      const have = new Set(words.map((w) => w.english.toLowerCase()));
      const list = Array.from(new Set((data.text.match(/[A-Za-z][A-Za-z'-]{2,}/g) || []).map((x) => x.toLowerCase().replace(/^['-]+|['-]+$/g, ""))))
        .filter((x) => x.length >= 3 && !STOP.has(x) && !have.has(x))
        .slice(0, 60);
      setFound(list); setSelected(list); setNoText(list.length === 0);
      translateMany(list);
    } catch {
      setNotice("OCR xatosi. Boshqa rasmni sinab ko‘ring (birinchi marta internet kerak).");
    } finally {
      if (worker) await worker.terminate().catch(() => {});
      setScanning(false);
    }
  }
  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = ""; // bir xil rasmni qayta tanlash mumkin bo'lsin
    scanFile(f);
  }

  async function savePicked() {
    let saved = 0, skipped = 0;
    for (const w of selected) {
      const tr = (trans[w] || "").trim();
      if (!tr) { skipped++; continue; }
      if (await addWord(w, tr, "camera")) saved++; else skipped++;
    }
    await refresh();
    setModal(null);
    setNotice(`${saved} ta so‘z saqlandi${skipped ? `, ${skipped} tasi o‘tkazib yuborildi (tarjimasiz yoki mavjud)` : ""}`);
  }

  async function removeWord(w: VocabWord) {
    if (!confirm(`"${w.english}" o‘chirilsinmi?`)) return;
    await db.words.delete(w.id); refresh();
  }

  function exportWords() {
    const blob = new Blob([JSON.stringify(words, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url; a.download = `xumovocab-backup-${dayKey()}.json`; a.click();
    URL.revokeObjectURL(url);
  }
  async function importWords(file?: File) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data)) throw new Error("format");
      const now = new Date().toISOString();
      const have = new Set(words.map((w) => w.english.toLowerCase()));
      const items: VocabWord[] = data
        .filter((x: any) => x && typeof x.english === "string" && typeof x.uzbek === "string" && !have.has(x.english.toLowerCase()))
        .map((x: any) => ({
          ...x, id: typeof x.id === "string" ? x.id : uid(), createdAt: x.createdAt ?? now, dueAt: x.dueAt ?? now,
          intervalDays: x.intervalDays ?? 0, repetitions: x.repetitions ?? 0, easeFactor: x.easeFactor ?? 2.5, source: "import",
        }));
      await db.words.bulkPut(items); await refresh();
      setNotice(`${items.length} ta so‘z import qilindi`);
    } catch { setNotice("Import xatosi: noto‘g‘ri JSON fayl"); }
  }

  const pct = Math.min(100, (todayCount * 100) / goal);

  return (
    <main className="app-shell" data-theme={dark ? "dark" : "light"}>
      <header className="topbar">
        <div className="brand">
          XUMO<span>VOCAB</span>
          <div className="muted" style={{ fontSize: 11, fontWeight: 500, letterSpacing: 0 }}>VOCABULARY THAT STAYS</div>
        </div>
        <div className="row">
          <button className="pill" onClick={() => setLang(lang === "uz" ? "en" : "uz")}><Languages size={15} /> {lang === "uz" ? "UZ" : "EN"}</button>
          <button className="pill" onClick={() => setDark(!dark)} title={dark ? t.light : t.dark}>{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
          <button className="pill" onClick={exportWords} title="Backup"><Download size={16} /></button>
          <button className="pill" onClick={() => importRef.current?.click()} title="Import"><Upload size={16} /></button>
          <input ref={importRef} type="file" accept="application/json" style={{ display: "none" }}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; importWords(f); }} />
        </div>
      </header>

      <section className="hero">
        <div className="panel hero-main">
          <div>
            <div className="eyebrow"><Sparkles size={13} style={{ display: "inline", verticalAlign: "middle" }} /> YOUR PERSONAL WORD SYSTEM</div>
            <h1>{t.subtitle}</h1>
            <p className="muted">Bitta lug‘at — 30 xil mashq. O‘zingizga mos ritmda o‘rganing.</p>
          </div>
          <div className="row">
            <button className="primary" onClick={() => openMethod(srsMethod)}>
              <RotateCcw size={16} style={{ display: "inline", verticalAlign: "middle", marginRight: 7 }} />{t.review}
            </button>
            <button className="secondary" onClick={() => setModal("add")}>
              <Plus size={16} style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }} />{t.add}
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="eyebrow">{t.today}</div>
          <div className="stats" style={{ marginTop: 15 }}>
            <div className="stat"><BookOpen size={17} /><strong>{words.length.toLocaleString()}</strong><small>{t.learned}</small></div>
            <div className="stat"><CalendarDays size={17} /><strong>{due.length.toLocaleString()}</strong><small>{t.due}</small></div>
            <div className="stat"><Flame size={17} /><strong>{streak}</strong><small>{t.streak}</small></div>
            <div className="stat"><Target size={17} /><strong>{Math.min(todayCount, goal)}/{goal}</strong><small>{t.daily}</small></div>
          </div>
          <div style={{ marginTop: 18 }}>
            <div className="row" style={{ justifyContent: "space-between", fontSize: 12 }}>
              <span className="muted">{t.done}</span><span>{Math.floor(pct)}%</span>
            </div>
            <div className="progress" style={{ marginTop: 8 }}><span style={{ width: `${pct}%` }} /></div>
            <div className="row" style={{ marginTop: 12 }}>
              <span className="muted" style={{ fontSize: 12 }}>Maqsad:</span>
              <select className="field" value={goal} onChange={(e) => setGoal(Number(e.target.value))} style={{ padding: 6 }}>
                {[5, 10, 15, 20, 30, 50].map((n) => <option key={n} value={n}>{n} {t.words}</option>)}
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="section-head"><h2>{t.methods}</h2><span className="tag">30 METHODS</span></section>
      <div className="grid">
        {methods.map((m, i) => (
          <button className="method" key={m.name} onClick={() => openMethod(m)} style={{ textAlign: "left", color: "inherit" }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="tag">{String(i + 1).padStart(2, "0")}</span>
              <Sparkles size={15} color="#a78bfa" />
            </div>
            <b>{m.name}</b>
            <p>{m.desc}</p>
          </button>
        ))}
      </div>

      <section className="section-head"><h2>{t.library}</h2><span className="muted">{words.length.toLocaleString()} {t.words}</span></section>
      <div className="row" style={{ marginBottom: 13 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search size={16} style={{ position: "absolute", left: 12, top: 13, color: "#9297a8" }} />
          <input className="field" style={{ width: "100%", paddingLeft: 38 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} />
        </div>
      </div>

      <div className="word-list">
        {filtered.slice(0, 100).map((w) => (
          <div className="word" key={w.id}>
            <div>
              <b>{w.english}</b>
              <small>{w.uzbek}{w.example ? ` · ${w.example}` : ""}</small>
            </div>
            <div className="row">
              {(w.wrong ?? 0) > 0 && <span className="tag" style={{ color: "#fca5a5", background: "#4a2828" }}>✗{w.wrong}</span>}
              <span className="tag">{w.repetitions >= 3 ? "Learned" : `+${w.intervalDays}d`}</span>
              <button className="icon-btn" onClick={() => removeWord(w)} aria-label="O‘chirish"><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div className="panel muted">{t.empty}</div>}
        {filtered.length > 100 && <p className="muted">Birinchi 100 ta ko‘rsatilmoqda. Qidiruvdan foydalaning.</p>}
      </div>

      <button className="camera-fab" aria-label={t.camera} onClick={() => setModal("camera")}><Camera size={27} /></button>

      {notice && <div className="toast" onClick={() => setNotice("")}>{notice} <X size={13} style={{ display: "inline" }} /></div>}

      {modal && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 18 }}>
              <h2 style={{ margin: 0 }}>{modal === "add" ? t.add : modal === "camera" ? t.scan : practice?.name ?? t.dueTitle}</h2>
              <button className="pill" onClick={closeModal}><X size={17} /></button>
            </div>

            {modal === "add" && (
              <form onSubmit={saveWord} className="word-list">
                <label className="muted">{t.english}
                  <input className="field" style={{ width: "100%", marginTop: 6 }} value={english} onChange={(e) => setEnglish(e.target.value)} required />
                </label>
                <label className="muted">{t.uzbek}
                  <input className="field" style={{ width: "100%", marginTop: 6 }} value={uzbek} onChange={(e) => setUzbek(e.target.value)} required />
                </label>
                <label className="muted">Example (optional)
                  <input className="field" style={{ width: "100%", marginTop: 6 }} value={example} onChange={(e) => setExample(e.target.value)} />
                </label>
                <button className="primary" type="submit">{t.save}</button>
              </form>
            )}

            {modal === "camera" && (
              <div>
                <p className="muted">Rasm tanlang — OCR undagi inglizcha so‘zlarni ajratadi.</p>
                {/* ikkita alohida input: biri faqat kamera, biri galereya */}
                <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={onFile} style={{ display: "none" }} />
                <input ref={galleryRef} type="file" accept="image/*" onChange={onFile} style={{ display: "none" }} />
                <div className="row">
                  <button className="primary" disabled={scanning} onClick={() => cameraRef.current?.click()}>
                    <Camera size={16} style={{ display: "inline", verticalAlign: "middle", marginRight: 7 }} />{t.cameraBtn}
                  </button>
                  <button className="secondary" disabled={scanning} onClick={() => galleryRef.current?.click()}>
                    <ImageIcon size={16} style={{ display: "inline", verticalAlign: "middle", marginRight: 7 }} />{t.galleryBtn}
                  </button>
                </div>

                {scanning && <p className="muted">{t.ocrWait}</p>}

                {found.length > 0 && (
                  <>
                    <div className="row" style={{ justifyContent: "space-between", margin: "16px 0 8px" }}>
                      <span className="muted">{t.select}</span>
                      <button className="secondary" style={{ padding: "6px 10px" }}
                        onClick={() => setSelected(selected.length === found.length ? [] : found)}>
                        {selected.length === found.length ? "Hech biri" : "Hammasi"}
                      </button>
                    </div>
                    <div className="word-list">
                      {found.map((w) => (
                        <div className="word" key={w} style={{ justifyContent: "flex-start" }}>
                          <input type="checkbox" checked={selected.includes(w)}
                            onChange={(e) => setSelected((p) => (e.target.checked ? [...p, w] : p.filter((x) => x !== w)))} />
                          <b style={{ minWidth: 80 }}>{w}</b>
                          <input className="field" style={{ flex: 1, padding: 8 }} value={trans[w] ?? ""}
                            placeholder={busy[w] ? "Tarjima olinmoqda…" : "Tarjimani yozing"}
                            onChange={(e) => setTrans((p) => ({ ...p, [w]: e.target.value }))} />
                          <button className="secondary" type="button" style={{ padding: "8px 10px" }} disabled={busy[w]}
                            onClick={() => translateWord(w, true)} title="Qayta tarjima">
                            <Languages size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button className="primary" style={{ marginTop: 15 }} onClick={savePicked}
                      disabled={!selected.some((w) => (trans[w] || "").trim())}>
                      {t.save} ({selected.filter((w) => (trans[w] || "").trim()).length})
                    </button>
                  </>
                )}
                {noText && !scanning && <p className="muted">Yangi inglizcha so‘z topilmadi. Aniqroq rasm tanlang.</p>}
              </div>
            )}

            {modal === "practice" && practice && <Practice method={practice} words={words} onClose={closeModal} />}
          </div>
        </div>
      )}
    </main>
  );
}
