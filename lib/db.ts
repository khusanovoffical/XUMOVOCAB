import Dexie, { type Table } from "dexie";
export type VocabWord = {
  id: string; english: string; uzbek: string; example?: string;
  createdAt: string; dueAt: string; intervalDays: number; repetitions: number;
  easeFactor: number; lastGrade?: string; source?: "manual" | "camera" | "import";
};
class VocabDB extends Dexie {
  words!: Table<VocabWord,string>;
  constructor() {
    super("xumovocab");
    this.version(1).stores({ words: "id, english, dueAt, createdAt" });
  }
}
export const db = new VocabDB();
export function makeWord(english:string, uzbek:string, source:VocabWord["source"]="manual"):VocabWord {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), english: english.trim(), uzbek: uzbek.trim(),
    createdAt: now, dueAt: now, intervalDays: 0, repetitions: 0, easeFactor: 2.5, source };
}
