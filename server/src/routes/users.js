import { Router } from "express";
import mongoose from "mongoose";
import { User } from "../models/User.js";
import { authenticate, loadUser, requireProfile } from "../auth.js";
import { signFromDate } from "../utils/zodiac.js";
import { compatibility } from "../utils/compat.js";

const router = Router();

router.use(authenticate, loadUser);

// GET /api/users/me — the logged-in user's profile (404 → go to onboarding)
router.get("/me", (req, res) => {
  if (!req.user) {
    return res.status(404).json({ error: "Perfil não encontrado" });
  }
  res.json(req.user);
});

// PUT /api/users/me — create or update the profile (onboarding + edits)
router.put("/me", async (req, res, next) => {
  try {
    const { name, birthDate, city, bio, avatar, quizAnswers } = req.body;

    if (!name?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate || "")) {
      return res
        .status(400)
        .json({ error: "Nome e data de nascimento são obrigatórios" });
    }
    if (
      quizAnswers != null &&
      (!Array.isArray(quizAnswers) ||
        quizAnswers.some((a) => a != null && !Number.isInteger(a)))
    ) {
      return res.status(400).json({ error: "Respostas do quiz inválidas" });
    }

    const user = await User.findOneAndUpdate(
      { sub: req.userSub },
      {
        sub: req.userSub,
        name: name.trim(),
        birthDate,
        sign: signFromDate(birthDate),
        city: city || "",
        bio: bio || "",
        avatar: avatar || "🌟",
        ...(quizAnswers != null
          ? { quizAnswers: quizAnswers.map((a) => (a == null ? -1 : a)) }
          : {}),
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json(user);
  } catch (err) {
    next(err);
  }
});

// GET /api/users/:id — a match's public profile + compatibility with me
router.get("/:id", requireProfile, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Perfil não encontrado" });
    }
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: "Perfil não encontrado" });
    }
    res.json({ user: target, score: compatibility(req.user, target) });
  } catch (err) {
    next(err);
  }
});

export default router;
