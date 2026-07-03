import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    // Auth0 subject (or demo sub in dev) — the identity key.
    sub: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    birthDate: { type: String, required: true }, // YYYY-MM-DD
    sign: { type: String, required: true, index: true },
    avatar: { type: String, default: "🌟" },
    // Identity + who they want to see (validated in routes/users.js).
    gender: String, // homem | mulher | nao_binario
    showMe: { type: String, default: "todos" }, // homens | mulheres | todos
    orientations: { type: [String], default: [] }, // up to 3, display-only
    showOrientation: { type: Boolean, default: true },
    city: String,
    // Geocoded from `city` on profile save; null when the geocoder found
    // nothing. Distance filtering only applies between located profiles.
    location: { lat: Number, lng: Number },
    // Match radius in km; null = no limit.
    maxDistanceKm: { type: Number, default: null },
    bio: String,
    // Profile photos as data URLs, revealed to a match only after both sides
    // sent 50 messages each (see routes/users.js).
    photos: { type: [String], default: [] },
    // Questionnaire answers as option indexes — core of the matching.
    quizAnswers: { type: [Number], default: [] },
    // Moderation: frozen at REPORT_THRESHOLD distinct reports, pending a
    // manual review (see models/Report.js). Frozen accounts are locked out
    // and hidden from matching.
    frozen: { type: Boolean, default: false },
    reviewRequestedAt: Date,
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
    // Never serialized by default: photos are gated per viewer and exposed
    // explicitly by the users routes; coordinates stay private; orientation
    // display respects the owner's toggle; preferences are the owner's own.
    delete ret.photos;
    delete ret.location;
    delete ret.orientations;
    delete ret.showOrientation;
    delete ret.showMe;
    delete ret.frozen;
    delete ret.reviewRequestedAt;
    return ret;
  },
});

export const User = mongoose.model("User", userSchema);
