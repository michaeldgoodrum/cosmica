import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  closenessScore,
  MAX_CLOSENESS,
} from "../src/utils/closeness.js";

const days = (...d) => new Set(d);

describe("closenessScore", () => {
  it("is neutral for someone you never chatted with", () => {
    assert.equal(closenessScore(new Set(), null, "2026-07-03"), 0);
  });

  it("counts chat days up and silent days down", () => {
    // First chat yesterday, chatted both days → +2.
    assert.equal(
      closenessScore(days("2026-07-02", "2026-07-03"), "2026-07-02", "2026-07-03"),
      2
    );
    // One chat 5 days ago, silent since → 1 − 5 = −4.
    assert.equal(
      closenessScore(days("2026-06-28"), "2026-06-28", "2026-07-03"),
      -4
    );
  });

  it("clamps long streaks and long silences to ±MAX_CLOSENESS", () => {
    const streak = new Set(
      Array.from({ length: 14 }, (_, i) =>
        new Date(Date.UTC(2026, 5, 20 + i)).toISOString().slice(0, 10)
      )
    );
    assert.equal(
      closenessScore(streak, "2026-06-20", "2026-07-03"),
      MAX_CLOSENESS
    );
    assert.equal(
      closenessScore(days("2026-06-01"), "2026-06-01", "2026-07-03"),
      -MAX_CLOSENESS
    );
  });

  it("only looks at the rolling window, not ancient history", () => {
    // First chat long ago but also chatted every day this window → max.
    const everyDay = new Set(
      Array.from({ length: 40 }, (_, i) => {
        const d = new Date(Date.UTC(2026, 5, 1 + i));
        return d.toISOString().slice(0, 10);
      })
    );
    assert.equal(
      closenessScore(everyDay, "2026-06-01", "2026-07-03"),
      MAX_CLOSENESS
    );
  });
});
