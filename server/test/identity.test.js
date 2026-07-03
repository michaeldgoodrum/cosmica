import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

// Demo-auth mode must be active regardless of the shell's environment.
delete process.env.AUTH0_DOMAIN;
delete process.env.AUTH0_AUDIENCE;
// No network in tests.
process.env.GEOCODE_REMOTE = "off";
process.env.HOROSCOPE_REMOTE = "off";

const { createApp } = await import("../src/app.js");
const { genderCompatible } = await import("../src/utils/identity.js");
const db = await import("./helpers/db.js");

const app = createApp();

describe("genderCompatible", () => {
  const homem = (showMe) => ({ gender: "homem", showMe });
  const mulher = (showMe) => ({ gender: "mulher", showMe });
  const nb = (showMe) => ({ gender: "nao_binario", showMe });

  it("is mutual — both preferences must accept the other", () => {
    assert.equal(genderCompatible(mulher("homens"), homem("mulheres")), true);
    assert.equal(genderCompatible(mulher("homens"), homem("homens")), false);
    assert.equal(genderCompatible(homem("todos"), mulher("mulheres")), false);
  });

  it("'todos' accepts every gender", () => {
    assert.equal(genderCompatible(nb("todos"), mulher("todos")), true);
    assert.equal(genderCompatible(homem("todos"), nb("todos")), true);
  });

  it("fails open for pre-feature profiles with missing fields", () => {
    assert.equal(genderCompatible({}, {}), true);
    assert.equal(genderCompatible(mulher("homens"), { showMe: "todos" }), true);
    assert.equal(genderCompatible({ gender: "homem" }, mulher("homens")), true);
  });
});

const makeUser = (sub, name, extra = {}) =>
  request(app)
    .put("/api/users/me")
    .set("x-demo-sub", sub)
    .send({
      name,
      birthDate: "1996-06-06",
      quizAnswers: [0, 0, 0, 0, 0, 0, 0, 0],
      ...extra,
    });

describe("identity preferences API", () => {
  before(db.connect);
  after(db.disconnect);
  beforeEach(db.clear);

  it("saves identity fields and validates them", async () => {
    const res = await makeUser("demo|id", "Id", {
      gender: "mulher",
      showMe: "mulheres",
      orientations: ["lesbica", "queer"],
      showOrientation: false,
    }).expect(200);
    assert.equal(res.body.gender, "mulher");
    assert.equal(res.body.showMe, "mulheres");
    assert.deepEqual(res.body.orientations, ["lesbica", "queer"]);
    assert.equal(res.body.showOrientation, false);

    await makeUser("demo|id", "Id", { gender: "marciano" }).expect(400);
    await makeUser("demo|id", "Id", { showMe: "ninguem" }).expect(400);
    await makeUser("demo|id", "Id", {
      orientations: ["hetero", "gay", "queer", "bissexual"], // 4 > 3
    }).expect(400);
    await makeUser("demo|id", "Id", { orientations: ["vulcana"] }).expect(400);
  });

  it("respects the orientation display toggle on public profiles", async () => {
    const open = await makeUser("demo|aberta", "Aberta", {
      gender: "mulher",
      orientations: ["bissexual"],
      showOrientation: true,
    });
    const closed = await makeUser("demo|reservada", "Reservada", {
      gender: "mulher",
      orientations: ["demissexual"],
      showOrientation: false,
    });
    await makeUser("demo|espia", "Espia", { gender: "homem" });

    const seen = await request(app)
      .get(`/api/users/${open.body.id}`)
      .set("x-demo-sub", "demo|espia")
      .expect(200);
    assert.deepEqual(seen.body.orientations, ["bissexual"]);
    assert.equal(seen.body.user.gender, "mulher"); // gender is public
    assert.equal(seen.body.user.orientations, undefined); // never on user obj

    const hidden = await request(app)
      .get(`/api/users/${closed.body.id}`)
      .set("x-demo-sub", "demo|espia")
      .expect(200);
    assert.deepEqual(hidden.body.orientations, []);
  });

  it("re-reveals today's cached matches when preferences change mid-day", async () => {
    for (let i = 0; i < 5; i++) {
      await makeUser(`demo|h-${i}`, `Homem ${i}`, { gender: "homem", showMe: "todos" });
      await makeUser(`demo|m-${i}`, `Mulher ${i}`, { gender: "mulher", showMe: "todos" });
    }
    await makeUser("demo|ela", "Ela", { gender: "mulher", showMe: "todos" });

    // The day's reading is cached with men in it...
    const before = await request(app)
      .get("/api/daily")
      .set("x-demo-sub", "demo|ela")
      .expect(200);
    assert.ok(before.body.matches.some((m) => /^Homem /.test(m.user.name)));

    // ...then she switches to women only — the same day's feed must follow.
    await makeUser("demo|ela", "Ela", { gender: "mulher", showMe: "mulheres" });
    const after = await request(app)
      .get("/api/daily")
      .set("x-demo-sub", "demo|ela")
      .expect(200);
    assert.equal(after.body.matches.length, 5);
    for (const m of after.body.matches) {
      assert.match(m.user.name, /^Mulher /);
    }
    assert.equal(after.body.horoscope, before.body.horoscope); // reading itself survives

    // Stable afterwards: a second read doesn't re-roll.
    const again = await request(app)
      .get("/api/daily")
      .set("x-demo-sub", "demo|ela")
      .expect(200);
    assert.deepEqual(
      again.body.matches.map((m) => m.user.id),
      after.body.matches.map((m) => m.user.id)
    );
  });

  it("daily matches honor both sides' show-me preferences", async () => {
    await makeUser("demo|ela", "Ela", { gender: "mulher", showMe: "homens" });
    // 5 men who want women (in), 3 men who want men (out — their preference
    // excludes her), 3 women (out — her preference excludes them).
    for (let i = 0; i < 5; i++)
      await makeUser(`demo|h-${i}`, `Homem ${i}`, {
        gender: "homem",
        showMe: "mulheres",
      });
    for (let i = 0; i < 3; i++)
      await makeUser(`demo|hh-${i}`, `Gay ${i}`, {
        gender: "homem",
        showMe: "homens",
      });
    for (let i = 0; i < 3; i++)
      await makeUser(`demo|m-${i}`, `Mulher ${i}`, {
        gender: "mulher",
        showMe: "todos",
      });

    const res = await request(app)
      .get("/api/daily")
      .set("x-demo-sub", "demo|ela")
      .expect(200);

    assert.equal(res.body.matches.length, 5);
    for (const m of res.body.matches) {
      assert.match(m.user.name, /^Homem /);
    }
  });
});
