import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { signFromDate, signById, elementAffinity } from "../src/utils/zodiac.js";
import { compatibility, pickDailyMatches } from "../src/utils/compat.js";
import { dailyHoroscope } from "../src/utils/horoscope.js";

describe("signFromDate", () => {
  it("maps boundary dates to the right sign", () => {
    assert.equal(signFromDate("1997-08-05"), "leao");
    assert.equal(signFromDate("2000-03-20"), "peixes");
    assert.equal(signFromDate("2000-03-21"), "aries");
    assert.equal(signFromDate("2000-04-19"), "aries");
    assert.equal(signFromDate("2000-04-20"), "touro");
  });

  it("handles the Capricórnio year wrap", () => {
    assert.equal(signFromDate("1990-12-22"), "capricornio");
    assert.equal(signFromDate("1990-12-31"), "capricornio");
    assert.equal(signFromDate("1991-01-01"), "capricornio");
    assert.equal(signFromDate("1991-01-19"), "capricornio");
    assert.equal(signFromDate("1991-01-20"), "aquario");
  });

  it("accepts Date objects", () => {
    assert.equal(signFromDate(new Date(1997, 7, 5)), "leao");
  });
});

describe("elementAffinity", () => {
  it("is symmetric", () => {
    assert.equal(elementAffinity("fogo", "ar"), elementAffinity("ar", "fogo"));
    assert.equal(elementAffinity("terra", "agua"), elementAffinity("agua", "terra"));
  });

  it("favors complementary elements over clashing ones", () => {
    assert.ok(elementAffinity("fogo", "ar") > elementAffinity("fogo", "agua"));
    assert.ok(elementAffinity("terra", "agua") > elementAffinity("ar", "terra"));
  });
});

describe("compatibility", () => {
  const leo = { sign: "leao", quizAnswers: [0, 1, 2, 3, 0, 1, 2, 3] };
  const libra = { sign: "libra", quizAnswers: [0, 1, 2, 3, 0, 1, 2, 3] };
  const taurus = { sign: "touro", quizAnswers: [3, 2, 1, 0, 3, 2, 1, 0] };

  it("stays within 0–100", () => {
    for (const [a, b] of [[leo, libra], [leo, taurus], [libra, taurus]]) {
      const score = compatibility(a, b);
      assert.ok(score >= 0 && score <= 100, `score ${score} out of range`);
    }
  });

  it("is symmetric", () => {
    assert.equal(compatibility(leo, taurus), compatibility(taurus, leo));
  });

  it("rewards identical questionnaire answers", () => {
    assert.ok(compatibility(leo, libra) > compatibility(leo, taurus));
  });

  it("treats missing answers as neutral", () => {
    const noQuiz = { sign: "leao", quizAnswers: [] };
    const score = compatibility(noQuiz, libra);
    assert.ok(score >= 0 && score <= 100);
  });

  it("knows every sign in the table", () => {
    assert.ok(signById("escorpiao"));
    assert.equal(signById("nao-existe"), null);
  });
});

describe("pickDailyMatches", () => {
  const me = { sub: "auth0|me", sign: "leao", quizAnswers: [0, 1, 2, 3, 0, 1, 2, 3] };
  const candidates = Array.from({ length: 12 }, (_, i) => ({
    id: `u${i}`,
    sign: ["aries", "touro", "gemeos", "cancer"][i % 4],
    quizAnswers: [i % 4, (i + 1) % 4, (i + 2) % 4, 0, 1, 2, 3, i % 2],
  }));

  it("reveals 5 matches sorted by score", () => {
    const picks = pickDailyMatches(me, candidates, "2026-07-02");
    assert.equal(picks.length, 5);
    for (let i = 1; i < picks.length; i++) {
      assert.ok(picks[i - 1].score >= picks[i].score);
    }
  });

  it("is deterministic for the same person and day", () => {
    const a = pickDailyMatches(me, candidates, "2026-07-02");
    const b = pickDailyMatches(me, candidates, "2026-07-02");
    assert.deepEqual(a.map((p) => p.user.id), b.map((p) => p.user.id));
  });

  it("returns everyone when the pool is small", () => {
    const picks = pickDailyMatches(me, candidates.slice(0, 3), "2026-07-02");
    assert.equal(picks.length, 3);
  });
});

describe("dailyHoroscope", () => {
  it("is deterministic per sign and day", () => {
    assert.equal(
      dailyHoroscope("leao", "2026-07-02"),
      dailyHoroscope("leao", "2026-07-02")
    );
  });

  it("varies across signs", () => {
    const texts = new Set(
      ["leao", "touro", "gemeos", "peixes", "libra", "aquario"].map((s) =>
        dailyHoroscope(s, "2026-07-02")
      )
    );
    assert.ok(texts.size > 1);
  });
});
