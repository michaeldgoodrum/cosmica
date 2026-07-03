import mongoose from "mongoose";

// One horoscope message per (sign, day) — fetched from a free public API and
// stored already translated to pt-BR, or produced by the local generator when
// the API is unreachable. Every user of a sign shares the day's message, and
// `likes` counts how many of them liked it.
const horoscopeSchema = new mongoose.Schema(
  {
    sign: { type: String, required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    text: { type: String, required: true }, // pt-BR
    source: { type: String, enum: ["api", "local"], required: true },
    likes: { type: Number, default: 0 },
  },
  { timestamps: true }
);

horoscopeSchema.index({ sign: 1, date: 1 }, { unique: true });

export const Horoscope = mongoose.model("Horoscope", horoscopeSchema);
