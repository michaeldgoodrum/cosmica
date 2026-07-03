import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";

// The remote path must be exercised — against local stubs, never the network.
delete process.env.HOROSCOPE_REMOTE;

const { getOrCreateHoroscope } = await import("../src/utils/horoscopeSource.js");
const { Horoscope } = await import("../src/models/Horoscope.js");
const { dailyHoroscope, todayISO } = await import("../src/utils/horoscope.js");
const db = await import("./helpers/db.js");

// Stubs for the free horoscope API and the translation API.
const api = { status: 200, horoscope: "Love is near.", date: "", calls: 0 };
const translate = { status: 200, calls: 0 };

const apiServer = createServer((_req, res) => {
  api.calls++;
  res.writeHead(api.status, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ date: api.date, horoscope: api.horoscope }));
});

// Echoes each chunk as "PT[chunk]" so translation is visible in the result.
const translateServer = createServer((req, res) => {
  translate.calls++;
  const q = new URL(req.url, "http://localhost").searchParams.get("q");
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(
    JSON.stringify({
      responseStatus: translate.status,
      responseData: {
        translatedText: translate.status === 200 ? `PT[${q}]` : null,
      },
    })
  );
});

const listen = (server) =>
  new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () =>
      resolve(`http://127.0.0.1:${server.address().port}`)
    );
  });

describe("horoscope source", () => {
  before(async () => {
    await db.connect();
    process.env.HOROSCOPE_API_URL = await listen(apiServer);
    process.env.TRANSLATE_API_URL = `${await listen(translateServer)}/get`;
  });

  after(async () => {
    apiServer.close();
    translateServer.close();
    await db.disconnect();
  });

  beforeEach(async () => {
    await db.clear();
    Object.assign(api, { status: 200, horoscope: "Love is near.", date: todayISO(), calls: 0 });
    Object.assign(translate, { status: 200, calls: 0 });
  });

  it("stores today's API text translated to pt-BR", async () => {
    const h = await getOrCreateHoroscope("aries", todayISO());
    assert.equal(h.text, "PT[Love is near.]");
    assert.equal(h.source, "api");
    assert.equal(api.calls, 1);
    assert.equal(await Horoscope.countDocuments(), 1);
  });

  it("fetches each (sign, day) only once — later reads hit our collection", async () => {
    const first = await getOrCreateHoroscope("aries", todayISO());
    const second = await getOrCreateHoroscope("aries", todayISO());
    assert.equal(String(second._id), String(first._id));
    assert.equal(api.calls, 1);
  });

  it("splits long texts into <500-char chunks for translation", async () => {
    api.horoscope = `${"Venus shines bright today. ".repeat(20)}Trust it.`;
    const h = await getOrCreateHoroscope("touro", todayISO());
    assert.ok(translate.calls >= 2);
    assert.ok(h.text.startsWith("PT["));
    assert.ok(h.text.includes("Trust it."));
  });

  it("falls back to the local generator when the API is down", async () => {
    api.status = 500;
    const h = await getOrCreateHoroscope("gemeos", todayISO());
    assert.equal(h.source, "local");
    assert.equal(h.text, dailyHoroscope("gemeos", todayISO()));
  });

  it("falls back to the local generator when translation fails", async () => {
    translate.status = 403;
    const h = await getOrCreateHoroscope("leao", todayISO());
    assert.equal(h.source, "local");
    assert.equal(h.text, dailyHoroscope("leao", todayISO()));
  });

  it("never asks the API for another day's message", async () => {
    const h = await getOrCreateHoroscope("peixes", "2099-01-01");
    assert.equal(api.calls, 0);
    assert.equal(h.source, "local");
  });
});
