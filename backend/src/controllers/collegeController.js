import { collegeService } from "../services/collegeService.js";
import { collegeAdminService } from "../services/collegeAdminService.js";
import { collegeRequestService } from "../services/collegeRequestService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const collegeController = {
  search: asyncHandler(async (req, res) => {
    const { q, page, limit } = req.query;
    const result = await collegeService.search({ q, page, limit });
    res.json({ success: true, data: result });
  }),

  getBySlug: asyncHandler(async (req, res) => {
    const viewerId = req.user?._id || null;
    const college = await collegeService.getBySlug(req.params.slug, viewerId);
    res.json({ success: true, data: { college } });
  }),

  // Ask for a college that isn't on CampusZen. Admin-reviewed; never creates
  // a College directly.
  requestCollege: asyncHandler(async (req, res) => {
    const { name, city, note } = req.body;
    const data = await collegeRequestService.create({ name, city, note }, req.user._id);
    res.status(201).json({
      success: true,
      message: data.alreadyRequested
        ? "This college is already waiting for review."
        : "Request sent — we'll review it soon.",
      data,
    });
  }),

  listMembers: asyncHandler(async (req, res) => {
    const viewerId = req.user?._id || null;
    const { page, limit } = req.query;
    const result = await collegeService.listMembers(req.params.slug, { page, limit, viewerId });
    res.json({ success: true, data: result });
  }),

  listPosts: asyncHandler(async (req, res) => {
    const viewerId = req.user?._id || null;
    const { page, limit } = req.query;
    const result = await collegeService.listPosts(req.params.slug, { page, limit, viewerId });
    res.json({ success: true, data: result });
  }),

  // ── College moderation (owner + delegated college admins) ───────────────
  // The viewer's effective role + switches on this college — the page uses
  // it to decide which tools to render.
  myCaps: asyncHandler(async (req, res) => {
    const data = await collegeAdminService.myCaps(req.params.slug, req.user || null);
    res.json({ success: true, data });
  }),

  // Live "active now" strip — snapshot of who's connected. REST gives the
  // initial paint; SSE `presence` events keep it live afterwards.
  activeNow: asyncHandler(async (req, res) => {
    const { presenceSnapshot } = await import("../services/presenceService.js");
    const data = await presenceSnapshot(req.params.slug);
    res.json({ success: true, data });
  }),

  // Owner-only management below the cloud of /admin: assignment, per-admin
  // switch flips, demotion, the banned list.
  listAdmins: asyncHandler(async (req, res) => {
    const data = await collegeAdminService.listAdmins(req.params.slug);
    res.json({ success: true, data });
  }),

  addAdmin: asyncHandler(async (req, res) => {
    const { username } = req.body;
    const data = await collegeAdminService.addAdmin(req.params.slug, username, req.user._id);
    res.json({ success: true, message: "College admin added", data });
  }),

  updateAdminCaps: asyncHandler(async (req, res) => {
    const { kick, ban, moderatePosts } = req.body;
    const data = await collegeAdminService.updateCaps(req.params.slug, req.params.userId, {
      kick,
      ban,
      moderatePosts,
    });
    res.json({ success: true, message: "Permissions updated", data });
  }),

  removeAdmin: asyncHandler(async (req, res) => {
    await collegeAdminService.removeAdmin(req.params.slug, req.params.userId);
    res.json({ success: true, message: "College admin removed" });
  }),

  kickMember: asyncHandler(async (req, res) => {
    await collegeAdminService.kickMember(req.params.slug, req.params.userId, req.user);
    res.json({ success: true, message: "Member removed from the college" });
  }),

  banMember: asyncHandler(async (req, res) => {
    await collegeAdminService.banMember(req.params.slug, req.params.userId, req.user);
    res.json({ success: true, message: "Member banned from the college" });
  }),

  unbanMember: asyncHandler(async (req, res) => {
    await collegeAdminService.unbanMember(req.params.slug, req.params.userId);
    res.json({ success: true, message: "Ban lifted — they can claim the college again" });
  }),

  moderatePost: asyncHandler(async (req, res) => {
    await collegeAdminService.moderatePost(req.params.slug, req.params.postId, req.user);
    res.json({ success: true, message: "Post removed" });
  }),

  // ── Self-service membership ─────────────────────────────────────────────
  // Join/Leave the college from the page itself. The profile-edit path
  // remains the fallback; both share the same counters and ban enforcement.
  claim: asyncHandler(async (req, res) => {
    const data = await collegeService.claim(req.user._id, req.params.slug);
    res.json({ success: true, message: "You're in", data });
  }),

  unclaim: asyncHandler(async (req, res) => {
    const data = await collegeService.unclaim(req.user._id, req.params.slug);
    res.json({ success: true, message: "You left the college", data });
  }),
};
