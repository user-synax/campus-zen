import { College } from "../models/College.js";
import { CollegeRequest } from "../models/CollegeRequest.js";
import { cleanCollegeName, slugifyCollege } from "../utils/college.js";
import { AppError } from "../utils/AppError.js";
import { collegeService } from "./collegeService.js";

const MAX_PENDING_PER_USER = 5;

export const collegeRequestService = {
  /**
   * A student asks for a college that isn't listed. Returns the existing
   * pending request when they (or someone else) already asked for the same
   * college, so the queue never fills with duplicates.
   */
  async create({ name, city, note }, userId) {
    const clean = cleanCollegeName(name);
    if (!clean || clean.length < 3) {
      throw new AppError(
        "Enter your college's full name (at least 3 characters).",
        400,
        "VALIDATION_ERROR",
      );
    }
    const slug = slugifyCollege(clean);
    if (!slug) throw new AppError("Enter a valid college name.", 400, "VALIDATION_ERROR");

    // Already on CampusZen (under this name or an alias)? Send them back to the
    // picker instead of queueing a duplicate request.
    const existing =
      (await College.findOne({ slug }).select("name slug").lean()) ||
      (await College.findOne({ aliases: slug }).select("name slug").lean());
    if (existing) {
      throw new AppError(
        `${existing.name} is already on CampusZen — pick it from the list.`,
        409,
        "COLLEGE_EXISTS",
      );
    }

    const pending = await CollegeRequest.findOne({ slug, status: "pending" });
    if (pending) return { request: pending.toObject(), alreadyRequested: true };

    const count = await CollegeRequest.countDocuments({
      requestedBy: userId,
      status: "pending",
    });
    if (count >= MAX_PENDING_PER_USER) {
      throw new AppError(
        "You already have several college requests waiting for review.",
        429,
        "TOO_MANY_REQUESTS",
      );
    }

    const request = await CollegeRequest.create({
      name: clean,
      slug,
      city: cleanCollegeName(city) ? cleanCollegeName(city).slice(0, 80) : null,
      note: note ? String(note).trim().slice(0, 300) : null,
      requestedBy: userId,
    });
    return { request: request.toObject(), alreadyRequested: false };
  },

  async list({ status = "pending", page = 1, limit = 20 } = {}) {
    const pg = Math.max(1, Number(page) || 1);
    const lim = Math.max(1, Math.min(50, Number(limit) || 20));
    const skip = (pg - 1) * lim;
    const filter = status === "all" ? {} : { status };
    const [requests, total] = await Promise.all([
      CollegeRequest.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(lim)
        .populate("requestedBy", "fullName username avatarUrl college collegeSlug")
        .lean(),
      CollegeRequest.countDocuments(filter),
    ]);
    return { requests, total, page: pg, limit: lim, hasMore: skip + lim < total };
  },

  /**
   * Approve (creates the College exactly once) or reject. Only a pending
   * request can be reviewed, so a double click can't create two colleges.
   */
  async review(id, { status, note } = {}, reviewedBy = "admin") {
    if (!["approved", "rejected"].includes(status)) {
      throw new AppError("Review must approve or reject.", 400, "VALIDATION_ERROR");
    }
    const request = await CollegeRequest.findById(id);
    if (!request) throw new AppError("Request not found", 404, "REQUEST_NOT_FOUND");
    if (request.status !== "pending") {
      throw new AppError("This request has already been reviewed.", 409, "ALREADY_REVIEWED");
    }

    if (status === "approved") {
      const college = await collegeService.ensureCollege(request.name);
      if (!college) {
        throw new AppError("Could not create that college.", 400, "INVALID_COLLEGE");
      }
      request.collegeSlug = college.slug;
    }

    request.status = status;
    request.reviewedBy = reviewedBy;
    request.reviewedAt = new Date();
    if (note) request.reviewNote = String(note).trim().slice(0, 300);
    await request.save();
    return request.toObject();
  },
};
