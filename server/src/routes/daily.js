import { Router } from "express";
import { User } from "../models/User.js";
import { Reading } from "../models/Reading.js";
import { authenticate, loadUser, requireProfile } from "../auth.js";
import { pickDailyMatches } from "../utils/compat.js";
import { dailyHoroscope, todayISO } from "../utils/horoscope.js";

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

    try {
      reading = await Reading.create({
        user: me._id,
        date,
        horoscope: dailyHoroscope(me.sign, date),
        matches: picked.map(({ user, score }) => ({ user: user._id, score })),
      });
    } catch (err) {
      // Unique index race (two requests at midnight) — reuse the winner's doc.
      if (err.code !== 11000) throw err;
      reading = await Reading.findOne({ user: me._id, date });
    }
  }

  return reading.populate("matches.user");
};

// GET /api/daily — today's horoscope + the matches the stars revealed
router.get("/", async (req, res, next) => {
  try {
    const reading = await getOrCreateReading(req.user);
    res.json({
      date: reading.date,
      sign: req.user.sign,
      horoscope: reading.horoscope,
      liked: reading.liked,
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
    const reading = await getOrCreateReading(req.user);
    reading.liked = Boolean(req.body.liked);
    await reading.save();
    res.json({ liked: reading.liked });
  } catch (err) {
    next(err);
  }
});

export default router;
