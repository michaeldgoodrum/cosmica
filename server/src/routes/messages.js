import { Router } from "express";
import mongoose from "mongoose";
import { User } from "../models/User.js";
import { Message } from "../models/Message.js";
import { authenticate, loadUser, requireProfile } from "../auth.js";

const router = Router();

router.use(authenticate, loadUser, requireProfile);

const toClient = (msg, meId) => ({
  id: msg._id.toString(),
  fromMe: msg.from.equals(meId),
  text: msg.text,
  isOpener: msg.isOpener,
  at: msg.createdAt,
});

// GET /api/messages — conversation list, newest first
router.get("/", async (req, res, next) => {
  try {
    const meId = req.user._id;
    const msgs = await Message.find({ $or: [{ from: meId }, { to: meId }] })
      .sort({ createdAt: -1 })
      .lean({ getters: false });

    // First message seen per counterpart = latest in that conversation.
    const latestByOther = new Map();
    for (const m of msgs) {
      const other = m.from.equals(meId) ? m.to.toString() : m.from.toString();
      if (!latestByOther.has(other)) latestByOther.set(other, m);
    }

    const others = await User.find({ _id: { $in: [...latestByOther.keys()] } });
    const byId = new Map(others.map((u) => [u._id.toString(), u]));

    res.json(
      [...latestByOther.entries()]
        .filter(([otherId]) => byId.has(otherId))
        .map(([otherId, m]) => ({
          user: byId.get(otherId),
          last: {
            text: m.text,
            at: m.createdAt,
            fromMe: m.from.equals(meId),
            isOpener: m.isOpener,
          },
        }))
    );
  } catch (err) {
    next(err);
  }
});

// GET /api/messages/:userId — full thread with one person
router.get("/:userId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) {
      return res.status(404).json({ error: "Conversa não encontrada" });
    }
    const other = await User.findById(req.params.userId);
    if (!other) {
      return res.status(404).json({ error: "Conversa não encontrada" });
    }

    const meId = req.user._id;
    const msgs = await Message.find({
      $or: [
        { from: meId, to: other._id },
        { from: other._id, to: meId },
      ],
    }).sort({ createdAt: 1 });

    res.json({ user: other, messages: msgs.map((m) => toClient(m, meId)) });
  } catch (err) {
    next(err);
  }
});

// POST /api/messages/:userId { text, isOpener } — send a message
router.post("/:userId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.userId)) {
      return res.status(404).json({ error: "Destinatário não encontrado" });
    }
    const other = await User.findById(req.params.userId);
    if (!other) {
      return res.status(404).json({ error: "Destinatário não encontrado" });
    }

    const text = (req.body.text || "").trim();
    if (!text) {
      return res.status(400).json({ error: "Mensagem vazia" });
    }

    const msg = await Message.create({
      from: req.user._id,
      to: other._id,
      text,
      isOpener: Boolean(req.body.isOpener),
    });

    res.status(201).json(toClient(msg, req.user._id));
  } catch (err) {
    next(err);
  }
});

export default router;
