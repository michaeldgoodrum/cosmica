import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

// Demo-auth mode must be active regardless of the shell's environment.
delete process.env.AUTH0_DOMAIN;
delete process.env.AUTH0_AUDIENCE;
// No network in tests — horoscopes come from the local generator, cities
// stay ungeocoded.
process.env.HOROSCOPE_REMOTE = "off";
process.env.GEOCODE_REMOTE = "off";

const mongoose = (await import("mongoose")).default;
const { createApp } = await import("../src/app.js");
const { User } = await import("../src/models/User.js");
const { Message } = await import("../src/models/Message.js");
const { signFromDate } = await import("../src/utils/zodiac.js");
const { seedUsers } = await import("../src/data/seedData.js");
const db = await import("./helpers/db.js");

const app = createApp();
const ME = "demo|tester";

const createProfile = (sub = ME, name = "Jordan") =>
  request(app).put("/api/users/me").set("x-demo-sub", sub).send({
    name,
    birthDate: "1995-12-30", // capricórnio
    city: "São Paulo, SP",
    bio: "teste",
    avatar: "🌙",
    quizAnswers: [0, 1, 2, 3, 0, 1, 2, 3],
  });

const like = (sub, liked) =>
  request(app).post("/api/daily/like").set("x-demo-sub", sub).send({ liked });

describe("daily reading API", () => {
  before(db.connect);
  after(db.disconnect);

  beforeEach(async () => {
    await db.clear();
    await User.insertMany(
      seedUsers.map((u) => ({ ...u, sign: signFromDate(u.birthDate) }))
    );
    await createProfile();
  });

  it("requires authentication", async () => {
    await request(app).get("/api/daily").expect(401);
  });

  it("requires a profile", async () => {
    await request(app)
      .get("/api/daily")
      .set("x-demo-sub", "demo|no-profile")
      .expect(400);
  });

  it("reveals 5 matches with a horoscope for the day", async () => {
    const res = await request(app)
      .get("/api/daily")
      .set("x-demo-sub", ME)
      .expect(200);

    assert.equal(res.body.sign, "capricornio");
    assert.equal(typeof res.body.horoscope, "string");
    assert.ok(res.body.horoscope.length > 20);
    assert.equal(res.body.liked, false);
    assert.equal(res.body.likes, 0);
    assert.equal(res.body.matches.length, 5);
    for (const m of res.body.matches) {
      assert.ok(m.user.id);
      assert.ok(m.user.name);
      assert.equal(m.user.sub, undefined); // auth subject never leaks
      assert.ok(m.score >= 0 && m.score <= 100);
    }
  });

  it("returns the same reading all day (cached)", async () => {
    const first = await request(app).get("/api/daily").set("x-demo-sub", ME);
    const second = await request(app).get("/api/daily").set("x-demo-sub", ME);
    assert.deepEqual(
      first.body.matches.map((m) => m.user.id),
      second.body.matches.map((m) => m.user.id)
    );
    assert.equal(first.body.horoscope, second.body.horoscope);
  });

  it("persists likes on today's horoscope", async () => {
    await like(ME, true).expect(200);

    const res = await request(app).get("/api/daily").set("x-demo-sub", ME);
    assert.equal(res.body.liked, true);
    assert.equal(res.body.likes, 1);
  });

  it("stars drift closer with chat days (closeness)", async () => {
    const first = await request(app).get("/api/daily").set("x-demo-sub", ME);
    for (const m of first.body.matches) assert.equal(m.closeness, 0);

    // Chatted with the first match today and yesterday → +2.
    const target = first.body.matches[0].user;
    const meId = (await User.findOne({ sub: ME }))._id;
    const at = (daysAgo) => new Date(Date.now() - daysAgo * 86_400_000);
    await Message.collection.insertMany([
      { from: meId, to: new mongoose.Types.ObjectId(target.id), text: "oi", createdAt: at(0) },
      { from: new mongoose.Types.ObjectId(target.id), to: meId, text: "oi!", createdAt: at(1) },
    ]);

    const res = await request(app).get("/api/daily").set("x-demo-sub", ME);
    const drifted = res.body.matches.find((m) => m.user.id === target.id);
    assert.equal(drifted.closeness, 2);
    for (const m of res.body.matches) {
      if (m.user.id !== target.id) assert.equal(m.closeness, 0);
    }
  });

  it("counts likes across everyone with the same sign", async () => {
    const OTHER = "demo|tester2";
    await createProfile(OTHER, "Luna"); // same birth date → same sign

    await like(ME, true);
    const res = await like(OTHER, true).expect(200);
    assert.equal(res.body.likes, 2);

    // Same message for both — likes belong to the shared horoscope of the day.
    const mine = await request(app).get("/api/daily").set("x-demo-sub", ME);
    const theirs = await request(app).get("/api/daily").set("x-demo-sub", OTHER);
    assert.equal(mine.body.horoscope, theirs.body.horoscope);
    assert.equal(mine.body.likes, 2);

    // Unliking gives the like back; repeating a like never double-counts.
    const unliked = await like(OTHER, false);
    assert.equal(unliked.body.likes, 1);
    const again = await like(ME, true);
    assert.equal(again.body.likes, 1);
  });
});

describe("users API", () => {
  before(db.connect);
  after(db.disconnect);

  beforeEach(async () => {
    await db.clear();
  });

  it("404s before onboarding, then returns the created profile", async () => {
    await request(app).get("/api/users/me").set("x-demo-sub", ME).expect(404);

    const created = await createProfile().expect(200);
    assert.equal(created.body.name, "Jordan");
    assert.equal(created.body.sign, "capricornio"); // computed server-side

    const me = await request(app)
      .get("/api/users/me")
      .set("x-demo-sub", ME)
      .expect(200);
    assert.equal(me.body.id, created.body.id);
  });

  it("rejects invalid profiles", async () => {
    await request(app)
      .put("/api/users/me")
      .set("x-demo-sub", ME)
      .send({ name: "", birthDate: "not-a-date" })
      .expect(400);
  });

  it("computes compatibility against another profile", async () => {
    await createProfile();
    const other = await User.create({
      sub: "seed|x",
      name: "Estrela",
      birthDate: "1996-06-06",
      sign: signFromDate("1996-06-06"),
      quizAnswers: [0, 1, 2, 3, 0, 1, 2, 3],
    });

    const res = await request(app)
      .get(`/api/users/${other._id}`)
      .set("x-demo-sub", ME)
      .expect(200);

    assert.equal(res.body.user.name, "Estrela");
    assert.ok(res.body.score >= 0 && res.body.score <= 100);
  });
});
