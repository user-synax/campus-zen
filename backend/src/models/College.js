import mongoose from "mongoose";

const collegeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    memberCount: { type: Number, default: 0, min: 0 },
    postCount: { type: Number, default: 0, min: 0 },
    // Old slugs that used to point at their own duplicate College doc. Kept on
    // the canonical doc so legacy links and old client payloads still resolve.
    aliases: { type: [String], default: [] },
    // Short form used in tight UI (e.g. "DSCE"). Optional, owner-curated.
    shortName: { type: String, default: null, trim: true, maxlength: 24 },
    // Permanently blacklisted members. A banned user's profile claim of this
    // college is rejected at every assignment path and they cannot re-join.
    bannedUserIds: { type: [mongoose.Schema.Types.ObjectId], ref: "User", default: [] },
  },
  { timestamps: true }
);

collegeSchema.index({ name: "text" });
collegeSchema.index({ aliases: 1 });

export const College = mongoose.model("College", collegeSchema);
