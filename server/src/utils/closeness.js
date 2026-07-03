// How stars drift with conversation: each day with at least one message
// between you and a match pulls their star closer (+1); each silent day lets
// it drift away (−1). Derived from message history over a rolling window —
// no stored state. Someone you never chatted with sits at neutral 0.

import { Message } from "../models/Message.js";

export const WINDOW_DAYS = 14;
export const MAX_CLOSENESS = 7;

const dayOf = (date) => date.toISOString().slice(0, 10);

const addDays = (dayStr, n) => {
  const d = new Date(`${dayStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return dayOf(d);
};

// Pure scoring: chatDays is a Set of "YYYY-MM-DD" with ≥1 message exchanged,
// firstDay the pair's first-ever chat day. Counted from max(firstDay, window
// start) through today, clamped to ±MAX_CLOSENESS.
export const closenessScore = (chatDays, firstDay, today) => {
  if (!firstDay) return 0;
  let start = addDays(today, -(WINDOW_DAYS - 1));
  if (firstDay > start) start = firstDay;
  let score = 0;
  for (let d = start; d <= today; d = addDays(d, 1)) {
    score += chatDays.has(d) ? 1 : -1;
  }
  return Math.max(-MAX_CLOSENESS, Math.min(MAX_CLOSENESS, score));
};

// Closeness of `me` to each of `otherIds`, as a Map(otherId → score).
// Days are UTC (matching createdAt) — the boundary quirk is invisible in
// practice and keeps the scoring deterministic.
export const closenessForPairs = async (meId, otherIds, today = dayOf(new Date())) => {
  const result = new Map(otherIds.map((id) => [id.toString(), 0]));
  if (otherIds.length === 0) return result;

  const msgs = await Message.find(
    {
      $or: [
        { from: meId, to: { $in: otherIds } },
        { from: { $in: otherIds }, to: meId },
      ],
    },
    { from: 1, to: 1, createdAt: 1 }
  ).lean();

  const byOther = new Map();
  for (const m of msgs) {
    const other = m.from.equals(meId) ? m.to.toString() : m.from.toString();
    if (!byOther.has(other)) byOther.set(other, new Set());
    byOther.get(other).add(dayOf(m.createdAt));
  }

  for (const [other, days] of byOther) {
    const firstDay = [...days].sort()[0];
    result.set(other, closenessScore(days, firstDay, today));
  }
  return result;
};
