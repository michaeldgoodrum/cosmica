import { Router } from "express";
import { User } from "../models/User.js";
import { Reading } from "../models/Reading.js";
import { Horoscope } from "../models/Horoscope.js";
import { authenticate, loadUser, requireProfile, rejectFrozen } from "../auth.js";
import { pickDailyMatches } from "../utils/compat.js";
import { todayISO } from "../utils/horoscope.js";
import { getOrCreateHoroscope } from "../utils/horoscopeSource.js";
import { withinDistance } from "../utils/geo.js";
import { genderCompatible } from "../utils/identity.js";
import { closenessForPairs } from "../utils/closeness.js";

const router = Router();

router.use(authenticate, loadUser, requireProfile, rejectFrozen);

// Who fits the user's current filters (mutual gender preference + distance).
const fits = (me, other) => genderCompatible(me, other) && withinDistance(me, other);

// The day's reveal for the current preferences.
const revealMatches = async (me, date) => {
  const candidates = await User.find({
    _id: { $ne: me._id },
    quizAnswers: { $exists: true, $ne: [] },
    frozen: { $ne: true },
  });
  const picked = pickDailyMatches(me, candidates.filter((c) => fits(me, c)), date);
  return picked.map(({ user, score }) => ({ user: user._id, score }));
};

// Builds (or returns the cached) reading of the day for a user.
const getOrCreateReading = async (me) => {
  const date = todayISO();

  let reading = await Reading.findOne({ user: me._id, date });
  if (!reading) {
    const horoscope = await getOrCreateHoroscope(me.sign, date);

    try {
      reading = await Reading.create({
        user: me._id,
        date,
        horoscope: horoscope.text,
        horoscopeId: horoscope._id,
        matches: await revealMatches(me, date),
      });
    } catch (err) {
      // Unique index race (two requests at midnight) — reuse the winner's doc.
      if (err.code !== 11000) throw err;
      reading = await Reading.findOne({ user: me._id, date });
    }
  } else if (!reading.horoscopeId) {
    // Reading created before likes were counted — attach the day's message.
    const horoscope = await getOrCreateHoroscope(me.sign, date);
    reading.horoscopeId = horoscope._id;
    await reading.save();
  }

  await reading.populate("matches.user");

  // The cached reveal can go stale when preferences change mid-day (gender,
  // show-me, max distance, city) or when a match gets frozen — re-reveal if
  // any cached match no longer fits. Deleted accounts don't trigger a re-roll.
  if (reading.matches.some((m) => m.user && (m.user.frozen || !fits(me, m.user)))) {
    reading.matches = await revealMatches(me, date);
    await reading.save();
    await reading.populate("matches.user");
  }

  return reading;
};

const likesOf = async (reading) =>
  (await Horoscope.findById(reading.horoscopeId))?.likes ?? 0;

// GET /api/daily — today's horoscope + the matches the stars revealed
router.get("/", async (req, res, next) => {
  try {
    const reading = await getOrCreateReading(req.user);
    const matches = reading.matches.filter((m) => m.user); // deleted accounts drop out
    // Fresh every request (not cached with the reading): stars keep drifting
    // as chat days accumulate or streaks go silent.
    const closeness = await closenessForPairs(
      req.user._id,
      matches.map((m) => m.user._id)
    );
    res.json({
      date: reading.date,
      sign: req.user.sign,
      horoscope: reading.horoscope,
      liked: reading.liked,
      likes: await likesOf(reading),
      matches: matches.map((m) => ({
        user: m.user,
        score: m.score,
        closeness: closeness.get(m.user._id.toString()) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/daily/like { liked } — (un)like today's horoscope
router.post("/like", async (req, res, next) => {
  try {
    const liked = Boolean(req.body.liked);
    const reading = await getOrCreateReading(req.user);

    if (liked !== reading.liked) {
      reading.liked = liked;
      await reading.save();
      // Count each person once; never let an unlike push below zero.
      await Horoscope.findOneAndUpdate(
        liked
          ? { _id: reading.horoscopeId }
          : { _id: reading.horoscopeId, likes: { $gt: 0 } },
        { $inc: { likes: liked ? 1 : -1 } }
      );
    }

    res.json({ liked, likes: await likesOf(reading) });
  } catch (err) {
    next(err);
  }
});

export default router;
