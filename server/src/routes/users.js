import { Router } from "express";
import mongoose from "mongoose";
import { User } from "../models/User.js";
import { Message } from "../models/Message.js";
import { Report, REPORT_REASONS, REPORT_THRESHOLD } from "../models/Report.js";
import { authenticate, loadUser, requireProfile, rejectFrozen } from "../auth.js";
import { signFromDate } from "../utils/zodiac.js";
import { compatibility } from "../utils/compat.js";
import { geocodeCity, distanceKm, locationOf } from "../utils/geo.js";
import {
  GENDERS,
  SHOW_ME,
  ORIENTATIONS,
  MAX_ORIENTATIONS,
} from "../utils/identity.js";

export const MAX_PHOTOS = 3;
// Photos unlock between two people once BOTH sent this many messages.
export const PHOTO_UNLOCK_MESSAGES = 50;

const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

const router = Router();

router.use(authenticate, loadUser);

// The own-profile shape: toJSON plus the private fields only their owner sees.
const ownProfile = (user) => ({
  ...user.toJSON(),
  photos: user.photos,
  orientations: user.orientations,
  showOrientation: user.showOrientation,
  showMe: user.showMe,
  frozen: user.frozen, // lets the client show the suspension screen
});

// GET /api/users/me — the logged-in user's profile (404 → go to onboarding)
router.get("/me", (req, res) => {
  if (!req.user) {
    return res.status(404).json({ error: "Perfil não encontrado" });
  }
  res.json(ownProfile(req.user));
});

// PUT /api/users/me — create or update the profile (onboarding + edits)
router.put("/me", rejectFrozen, async (req, res, next) => {
  try {
    const {
      name,
      birthDate,
      city,
      bio,
      avatar,
      quizAnswers,
      maxDistanceKm,
      gender,
      showMe,
      orientations,
      showOrientation,
    } = req.body;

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
    if (
      maxDistanceKm != null &&
      (typeof maxDistanceKm !== "number" ||
        !Number.isFinite(maxDistanceKm) ||
        maxDistanceKm <= 0)
    ) {
      return res.status(400).json({ error: "Distância máxima inválida" });
    }
    if (gender != null && gender !== "" && !GENDERS.includes(gender)) {
      return res.status(400).json({ error: "Gênero inválido" });
    }
    if (showMe != null && !SHOW_ME.includes(showMe)) {
      return res.status(400).json({ error: "Preferência de gênero inválida" });
    }
    if (
      orientations != null &&
      (!Array.isArray(orientations) ||
        orientations.length > MAX_ORIENTATIONS ||
        orientations.some((o) => !ORIENTATIONS.includes(o)))
    ) {
      return res
        .status(400)
        .json({ error: `Escolha até ${MAX_ORIENTATIONS} orientações válidas` });
    }

    // Geocode only when the city actually changed — Nominatim is rate-limited
    // and the coordinates are stable.
    const existing = await User.findOne({ sub: req.userSub });
    const newCity = city || "";
    const cityChanged = !existing || (existing.city || "") !== newCity;

    const user = await User.findOneAndUpdate(
      { sub: req.userSub },
      {
        sub: req.userSub,
        name: name.trim(),
        birthDate,
        sign: signFromDate(birthDate),
        city: newCity,
        bio: bio || "",
        avatar: avatar || "🌟",
        maxDistanceKm: maxDistanceKm ?? null,
        ...(gender ? { gender } : {}),
        ...(showMe ? { showMe } : {}),
        ...(orientations != null ? { orientations } : {}),
        ...(showOrientation != null
          ? { showOrientation: Boolean(showOrientation) }
          : {}),
        ...(cityChanged ? { location: (await geocodeCity(newCity)) ?? null } : {}),
        ...(quizAnswers != null
          ? { quizAnswers: quizAnswers.map((a) => (a == null ? -1 : a)) }
          : {}),
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json(ownProfile(user));
  } catch (err) {
    next(err);
  }
});

// POST /api/users/me/photos { photo } — add a profile photo (data URL)
router.post("/me/photos", requireProfile, rejectFrozen, async (req, res, next) => {
  try {
    const { photo } = req.body;
    if (
      typeof photo !== "string" ||
      photo.length > 1_000_000 ||
      !PHOTO_RE.test(photo)
    ) {
      return res
        .status(400)
        .json({ error: "Foto inválida — use JPEG, PNG ou WebP de até ~700KB" });
    }
    if (req.user.photos.length >= MAX_PHOTOS) {
      return res
        .status(400)
        .json({ error: `Limite de ${MAX_PHOTOS} fotos atingido` });
    }
    req.user.photos.push(photo);
    await req.user.save();
    res.status(201).json(ownProfile(req.user));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/users/me/photos/:index — remove a photo by position
router.delete("/me/photos/:index", requireProfile, rejectFrozen, async (req, res, next) => {
  try {
    const idx = Number(req.params.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= req.user.photos.length) {
      return res.status(404).json({ error: "Foto não encontrada" });
    }
    req.user.photos.splice(idx, 1);
    await req.user.save();
    res.json(ownProfile(req.user));
  } catch (err) {
    next(err);
  }
});

// POST /api/users/:id/report { reason, details? } — report a user. At
// REPORT_THRESHOLD distinct reporters the account is frozen for review.
router.post("/:id/report", requireProfile, rejectFrozen, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Perfil não encontrado" });
    }
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ error: "Perfil não encontrado" });
    }
    if (target._id.equals(req.user._id)) {
      return res.status(400).json({ error: "Você não pode denunciar a si mesmo" });
    }
    if (!REPORT_REASONS.includes(req.body.reason)) {
      return res.status(400).json({ error: "Escolha o motivo da denúncia" });
    }

    try {
      await Report.create({
        reporter: req.user._id,
        reported: target._id,
        reason: req.body.reason,
        details: (req.body.details || "").trim() || undefined,
      });
    } catch (err) {
      // Unique index: one report per person per target.
      if (err.code !== 11000) throw err;
      return res.status(400).json({ error: "Você já denunciou esta pessoa" });
    }

    if (!target.frozen) {
      const count = await Report.countDocuments({ reported: target._id });
      if (count >= REPORT_THRESHOLD) {
        target.frozen = true;
        target.reviewRequestedAt = new Date();
        await target.save();
      }
    }

    res.status(201).json({ reported: true });
  } catch (err) {
    next(err);
  }
});

// GET /api/users/:id — a match's public profile + compatibility with me.
// Photos are included only when both sides sent PHOTO_UNLOCK_MESSAGES each.
router.get("/:id", requireProfile, rejectFrozen, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Perfil não encontrado" });
    }
    const target = await User.findById(req.params.id);
    if (!target || target.frozen) {
      return res.status(404).json({ error: "Perfil não encontrado" });
    }

    // Counting stops at the threshold — the exact total doesn't matter.
    const sent = (a, b) =>
      Message.countDocuments({ from: a, to: b }, { limit: PHOTO_UNLOCK_MESSAGES });
    const [mineSent, theirsSent] = await Promise.all([
      sent(req.user._id, target._id),
      sent(target._id, req.user._id),
    ]);
    const unlocked =
      mineSent >= PHOTO_UNLOCK_MESSAGES && theirsSent >= PHOTO_UNLOCK_MESSAGES;

    const myLoc = locationOf(req.user);
    const theirLoc = locationOf(target);

    res.json({
      user: target,
      score: compatibility(req.user, target),
      // Orientation is display-only and respects the owner's toggle.
      orientations: target.showOrientation ? target.orientations : [],
      distanceKm:
        myLoc && theirLoc ? Math.round(distanceKm(myLoc, theirLoc)) : null,
      photos: {
        total: target.photos.length,
        unlocked,
        items: unlocked ? target.photos : [],
        mineSent,
        theirsSent,
        needed: PHOTO_UNLOCK_MESSAGES,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
