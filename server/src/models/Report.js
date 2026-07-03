import mongoose from "mongoose";

// A user reporting another, with a mandatory reason. One report per
// (reporter, reported) pair — piling on requires distinct people. At
// REPORT_THRESHOLD distinct reporters the reported account is frozen and
// marked for manual review (User.frozen + User.reviewRequestedAt).

export const REPORT_REASONS = [
  "perfil_falso",
  "fotos_inapropriadas",
  "mensagens_ofensivas",
  "golpe_spam",
  "menor_de_idade",
  "outro",
];

export const REPORT_THRESHOLD = 10;

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reported: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

reportSchema.index({ reporter: 1, reported: 1 }, { unique: true });

export const Report = mongoose.model("Report", reportSchema);
