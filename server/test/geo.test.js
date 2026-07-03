import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import request from "supertest";

// Demo-auth mode must be active regardless of the shell's environment.
delete process.env.AUTH0_DOMAIN;
delete process.env.AUTH0_AUDIENCE;
// Geocoding is exercised against a local stub, never the network.
delete process.env.GEOCODE_REMOTE;
process.env.HOROSCOPE_REMOTE = "off";

const { createApp } = await import("../src/app.js");
const { distanceKm, withinDistance } = await import("../src/utils/geo.js");
const db = await import("./helpers/db.js");

const app = createApp();

const SP = { lat: -23.55, lng: -46.63 };
const RJ = { lat: -22.91, lng: -43.17 };
const POA = { lat: -30.03, lng: -51.23 };

describe("distance math", () => {
  it("measures real-world distances (São Paulo ↔ Rio ≈ 360 km)", () => {
    const d = distanceKm(SP, RJ);
    assert.ok(d > 330 && d < 390, `got ${d}`);
    assert.equal(Math.round(distanceKm(SP, SP)), 0);
  });

  it("applies the tighter of the two caps, mutually", () => {
    const near = { location: SP, maxDistanceKm: 500 };
    const far = { location: POA, maxDistanceKm: null };
    assert.equal(withinDistance(near, { location: RJ }), true);
    assert.equal(withinDistance(near, far), false); // ~850 km > my 500
    assert.equal(withinDistance(far, near), false); // their cap gates me too
  });

  it("fails open without caps or without coordinates", () => {
    assert.equal(withinDistance({ location: SP }, { location: POA }), true);
    assert.equal(
      withinDistance({ location: SP, maxDistanceKm: 10 }, { location: null }),
      true
    );
    assert.equal(withinDistance({ maxDistanceKm: 10 }, { location: RJ }), true);
  });
});

// Stub geocoder: resolves any "…, XX" city to fixed coordinates per prefix.
const CITIES = {
  "São Paulo, SP": SP,
  "Rio de Janeiro, RJ": RJ,
  "Porto Alegre, RS": POA,
};

const geoServer = createServer((req, res) => {
  const q = new URL(req.url, "http://localhost").searchParams.get("q");
  const hit = CITIES[q];
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(hit ? [{ lat: String(hit.lat), lon: String(hit.lng) }] : []));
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

describe("city geocoding + max distance", () => {
  before(async () => {
    await db.connect();
    await new Promise((r) => geoServer.listen(0, "127.0.0.1", r));
    process.env.GEOCODE_API_URL = `http://127.0.0.1:${geoServer.address().port}`;
  });

  after(async () => {
    geoServer.close();
    await db.disconnect();
  });

  beforeEach(db.clear);

  it("geocodes the city on save and validates the distance cap", async () => {
    const res = await makeUser("demo|geo", "Geo", {
      city: "São Paulo, SP",
      maxDistanceKm: 100,
    }).expect(200);
    assert.equal(res.body.maxDistanceKm, 100);
    assert.equal(res.body.location, undefined); // coordinates stay private

    await makeUser("demo|geo", "Geo", { maxDistanceKm: -5 }).expect(400);
    await makeUser("demo|geo", "Geo", { maxDistanceKm: "perto" }).expect(400);
  });

  it("shows the distance between two located profiles", async () => {
    await makeUser("demo|a", "Ana", { city: "São Paulo, SP" });
    const b = await makeUser("demo|b", "Bea", { city: "Rio de Janeiro, RJ" });

    const res = await request(app)
      .get(`/api/users/${b.body.id}`)
      .set("x-demo-sub", "demo|a")
      .expect(200);
    assert.ok(res.body.distanceKm > 330 && res.body.distanceKm < 390);
  });

  it("keeps far-away people out of the daily matches", async () => {
    // Me in SP with a tight cap; 5 in RJ (in range), 5 in POA (out of range).
    await makeUser("demo|geo", "Geo", {
      city: "São Paulo, SP",
      maxDistanceKm: 500,
    });
    for (let i = 0; i < 5; i++) {
      await makeUser(`demo|rj-${i}`, `Rio ${i}`, { city: "Rio de Janeiro, RJ" });
      await makeUser(`demo|poa-${i}`, `Poa ${i}`, { city: "Porto Alegre, RS" });
    }

    const res = await request(app)
      .get("/api/daily")
      .set("x-demo-sub", "demo|geo")
      .expect(200);

    assert.equal(res.body.matches.length, 5);
    for (const m of res.body.matches) {
      assert.match(m.user.name, /^Rio /);
    }
  });
});
