import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

// Demo-auth mode must be active regardless of the shell's environment.
delete process.env.AUTH0_DOMAIN;
delete process.env.AUTH0_AUDIENCE;
// No network in tests.
process.env.GEOCODE_REMOTE = "off";

const { createApp } = await import("../src/app.js");
const { User } = await import("../src/models/User.js");
const { Message } = await import("../src/models/Message.js");
const { MAX_CONVERSATIONS } = await import("../src/routes/messages.js");
const db = await import("./helpers/db.js");

const app = createApp();
const ME = "demo|romeu";
const HER = "demo|julieta";

const makeUser = (sub, name) =>
  request(app).put("/api/users/me").set("x-demo-sub", sub).send({
    name,
    birthDate: "1996-06-06",
    quizAnswers: [0, 0, 0, 0, 0, 0, 0, 0],
  });

describe("messages API", () => {
  before(db.connect);
  after(db.disconnect);

  let julietaId;

  beforeEach(async () => {
    await db.clear();
    await makeUser(ME, "Romeu");
    const res = await makeUser(HER, "Julieta");
    julietaId = res.body.id;
  });

  it("sends a message and reads the thread from both sides", async () => {
    const sent = await request(app)
      .post(`/api/messages/${julietaId}`)
      .set("x-demo-sub", ME)
      .send({ text: "A Lua cresce no seu setor do romance 🌙", isOpener: true })
      .expect(201);

    assert.equal(sent.body.fromMe, true);
    assert.equal(sent.body.isOpener, true);

    const mine = await request(app)
      .get(`/api/messages/${julietaId}`)
      .set("x-demo-sub", ME)
      .expect(200);
    assert.equal(mine.body.messages.length, 1);
    assert.equal(mine.body.messages[0].fromMe, true);
    assert.equal(mine.body.user.name, "Julieta");

    const romeuId = (
      await User.findOne({ sub: ME })
    )._id.toString();
    const hers = await request(app)
      .get(`/api/messages/${romeuId}`)
      .set("x-demo-sub", HER)
      .expect(200);
    assert.equal(hers.body.messages.length, 1);
    assert.equal(hers.body.messages[0].fromMe, false);
    assert.equal(hers.body.messages[0].isOpener, true);
  });

  it("lists conversations with the latest message first", async () => {
    await request(app)
      .post(`/api/messages/${julietaId}`)
      .set("x-demo-sub", ME)
      .send({ text: "oi!" });
    await request(app)
      .post(`/api/messages/${julietaId}`)
      .set("x-demo-sub", ME)
      .send({ text: "tudo bem?" });

    const res = await request(app)
      .get("/api/messages")
      .set("x-demo-sub", ME)
      .expect(200);

    assert.equal(res.body.max, MAX_CONVERSATIONS);
    assert.equal(res.body.conversations.length, 1);
    assert.equal(res.body.conversations[0].user.name, "Julieta");
    assert.equal(res.body.conversations[0].last.text, "tudo bem?");
    assert.equal(res.body.conversations[0].last.fromMe, true);
  });

  it(`caps new conversations at ${MAX_CONVERSATIONS}, keeping existing threads open`, async () => {
    const meId = (await User.findOne({ sub: ME }))._id;

    // Fill every slot with synthetic partners.
    const others = await User.insertMany(
      Array.from({ length: MAX_CONVERSATIONS }, (_, i) => ({
        sub: `seed|cap-${i}`,
        name: `Pessoa ${i}`,
        birthDate: "1995-01-01",
        sign: "aries",
      }))
    );
    await Message.insertMany(
      others.map((o) => ({ from: meId, to: o._id, text: "oi" }))
    );

    // 11th conversation → blocked.
    const blocked = await request(app)
      .post(`/api/messages/${julietaId}`)
      .set("x-demo-sub", ME)
      .send({ text: "olá!" })
      .expect(400);
    assert.match(blocked.body.error, /conversas/);

    // An existing thread still flows.
    await request(app)
      .post(`/api/messages/${others[0]._id}`)
      .set("x-demo-sub", ME)
      .send({ text: "continuando..." })
      .expect(201);

    // And receiving is never blocked: Julieta (0 conversations) can write to me.
    const romeuId = meId.toString();
    await request(app)
      .post(`/api/messages/${romeuId}`)
      .set("x-demo-sub", HER)
      .send({ text: "oi Romeu" })
      .expect(201);
  });

  it("rejects empty messages and unknown recipients", async () => {
    await request(app)
      .post(`/api/messages/${julietaId}`)
      .set("x-demo-sub", ME)
      .send({ text: "   " })
      .expect(400);

    await request(app)
      .post("/api/messages/000000000000000000000000")
      .set("x-demo-sub", ME)
      .send({ text: "olá" })
      .expect(404);
  });
});
