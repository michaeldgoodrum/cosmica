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
const { User } = await import("../src/models/User.js");
const { Message } = await import("../src/models/Message.js");
const { MAX_PHOTOS, PHOTO_UNLOCK_MESSAGES } = await import(
  "../src/routes/users.js"
);
const db = await import("./helpers/db.js");

const app = createApp();
const ME = "demo|fotografa";
const HIM = "demo|modelo";

const PHOTO = "data:image/jpeg;base64,aGVsbG8=";

const makeUser = (sub, name) =>
  request(app).put("/api/users/me").set("x-demo-sub", sub).send({
    name,
    birthDate: "1996-06-06",
    quizAnswers: [0, 0, 0, 0, 0, 0, 0, 0],
  });

const addPhoto = (sub, photo = PHOTO) =>
  request(app)
    .post("/api/users/me/photos")
    .set("x-demo-sub", sub)
    .send({ photo });

// Both directions at once: `mine` from a→b, `theirs` from b→a.
const insertMessages = (a, b, mine, theirs) =>
  Message.insertMany([
    ...Array.from({ length: mine }, () => ({ from: a, to: b, text: "oi" })),
    ...Array.from({ length: theirs }, () => ({ from: b, to: a, text: "oi" })),
  ]);

describe("profile photos + 50-message gate", () => {
  before(db.connect);
  after(db.disconnect);

  let himId;

  beforeEach(async () => {
    await db.clear();
    await makeUser(ME, "Fernanda");
    const res = await makeUser(HIM, "Otávio");
    himId = res.body.id;
  });

  it("owner uploads, sees and removes their own photos", async () => {
    await addPhoto(ME).expect(201);
    const second = await addPhoto(ME).expect(201);
    assert.deepEqual(second.body.photos, [PHOTO, PHOTO]);

    const me = await request(app)
      .get("/api/users/me")
      .set("x-demo-sub", ME)
      .expect(200);
    assert.equal(me.body.photos.length, 2);

    const afterDelete = await request(app)
      .delete("/api/users/me/photos/0")
      .set("x-demo-sub", ME)
      .expect(200);
    assert.equal(afterDelete.body.photos.length, 1);
  });

  it(`rejects invalid photos and enforces the ${MAX_PHOTOS}-photo limit`, async () => {
    await addPhoto(ME, "not-a-data-url").expect(400);
    await addPhoto(ME, "data:text/html;base64,evil").expect(400);
    for (let i = 0; i < MAX_PHOTOS; i++) await addPhoto(ME).expect(201);
    await addPhoto(ME).expect(400);
    await request(app)
      .delete("/api/users/me/photos/99")
      .set("x-demo-sub", ME)
      .expect(404);
  });

  it("hides a match's photos until both sent 50 — then reveals them", async () => {
    await addPhoto(HIM).expect(201);
    const meId = (await User.findOne({ sub: ME }))._id;
    const otherId = (await User.findOne({ sub: HIM }))._id;

    // 49/50 → still locked, with honest progress numbers.
    await insertMessages(meId, otherId, 49, PHOTO_UNLOCK_MESSAGES);
    let res = await request(app)
      .get(`/api/users/${himId}`)
      .set("x-demo-sub", ME)
      .expect(200);
    assert.equal(res.body.photos.unlocked, false);
    assert.deepEqual(res.body.photos.items, []);
    assert.equal(res.body.photos.total, 1);
    assert.equal(res.body.photos.mineSent, 49);
    assert.equal(res.body.photos.theirsSent, PHOTO_UNLOCK_MESSAGES);
    assert.equal(res.body.user.photos, undefined); // never on the user object

    // The 50th message from me unlocks both ways.
    await insertMessages(meId, otherId, 1, 0);
    res = await request(app)
      .get(`/api/users/${himId}`)
      .set("x-demo-sub", ME)
      .expect(200);
    assert.equal(res.body.photos.unlocked, true);
    assert.deepEqual(res.body.photos.items, [PHOTO]);
  });

  it("never leaks photos through the daily matches payload", async () => {
    await addPhoto(HIM).expect(201);
    const res = await request(app)
      .get("/api/daily")
      .set("x-demo-sub", ME)
      .expect(200);
    for (const m of res.body.matches) {
      assert.equal(m.user.photos, undefined);
    }
  });
});
