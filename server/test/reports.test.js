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
const { REPORT_THRESHOLD } = await import("../src/models/Report.js");
const db = await import("./helpers/db.js");

const app = createApp();
const TARGET = "demo|alvo";

const makeUser = (sub, name) =>
  request(app).put("/api/users/me").set("x-demo-sub", sub).send({
    name,
    birthDate: "1996-06-06",
    gender: "mulher",
    quizAnswers: [0, 0, 0, 0, 0, 0, 0, 0],
  });

const report = (sub, targetId, body) =>
  request(app)
    .post(`/api/users/${targetId}/report`)
    .set("x-demo-sub", sub)
    .send(body);

// N distinct users each report the target once.
const pileOn = async (targetId, n) => {
  for (let i = 0; i < n; i++) {
    await makeUser(`demo|d-${i}`, `Denunciante ${i}`);
    await report(`demo|d-${i}`, targetId, { reason: "golpe_spam" }).expect(201);
  }
};

describe("user reports + freeze", () => {
  before(db.connect);
  after(db.disconnect);

  let targetId;

  beforeEach(async () => {
    await db.clear();
    const res = await makeUser(TARGET, "Alvo");
    targetId = res.body.id;
    await makeUser("demo|zelosa", "Zelosa");
  });

  it("requires a valid reason and blocks self/duplicate reports", async () => {
    await report("demo|zelosa", targetId, {}).expect(400);
    await report("demo|zelosa", targetId, { reason: "nao_gostei" }).expect(400);

    await report("demo|zelosa", targetId, {
      reason: "perfil_falso",
      details: "fotos de banco de imagem",
    }).expect(201);
    const dup = await report("demo|zelosa", targetId, {
      reason: "golpe_spam",
    }).expect(400);
    assert.match(dup.body.error, /já denunciou/);

    await report(TARGET, targetId, { reason: "outro" }).expect(400); // self
  });

  it(`freezes the account at ${REPORT_THRESHOLD} distinct reports, not before`, async () => {
    await pileOn(targetId, REPORT_THRESHOLD - 1);

    // 9 reports: still a normal account.
    await request(app).get("/api/daily").set("x-demo-sub", TARGET).expect(200);
    await request(app)
      .get(`/api/users/${targetId}`)
      .set("x-demo-sub", "demo|zelosa")
      .expect(200);

    // The 10th distinct report flips the switch.
    await makeUser("demo|decima", "Décima");
    await report("demo|decima", targetId, { reason: "mensagens_ofensivas" }).expect(201);

    // Frozen out of the app...
    await request(app).get("/api/daily").set("x-demo-sub", TARGET).expect(403);
    await request(app).get("/api/messages").set("x-demo-sub", TARGET).expect(403);
    await request(app)
      .put("/api/users/me")
      .set("x-demo-sub", TARGET)
      .send({ name: "Alvo", birthDate: "1996-06-06" })
      .expect(403);

    // ...but GET /me still answers, flagged, so the client can explain.
    const me = await request(app)
      .get("/api/users/me")
      .set("x-demo-sub", TARGET)
      .expect(200);
    assert.equal(me.body.frozen, true);

    // Invisible to everyone else: profile 404s and messages bounce.
    await request(app)
      .get(`/api/users/${targetId}`)
      .set("x-demo-sub", "demo|zelosa")
      .expect(404);
    await request(app)
      .post(`/api/messages/${targetId}`)
      .set("x-demo-sub", "demo|zelosa")
      .send({ text: "oi?" })
      .expect(404);
  });

  it("drops a freshly frozen user from cached daily matches", async () => {
    // Zelosa's reading caches Alvo as a match (only candidate).
    const before = await request(app)
      .get("/api/daily")
      .set("x-demo-sub", "demo|zelosa")
      .expect(200);
    assert.ok(before.body.matches.some((m) => m.user.id === targetId));

    await pileOn(targetId, REPORT_THRESHOLD);

    const after = await request(app)
      .get("/api/daily")
      .set("x-demo-sub", "demo|zelosa")
      .expect(200);
    assert.ok(!after.body.matches.some((m) => m.user.id === targetId));
  });
});
