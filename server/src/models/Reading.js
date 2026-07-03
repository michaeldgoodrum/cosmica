import mongoose from "mongoose";

// One user's daily reading: the horoscope of the day, whether they liked it,
// and the 5 matches the stars revealed. Cached so the reveal is stable all day.
const readingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    horoscope: { type: String, required: true },
    // The shared message-of-the-day doc — where likes are counted.
    horoscopeId: { type: mongoose.Schema.Types.ObjectId, ref: "Horoscope" },
    liked: { type: Boolean, default: false },
    matches: [
      {
        _id: false,
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        score: Number,
      },
    ],
  },
  { timestamps: true }
);

readingSchema.index({ user: 1, date: 1 }, { unique: true });

export const Reading = mongoose.model("Reading", readingSchema);
