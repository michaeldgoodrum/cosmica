import { Router } from "express";
import { User } from "../models/User.js";
import { Reading } from "../models/Reading.js";
import { Horoscope } from "../models/Horoscope.js";
import { authenticate, loadUser, requireProfile } from "../auth.js";
import { pickDailyMatches } from "../utils/compat.js";
import { todayISO } from "../utils/horoscope.js";
import { getOrCreateHoroscope } from "../utils/horoscopeSource.js";

const router = Router();

router.use(authenticate, loadUser, requireProfile);

// Builds (or returns the cached) reading of the day for a user.
const getOrCreateReading = async (me) => {
  const date = todayISO();

  let reading = await Reading.findOne({ user: me._id, date });
  if (!reading) {
    const candidates = await User.find({
      _id: { $ne: me._id },
      quizAnswers: { $exists: true, $ne: [] },
    });
    const picked = pickDailyMatches(me, candidates, date);
    const horoscope = await getOrCreateHoroscope(me.sign, date);

    try {
      reading = await Reading.create({
        user: me._id,
        date,
        horoscope: horoscope.text,
        horoscopeId: horoscope._id,
        matches: picked.map(({ user, score }) => ({ user: user._id, score })),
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

  return reading.populate("matches.user");
};

const likesOf = async (reading) =>
  (await Horoscope.findById(reading.horoscopeId))?.likes ?? 0;

// GET /api/daily — today's horoscope + the matches the stars revealed
router.get("/", async (req, res, next) => {
  try {
    const reading = await getOrCreateReading(req.user);
    res.json({
      date: reading.date,
      sign: req.user.sign,
      horoscope: reading.horoscope,
      liked: reading.liked,
      likes: await likesOf(reading),
      matches: reading.matches
        .filter((m) => m.user) // user may have deleted their account
        .map((m) => ({ user: m.user, score: m.score })),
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
