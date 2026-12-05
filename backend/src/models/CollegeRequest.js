import mongoose from "mongoose";

// A student asked for a college that is not on CampusZen yet. Requests never
// create a College by themselves — an admin approves one, and only then does
// collegeService.ensureCollege run. Kept as its own collection so the review
// queue has a history instead of vanishing into notifications.
const collegeRequestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    // Slug of the requested name at submission time, used to dedupe pending
    // requests for the same college.
    slug: { type: String, required: true, lowercase: true, trim: true, maxlength: 80, index: true },
    city: { type: String, default: null, trim: true, maxlength: 80 },
    note: { type: String, default: null, trim: true, maxlength: 300 },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    // Admin email that reviewed it; the console is env-gated, not user-scoped.
    reviewedBy: { type: String, default: null, trim: true },
    reviewedAt: { type: Date, default: null },
    // Admin's note on the decision — kept separate from the student's note.
    reviewNote: { type: String, default: null, trim: true, maxlength: 300 },
    // Set on approval — the College doc the request became (or matched).
    collegeSlug: { type: String, default: null, trim: true },
  },
  { timestamps: true },
);

collegeRequestSchema.index({ status: 1, createdAt: -1 });
collegeRequestSchema.index({ requestedBy: 1, status: 1 });

export const CollegeRequest = mongoose.model("CollegeRequest", collegeRequestSchema);
