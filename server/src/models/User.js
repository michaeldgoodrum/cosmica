import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    // Auth0 subject (or demo sub in dev) — the identity key.
    sub: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    birthDate: { type: String, required: true }, // YYYY-MM-DD
    sign: { type: String, required: true, index: true },
    avatar: { type: String, default: "🌟" },
    city: String,
    bio: String,
    // Questionnaire answers as option indexes — core of the matching.
    quizAnswers: { type: [Number], default: [] },
  },
  { timestamps: true }
);

// Public shape — never leak the auth subject.
userSchema.set("toJSON", {
  virtuals: false,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.sub;
    delete ret.createdAt;
    delete ret.updatedAt;
    return ret;
  },
});

export const User = mongoose.model("User", userSchema);
