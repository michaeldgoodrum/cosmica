// Wipe and reload the demo profiles, then exit. Only touches "seed|*"
// accounts (and daily-reading caches) — real Auth0 users are preserved.

import "dotenv/config";
import mongoose from "mongoose";

import { connectDB } from "./db.js";
import { User } from "./models/User.js";
import { Reading } from "./models/Reading.js";
import { Message } from "./models/Message.js";
import { signFromDate } from "./utils/zodiac.js";
import { seedUsers } from "./data/seedData.js";

const run = async () => {
  await connectDB();

  const oldSeeds = await User.find({ sub: /^seed\|/ }, { _id: 1 });
  const oldIds = oldSeeds.map((u) => u._id);

  await Message.deleteMany({ $or: [{ from: { $in: oldIds } }, { to: { $in: oldIds } }] });
  await User.deleteMany({ _id: { $in: oldIds } });
  // Readings are daily caches — safe (and necessary) to rebuild after reseeding.
  await Reading.deleteMany({});

  const docs = await User.insertMany(
    seedUsers.map((u) => ({ ...u, sign: signFromDate(u.birthDate) }))
  );

  console.log(`🌱 Seeded ${docs.length} demo profiles`);
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
