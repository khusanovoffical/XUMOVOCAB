import Dexie, { type Table } from "dexie";

export type VocabWord = {
  id: string; english: string; uzbek: string; example?: string;
  createdAt: string; dueAt: string; intervalDays: number; repetitions: number;
  easeFactor: number; lastGrade?: string; lastReviewedAt?: string;
  reviewDates?: string[]; source?: "manual" | "camera" | "import";
  /** Metod nomi -> foydalanuvchi yozgan eslatma (sinonim, assotsiatsiya va h.k.) */
  notes?: Record<string, string>;
  /** Mashqlarda necha marta xato qilingan (Error Review shu bilan ishlaydi) */
  wrong?: number;
};
export type Activity = { day: string; count: number };
type LegacyActivity = { day?: string; date?: string; count?: number };

class VocabDB extends Dexie {
  words!: Table<VocabWord, string>;
  activity!: Table<Activity, string>;
  constructor() {
    super("xumovocab");
    this.version(1).stores({ words: "id, english, dueAt, createdAt" });
    this.version(2).stores({ words: "id, english, dueAt, createdAt", activity: "day" });
    this.version(3).stores({ words: "id, english, dueAt, createdAt", activity: "day" }).upgrade(async tx => {
      const activity = tx.table("activity");
      const rows = await activity.toArray() as LegacyActivity[];
      const normalized: Activity[] = rows.flatMap(row => {
        const day = row.day ?? row.date;
        return day ? [{ day, count: row.count ?? 0 }] : [];
      });
      await activity.clear();
      await activity.bulkPut(normalized);
    });
  }
}
export const db = new VocabDB();

// crypto.randomUUID faqat HTTPS/localhost'da bor — zaxira variant
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function makeWord(english: string, uzbek: string, source: VocabWord["source"] = "manual"): VocabWord {
  const now = new Date().toISOString();
  return { id: uid(), english: english.trim(), uzbek: uzbek.trim(),
    createdAt: now, dueAt: now, intervalDays: 0, repetitions: 0, easeFactor: 2.5,
    reviewDates: [], source };
}

/** Dublikat bo'lsa false qaytaradi (katta-kichik harfga qaramaydi). */
export async function addWord(english: string, uzbek: string, source: VocabWord["source"] = "manual", example?: string) {
  const e = english.trim(), u = uzbek.trim();
  if (!e || !u) return false;
  if (await db.words.where("english").equalsIgnoreCase(e).count()) return false;
  const w = makeWord(e, u, source);
  if (example?.trim()) w.example = example.trim();
  await db.words.add(w);
  return true;
}

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export async function logActivity(n = 1) {
  const day = dayKey();
  const row = await db.activity.get(day);
  await db.activity.put({ day, count: (row?.count ?? 0) + n });
}

export function calcStreak(rows: Activity[]) {
  const set = new Set(rows.filter((r) => r.count > 0).map((r) => r.day));
  const d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1); // bugun hali boshlanmagan bo'lsa kechadan sanaymiz
  let s = 0;
  while (set.has(dayKey(d))) { s++; d.setDate(d.getDate() - 1); }
  return s;
}
