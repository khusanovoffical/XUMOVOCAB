export type ReviewGrade = "again" | "hard" | "good" | "easy";
export type ReviewWord = { intervalDays:number; repetitions:number; easeFactor:number };
/**
 * XUMOVOCAB default schedule: 2, 4, 6 days.
 * "Again" returns tomorrow; successful reviews advance through 2/4/6,
 * then grow gradually. This is a practical configurable schedule, not a
 * claim that one interval sequence is optimal for every learner.
 */
export function nextReview(word: ReviewWord, grade: ReviewGrade, now = new Date()) {
  let interval = word.intervalDays;
  let reps = word.repetitions;
  let ease = word.easeFactor || 2.5;
  ease = Math.max(1.3, Math.min(3.0, ease));
  if (grade === "again") { interval = 1; reps = 0; ease = Math.max(1.3, ease - 0.2); }
  else {
    const base = [2,4,6];
    if (reps >= 0 && reps < 3) interval = base[reps];
    else interval = Math.max(interval + 2, Math.round(interval * (grade === "easy" ? ease + 0.4 : ease)));
    if (grade === "hard") { interval = Math.max(1, Math.round(interval * 0.75)); ease = Math.max(1.3, ease - 0.15); }
    if (grade === "easy") ease = Math.min(3.0, ease + 0.15);
    reps += 1;
  }
  const dueAt = new Date(now);
  dueAt.setDate(dueAt.getDate() + interval);
  return { intervalDays: interval, repetitions: reps, easeFactor: ease, dueAt: dueAt.toISOString() };
}
