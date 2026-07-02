// Compatibility scoring — the heart of the matching. Mirrored in
// src/utils/compat.js on the client; keep in sync.

import seedrandom from "seedrandom";
import { signById, elementAffinity } from "./zodiac.js";

// Returns 0–100. Weighs the zodiac affinity (45%) against how similarly the
// two answered the questionnaire (55%) — the questions are the core signal,
// the stars set the mood.
export const compatibility = (a, b) => {
  const sa = signById(a.sign);
  const sb = signById(b.sign);
  let zodiac = sa && sb ? elementAffinity(sa.element, sb.element) : 0.5;
  if (a.sign && a.sign === b.sign) zodiac = Math.min(1, zodiac + 0.05);

  const ansA = a.quizAnswers || [];
  const ansB = b.quizAnswers || [];
  const n = Math.min(ansA.length, ansB.length);
  let quiz = 0.5; // no data → neutral
  if (n > 0) {
    let equal = 0;
    for (let i = 0; i < n; i++) if (ansA[i] === ansB[i]) equal++;
    quiz = equal / n;
  }

  return Math.round((0.45 * zodiac + 0.55 * quiz) * 100);
};

// Picks the day's matches: rank everyone by score, keep the top of the pool,
// then let the "stars" (a date-seeded shuffle) reveal 5 of them — stable all
// day, reshuffles at midnight.
export const pickDailyMatches = (me, candidates, dateStr, count = 5) => {
  const scored = candidates
    .map((user) => ({ user, score: compatibility(me, user) }))
    .sort((x, y) => y.score - x.score);

  const pool = scored.slice(0, Math.max(count * 2, 10));
  const rand = seedrandom(`${me.sub || me.id}:${dateStr}`);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, count).sort((x, y) => y.score - x.score);
};
