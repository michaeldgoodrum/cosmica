import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  starRadius,
  starDistances,
  NEAR,
  FAR,
  CLOSENESS_STEP,
  MIN_DIST,
  MAX_DIST,
} from "./constellation.js";

describe("starRadius", () => {
  it("stays at the minimum up to 70%", () => {
    assert.equal(starRadius(0), 5);
    assert.equal(starRadius(56), 5);
    assert.equal(starRadius(70), 5);
  });

  it("grows with the score above 70%", () => {
    assert.ok(starRadius(80) > starRadius(71));
    assert.equal(starRadius(100), 5 + 30 * 0.22);
  });
});

describe("starDistances", () => {
  it("puts the day's best match nearest and the weakest farthest", () => {
    const [best, mid, worst] = starDistances([56, 53, 50]);
    assert.equal(best, NEAR);
    assert.equal(worst, FAR);
    assert.ok(best < mid && mid < worst);
  });

  it("spreads a narrow score band across the full range", () => {
    const d = starDistances([56, 56, 54, 52, 50]);
    assert.equal(Math.min(...d), NEAR);
    assert.equal(Math.max(...d), FAR);
    assert.equal(d[0], d[1]); // tied scores share a distance
  });

  it("never leaves higher scores farther than lower ones", () => {
    const scores = [91, 78, 78, 64, 40];
    const d = starDistances(scores);
    for (let i = 1; i < d.length; i++) assert.ok(d[i] >= d[i - 1]);
  });

  it("parks everyone mid-ring when all scores tie", () => {
    assert.deepEqual(starDistances([60, 60, 60]), [165, 165, 165]);
  });

  it("pulls chatty stars closer and pushes silent ones away", () => {
    const [quiet, chatty, ghosted] = starDistances(
      [60, 60, 60],
      [0, 3, -3]
    );
    assert.equal(chatty, quiet - 3 * CLOSENESS_STEP);
    assert.equal(ghosted, quiet + 3 * CLOSENESS_STEP);
  });

  it("clamps closeness shifts inside the ring", () => {
    const [nearest, farthest] = starDistances([90, 40], [7, -7]);
    assert.equal(nearest, MIN_DIST); // NEAR − 63 would leave the ring
    assert.equal(farthest, MAX_DIST); // FAR + 63 likewise
  });
});
