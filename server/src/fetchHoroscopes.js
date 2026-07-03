// Fetch today's horoscope for all 12 signs from the free API (translated to
// pt-BR) into the `horoscopes` collection, then exit. The API only publishes
// each day's text on the day, so run this daily (cron) to build up a year of
// distinct messages — the /api/daily route also fetches on demand, this just
// warms the whole day in one go.

import "dotenv/config";
import mongoose from "mongoose";

import { connectDB } from "./db.js";
import { SIGNS } from "./utils/zodiac.js";
import { todayISO } from "./utils/horoscope.js";
import { getOrCreateHoroscope } from "./utils/horoscopeSource.js";

const run = async () => {
  await connectDB();
  const date = todayISO();

  for (const { id } of SIGNS) {
    const h = await getOrCreateHoroscope(id, date);
    console.log(`✨ ${date} ${id} [${h.source}] ${h.text.slice(0, 60)}…`);
  }

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error("❌ Horoscope fetch failed:", err);
  process.exit(1);
});
