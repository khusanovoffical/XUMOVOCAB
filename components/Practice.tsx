"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Volume2 } from "lucide-react";
import { db, logActivity, type VocabWord } from "@/lib/db";
import { nextReview, type ReviewGrade } from "@/lib/review";
import type { Kind, Method } from "@/lib/methods";

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mask = (s: string) => (s.length <= 2 ? "_".repeat(s.length) : s[0] + "_".repeat(s.length - 2) + s[s.length - 1]);
function shuffle<T>(a: T[]) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
function speak(t: string) {
  if (typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = "en-US"; u.rate = 0.9;
  speechSynthesis.speak(u);
}

type Card = { word: VocabWord; group?: VocabWord[]; kind: Kind };
type Report = (w: VocabWord, ok: boolean, grade?: ReviewGrade) => Promise<void>;
type CardProps = { card: Card; all: VocabWord[]; method: Method; report: Report; next: () => void };

function buildQueue(method: Method, words: VocabWord[]): Card[] {
  const now = new Date();
  const pool = shuffle(
    method.source === "due" ? words.filter((w) => new Date(w.dueAt) <= now)
      : method.source === "wrong" ? words.filter((w) => (w.wrong ?? 0) > 0)
      : words
  );
  const limit = method.limit ?? 15;
  if (method.kinds[0] === "match") {
    const items = pool.slice(0, limit), cards: Card[] = [];
    for (let i = 0; i < items.length; i += 5) {
      const g = items.slice(i, i + 5);
      cards.push(g.length >= 2 ? { word: g[0], group: g, kind: "match" } : { word: g[0], kind: "flip" });
    }
    return cards;
  }
  const needsOptions = (k: Kind) => k === "choice" || k === "listen" || k === "speed";
  return pool.slice(0, limit).map((w, i) => {
    let k = method.kinds[i % method.kinds.length];
    if (needsOptions(k) && words.length < 3) k = "flip"; // variant uchun so'z yetmasa
    return { word: w, kind: k };
  });
}

export default function Practice({ method, words, onClose }: { method: Method; words: VocabWord[]; onClose: () => void }) {
  const [queue] = useState(() => buildQueue(method, words)); // seans boshida "suratga olinadi"
  const [idx, setIdx] = useState(0);
  const stats = useRef({ ok: 0, total: 0 });

  const report: Report = async (w, ok, grade) => {
    const cur = await db.words.get(w.id);
    if (!cur) return;
    stats.current.total++; if (ok) stats.current.ok++;
    const wrong = cur.wrong ?? 0;
    const patch: Partial<VocabWord> = {
      wrong: ok ? (method.source === "wrong" ? Math.max(0, wrong - 1) : wrong) : wrong + 1,
    };
    if (grade) Object.assign(patch, nextReview(cur, grade), { lastGrade: grade });
    await db.words.update(w.id, patch);
    await logActivity();
  };
  const next = () => setIdx((i) => i + 1);

  if (queue.length === 0)
    return <p className="muted">{method.source === "due" ? "Bugun takrorlash vaqti kelgan so‘z yo‘q." : method.source === "wrong" ? "Xato qilingan so‘z yo‘q 🎉" : "So‘z yo‘q."}</p>;

  if (idx >= queue.length) {
    const { ok, total } = stats.current;
    return (
      <div className="center" style={{ padding: "24px 0" }}>
        <div className="eyebrow">YAKUNLANDI</div>
        <h1 style={{ fontSize: 44, margin: "10px 0" }}>{ok}/{total}</h1>
        <p className="muted">To‘g‘ri javoblar</p>
        <button className="primary" onClick={onClose}>Yopish</button>
      </div>
    );
  }

  const card = queue[idx];
  const props: CardProps = { card, all: words, method, report, next };
  return (
    <div>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="eyebrow">KARTA {idx + 1} / {queue.length}</div>
      </div>
      <div className="progress" style={{ margin: "8px 0 14px" }}><span style={{ width: `${(idx / queue.length) * 100}%` }} /></div>
      {method.hint && <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>{method.hint}</p>}
      <div key={idx}>
        {(card.kind === "flip" || card.kind === "reverse" || card.kind === "speak") && <Flip {...props} />}
        {(card.kind === "typing" || card.kind === "spelling" || card.kind === "dictation" || card.kind === "cloze") && <TypeCard {...props} />}
        {(card.kind === "choice" || card.kind === "listen" || card.kind === "speed") && <Choice {...props} />}
        {card.kind === "write" && <Write {...props} />}
        {card.kind === "match" && <Match {...props} />}
      </div>
    </div>
  );
}

const NextBtn = ({ next }: { next: () => void }) => (
  <button className="primary" style={{ marginTop: 14 }} onClick={next} autoFocus>Keyingisi →</button>
);
const AudioBtn = ({ text, big }: { text: string; big?: boolean }) => (
  <button type="button" className="secondary" onClick={() => speak(text)} aria-label="Eshitish"
    style={big ? { padding: "18px 26px" } : { padding: "8px 10px" }}><Volume2 size={big ? 28 : 16} /></button>
);

function Flip({ card, method, report, next }: CardProps) {
  const w = card.word, rev = card.kind === "reverse";
  const [open, setOpen] = useState(false);
  useEffect(() => { if (card.kind === "speak") speak(w.english); }, []); // eslint-disable-line
  const answer = async (ok: boolean, g?: ReviewGrade) => { await report(w, ok, g); next(); };
  const grades: [ReviewGrade, string][] = [["again", "Qayta"], ["hard", "Qiyin"], ["good", "Yaxshi"], ["easy", "Oson"]];
  return (
    <div className="center">
      <div style={{ padding: "26px 8px" }}>
        <h1 style={{ fontSize: 38, margin: 0 }}>{rev ? w.uzbek : w.english}</h1>
        {!rev && <div style={{ marginTop: 10 }}><AudioBtn text={w.english} /></div>}
        {open ? (
          <div style={{ marginTop: 18 }}>
            <h2>{rev ? w.english : w.uzbek}</h2>
            {w.example && <p className="muted">{w.example}</p>}
          </div>
        ) : (
          <button className="secondary" style={{ marginTop: 20 }} onClick={() => setOpen(true)}>Javobni ko‘rish</button>
        )}
      </div>
      {open && (method.srs ? (
        <div className="grid" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
          {grades.map(([g, label]) => (
            <button key={g} className={g === "easy" ? "primary" : "secondary"} onClick={() => answer(g !== "again", g)}>{label}</button>
          ))}
        </div>
      ) : (
        <div className="row" style={{ justifyContent: "center" }}>
          <button className="secondary" onClick={() => answer(false)}>Bilmadim</button>
          <button className="primary" onClick={() => answer(true)}>Bildim</button>
        </div>
      ))}
    </div>
  );
}

function TypeCard({ card, report, next }: CardProps) {
  const w = card.word, kind = card.kind;
  const [val, setVal] = useState("");
  const [res, setRes] = useState<boolean | null>(null);
  const sentence = useMemo(() => {
    if (kind !== "cloze" || !w.example) return null;
    const re = new RegExp(`\\b${esc(w.english)}\\b`, "i");
    return re.test(w.example) ? w.example.replace(re, "_____") : null;
  }, [kind, w]);
  useEffect(() => { if (kind === "dictation") speak(w.english); }, []); // eslint-disable-line
  function check(e: FormEvent) {
    e.preventDefault();
    if (res !== null || !val.trim()) return;
    const ok = norm(val) === norm(w.english);
    setRes(ok); report(w, ok);
  }
  return (
    <form onSubmit={check} className="center">
      <div style={{ padding: "18px 8px" }}>
        {kind === "typing" && (<><p className="muted">Inglizchasini yozing</p><h1 style={{ margin: 0 }}>{w.uzbek}</h1></>)}
        {kind === "spelling" && (<><p className="muted">Eshiting va imlosi bilan yozing</p><AudioBtn text={w.english} big /><h2>{w.uzbek}</h2></>)}
        {kind === "dictation" && (<><p className="muted">Eshitganingizni yozing</p><AudioBtn text={w.english} big /></>)}
        {kind === "cloze" && (sentence
          ? (<><p className="muted">Bo‘sh joyni to‘ldiring</p><h2>{sentence}</h2><p className="muted">{w.uzbek}</p></>)
          : (<><p className="muted">Harflarni to‘ldiring</p><h1 style={{ letterSpacing: 4, margin: 0 }}>{mask(w.english)}</h1><p className="muted">{w.uzbek}</p></>))}
      </div>
      <input className="field" style={{ width: "100%" }} value={val} onChange={(e) => setVal(e.target.value)}
        disabled={res !== null} autoFocus autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="English…" />
      {res === null ? (
        <button className="primary" type="submit" style={{ marginTop: 12 }}>Tekshirish</button>
      ) : (
        <>
          <p style={{ color: res ? "#71e0c0" : "#f87171" }}>{res ? "✓ To‘g‘ri!" : <>✗ To‘g‘ri javob: <b>{w.english}</b></>}</p>
          <NextBtn next={next} />
        </>
      )}
    </form>
  );
}

function Choice({ card, all, report, next }: CardProps) {
  const w = card.word, timed = card.kind === "speed", listen = card.kind === "listen";
  const [opts] = useState(() => shuffle([w, ...shuffle(all.filter((x) => x.id !== w.id && norm(x.uzbek) !== norm(w.uzbek))).slice(0, 3)]));
  const [sel, setSel] = useState<string | null>(null);
  const [left, setLeft] = useState(8);
  useEffect(() => { if (listen) speak(w.english); }, []); // eslint-disable-line
  useEffect(() => {
    if (!timed || sel) return;
    if (left <= 0) { setSel("__timeout"); report(w, false); return; }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left, sel, timed]); // eslint-disable-line
  function pick(o: VocabWord) { if (sel) return; setSel(o.id); report(w, o.id === w.id); }
  return (
    <div>
      <div className="center" style={{ padding: "14px 8px 18px" }}>
        {listen ? <AudioBtn text={w.english} big /> : <h1 style={{ margin: 0 }}>{w.english}</h1>}
        {timed && !sel && <p className="muted">⏱ {left}</p>}
        {sel === "__timeout" && <p style={{ color: "#f87171" }}>Vaqt tugadi</p>}
      </div>
      {opts.map((o) => (
        <button key={o.id} className={`opt ${sel ? (o.id === w.id ? "ok" : o.id === sel ? "bad" : "") : ""}`} onClick={() => pick(o)}>{o.uzbek}</button>
      ))}
      {sel && <div className="center"><NextBtn next={next} /></div>}
    </div>
  );
}

function Write({ card, method, report, next }: CardProps) {
  const w = card.word;
  const [txt, setTxt] = useState(w.notes?.[method.name] ?? "");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!txt.trim()) return;
    setBusy(true);
    const cur = await db.words.get(w.id);
    if (cur) {
      const patch: Partial<VocabWord> = { notes: { ...(cur.notes ?? {}), [method.name]: txt.trim() } };
      if (method.setsExample && !cur.example) patch.example = txt.trim();
      await db.words.update(w.id, patch);
    }
    await report(w, true);
    next();
  }
  return (
    <div>
      <div className="center" style={{ padding: "10px 8px 14px" }}>
        <h1 style={{ margin: 0 }}>{w.english}</h1>
        <p className="muted">{w.uzbek} <AudioBtn text={w.english} /></p>
      </div>
      <p>{method.prompt}</p>
      <textarea className="field" style={{ width: "100%", minHeight: 90 }} value={txt} onChange={(e) => setTxt(e.target.value)} />
      <div className="row" style={{ marginTop: 12 }}>
        <button className="primary" disabled={busy || !txt.trim()} onClick={save}>Saqlash va keyingisi</button>
        <button className="secondary" onClick={next}>O‘tkazish</button>
      </div>
    </div>
  );
}

function Match({ card, report, next }: CardProps) {
  const group = card.group ?? [];
  const [left] = useState(() => shuffle(group));
  const [right] = useState(() => shuffle(group));
  const [a, setA] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [bad, setBad] = useState<string | null>(null);
  const missed = useRef(new Set<string>());
  function pickRight(w: VocabWord) {
    if (!a || done.includes(w.id)) return;
    if (a === w.id) { setDone((d) => [...d, w.id]); report(w, !missed.current.has(w.id)); }
    else { missed.current.add(a); setBad(w.id); setTimeout(() => setBad(null), 500); }
    setA(null);
  }
  return (
    <div>
      <p className="muted center">Avval inglizcha so‘zni, keyin tarjimasini bosing.</p>
      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <div>{left.map((w) => (
          <button key={w.id} disabled={done.includes(w.id)} className={`opt ${done.includes(w.id) ? "ok" : a === w.id ? "sel" : ""}`} onClick={() => setA(w.id)}>{w.english}</button>
        ))}</div>
        <div>{right.map((w) => (
          <button key={w.id} disabled={done.includes(w.id)} className={`opt ${done.includes(w.id) ? "ok" : bad === w.id ? "bad" : ""}`} onClick={() => pickRight(w)}>{w.uzbek}</button>
        ))}</div>
      </div>
      {done.length === group.length && <div className="center"><NextBtn next={next} /></div>}
    </div>
  );
}
