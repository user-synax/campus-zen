import { College } from "../models/College.js";
import { User } from "../models/User.js";
import { Post } from "../models/Post.js";
import { Like } from "../models/Like.js";
import { Repost } from "../models/Repost.js";
import { Bookmark } from "../models/Bookmark.js";
import { blockService } from "./blockService.js";
import { cleanCollegeName, slugifyCollege } from "../utils/college.js";
import { AppError } from "../utils/AppError.js";
import { cache, CacheKeys } from "../utils/cache.js";
import { presenceService } from "./presenceService.js";

async function attachFlags(posts, viewerId) {
  if (!posts.length || !viewerId) return;
  const ids = posts.map((p) => p._id);
  const [likes, reposts, saves] = await Promise.all([
    Like.find({ user: viewerId, post: { $in: ids } }).select("post").lean(),
    Repost.find({ user: viewerId, post: { $in: ids } }).select("post").lean(),
    Bookmark.find({ user: viewerId, post: { $in: ids } }).select("post").lean(),
  ]);
  const likeSet = new Set(likes.map((l) => String(l.post)));
  const repostSet = new Set(reposts.map((r) => String(r.post)));
  const saveSet = new Set(saves.map((s) => String(s.post)));
  posts.forEach((p) => {
    p.isLiked = likeSet.has(String(p._id));
    p.isReposted = repostSet.has(String(p._id));
    p.isBookmarked = saveSet.has(String(p._id));
  });
}

// Self-service claim/unclaim shared by the Join button on college pages.
// Mirrors the college bookkeeping in userService.updateProfile (ban check,
// College doc, memberCount counters) without the profile-save detour.
async function setMembership(userId, slug, join) {
  const clean = String(slug || "").toLowerCase().trim().slice(0, 80);
  if (!clean) throw new AppError("Invalid college", 400, "INVALID_COLLEGE");
  // Materialize the College doc (derives from member data when missing) and
  // follow an alias to the canonical college it was merged into.
  const college = await collegeService.getBySlug(clean);
  const canonical = college.canonicalSlug || college.slug;
  const user = await User.findById(userId).select("username collegeSlug").lean();
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");
  const prevSlug = user.collegeSlug || null;
  // A member can still hold a slug that has since been merged into another.
  const prevCanonical = prevSlug
    ? (await collegeService.resolveCollege(prevSlug))?.slug || prevSlug
    : null;

  if (join) {
    if ((college.bannedUserIds || []).some((b) => String(b) === String(userId))) {
      throw new AppError(
        "You are banned from this college. Contact the college admin if this is a mistake.",
        403,
        "COLLEGE_BANNED",
      );
    }
    if (prevSlug === canonical) {
      return { joined: true, memberCount: college.memberCount, slug: canonical };
    }
    await User.updateOne(
      { _id: userId },
      { $set: { college: college.name, collegeSlug: canonical } },
    );
    await College.updateOne({ slug: canonical }, { $inc: { memberCount: 1 } });
  } else {
    if (prevSlug !== canonical) {
      return { joined: false, memberCount: college.memberCount, slug: canonical };
    }
    await User.updateOne({ _id: userId }, { $set: { college: null, collegeSlug: null } });
    await College.updateOne({ slug: canonical }, { $inc: { memberCount: -1 } });
    await College.updateOne({ slug: canonical, memberCount: { $lt: 0 } }, { $set: { memberCount: 0 } });
    try {
      await presenceService.dropUser(userId, canonical);
    } catch {}
  }
  if (join && prevCanonical && prevCanonical !== canonical) {
    await College.updateOne({ slug: prevCanonical }, { $inc: { memberCount: -1 } });
    await College.updateOne({ slug: prevCanonical, memberCount: { $lt: 0 } }, { $set: { memberCount: 0 } });
  }
  cache.del(CacheKeys.userProfile(user.username));
  cache.delPattern("user:*");
  cache.delPattern("publicFeed:*");
  cache.delPattern("feed:*");
  import("./achievementService.js")
    .then(({ achievementService }) => achievementService.evaluate(userId))
    .catch(() => {});
  const fresh = await College.findOne({ slug: canonical }).select("memberCount").lean();
  return {
    joined: join,
    memberCount: fresh?.memberCount ?? college.memberCount,
    slug: canonical,
  };
}

export const collegeService = {
  slugifyCollege,
  cleanCollegeName,

  async ensureCollege(displayName) {
    const clean = cleanCollegeName(displayName);
    const slug = slugifyCollege(displayName);
    if (!clean || !slug) return null;
    const doc = await College.findOneAndUpdate(
      { slug },
      { $setOnInsert: { name: clean, slug } },
      { upsert: true, new: true }
    ).lean();
    return doc;
  },

  // Bulk-seed College docs from a name list (admin dataset import).
  // Idempotent upsert by slug ($setOnInsert, like ensureCollege): existing
  // docs — curated names, aliases, counters, bans — are never touched.
  async seedColleges(rows = []) {
    const seen = new Set();
    const ops = [];
    let invalid = 0;
    let duplicates = 0;
    for (const row of rows) {
      const name = cleanCollegeName(row?.name);
      const slug = slugifyCollege(row?.name);
      if (!name || !slug) invalid += 1;
      else if (seen.has(slug)) duplicates += 1;
      else {
        seen.add(slug);
        ops.push({
          updateOne: {
            filter: { slug },
            update: { $setOnInsert: { name, slug } },
            upsert: true,
          },
        });
      }
    }
    const result = ops.length
      ? await College.bulkWrite(ops, { ordered: false })
      : { upsertedCount: 0, matchedCount: 0, writeErrors: [] };
    return {
      total: rows.length,
      attempted: ops.length,
      inserted: result.upsertedCount || 0,
      alreadyPresent: result.matchedCount || 0,
      invalid,
      duplicates,
      writeErrors: result.writeErrors?.length || 0,
    };
  },

  // Backfill collegeSlug on users + College docs from distinct user input.
  // Safe to run repeatedly; only touches users missing collegeSlug.
  async backfill() {
    const users = await User.find({
      college: { $ne: null },
      $or: [{ collegeSlug: null }, { collegeSlug: { $exists: false } }],
    })
      .select("_id college")
      .lean();
    let touched = 0;
    const slugToName = new Map();
    for (const u of users) {
      const slug = slugifyCollege(u.college);
      if (!slug) continue;
      await User.updateOne({ _id: u._id }, { $set: { collegeSlug: slug } });
      touched += 1;
      if (!slugToName.has(slug)) slugToName.set(slug, cleanCollegeName(u.college));
    }
    for (const [slug, name] of slugToName) {
      await College.findOneAndUpdate(
        { slug },
        { $setOnInsert: { name, slug } },
        { upsert: true }
      );
    }
    // refresh member counts for all colleges touched
    for (const [slug] of slugToName) {
      const count = await User.countDocuments({ collegeSlug: slug });
      await College.updateOne({ slug }, { $set: { memberCount: count } });
    }
    return { usersTouched: touched, collegesTouched: slugToName.size };
  },

  async search({ q, page = 1, limit = 12 }) {
    const query = String(q || "").trim().slice(0, 100);
    const lim = Math.max(1, Math.min(50, Number(limit) || 12));
    const pg = Math.max(1, Number(page) || 1);
    const skip = (pg - 1) * lim;
    if (College.estimatedDocumentCount) {
      // lazy backfill if collection empty but users have colleges
      const n = await College.countDocuments().catch(() => 0);
      if (n === 0) {
        try {
          await this.backfill();
        } catch {}
      }
    }
    const filter = query
      ? {
          $or: [
            { name: new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
            { slug: new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
          ],
        }
      : {};
    const [rows, total] = await Promise.all([
      College.find(filter).sort({ memberCount: -1, name: 1 }).skip(skip).limit(lim).lean(),
      College.countDocuments(filter),
    ]);
    // Legacy slug still in someone's bookmark: the canonical doc carries it as
    // an alias, so an exact alias search still lands on the right college.
    if (query && rows.length === 0 && pg === 1) {
      const alias = await College.findOne({ aliases: query.toLowerCase().trim() }).lean();
      if (alias) return { colleges: [alias], total: 1, page: 1, limit: lim, hasMore: false };
    }
    return { colleges: rows, total, page: pg, limit: lim, hasMore: skip + lim < total };
  },

  /**
   * Canonical college for a slug, following aliases left behind by a merge.
   * Returns null when nothing matches. Every membership write goes through
   * this lookup, so a submitted slug is either a real college or it isn't.
   */
  async resolveCollege(slug) {
    const clean = String(slug || "").toLowerCase().trim().slice(0, 80);
    if (!clean) return null;
    const direct = await College.findOne({ slug: clean }).lean();
    if (direct) return direct;
    return College.findOne({ aliases: clean }).lean();
  },

  async getBySlug(slug, viewerId = null) {
    const clean = String(slug || "").toLowerCase().trim().slice(0, 80);
    if (!clean) throw new AppError("Invalid college", 400, "INVALID_COLLEGE");
    let college = await this.resolveCollege(clean);
    if (!college) {
      // derive on-read: if users claim this legacy slug, auto-create it from
      // their most common display name (the migration/backfill path).
      const top = await User.aggregate([
        { $match: { collegeSlug: clean } },
        { $group: { _id: "$college", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 1 },
      ]);
      if (!top.length) throw new AppError("College not found", 404, "COLLEGE_NOT_FOUND");
      college = await College.findOneAndUpdate(
        { slug: clean },
        { $setOnInsert: { name: cleanCollegeName(top[0]._id) || clean, slug: clean } },
        { upsert: true, new: true }
      ).lean();
    }
    const canonical = college.slug;
    const [memberCount, memberIds] = await Promise.all([
      User.countDocuments({ collegeSlug: canonical }),
      User.find({ collegeSlug: canonical }).select("_id").lean(),
    ]);
    const ids = memberIds.map((m) => m._id);
    let postCount = 0;
    if (ids.length) {
      const hidden = viewerId ? await blockService.blockedIdsFor(viewerId) : [];
      const authorFilter = hidden.length
        ? { $in: ids.filter((id) => !hidden.map(String).includes(String(id))) }
        : { $in: ids };
      if (authorFilter.$in.length) postCount = await Post.countDocuments({ author: authorFilter });
    }
    // lazy refresh cached counters (best-effort, no await chain failure)
    College.updateOne({ slug: canonical }, { $set: { memberCount, postCount } }).catch(() => {});
    return { ...college, canonicalSlug: canonical, memberCount, postCount };
  },

  async listMembers(slug, { page = 1, limit = 20, viewerId = null }) {
    const clean = String(slug || "").toLowerCase().trim().slice(0, 80);
    const lim = Math.max(1, Math.min(50, Number(limit) || 20));
    const pg = Math.max(1, Number(page) || 1);
    const skip = (pg - 1) * lim;
    const known = await this.resolveCollege(clean);
    const canonical = known?.slug || clean;
    if (!known) {
      // allow listing even before College doc exists if users claim the slug
      const anyUser = await User.exists({ collegeSlug: clean });
      if (!anyUser) throw new AppError("College not found", 404, "COLLEGE_NOT_FOUND");
      await this.ensureCollege(clean);
    }
    const filter = { collegeSlug: canonical, isDeactivated: { $ne: true } };
    if (viewerId) {
      const hidden = await blockService.blockedIdsFor(viewerId);
      if (hidden.length) filter._id = { $nin: hidden };
      try {
        const { privacyService } = await import("./privacyService.js");
        const hide = await privacyService.privateIdsToHide(viewerId);
        if (hide.size) {
          const arr = [...hide];
          if (filter._id) filter._id = { $nin: [...filter._id.$nin, ...arr] };
          else filter._id = { $nin: arr };
        }
      } catch {}
    } else {
      const privates = await User.find({ isPrivate: true }).select("_id").lean();
      if (privates.length) filter._id = { $nin: privates.map((u) => u._id) };
    }
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(lim).lean(),
      User.countDocuments(filter),
    ]);
    let followingSet = new Set();
    if (viewerId && users.length) {
      const { Follow } = await import("../models/Follow.js");
      const ids = users.map((u) => u._id);
      const follows = await Follow.find({ follower: viewerId, following: { $in: ids } })
        .select("following")
        .lean();
      followingSet = new Set(follows.map((f) => String(f.following)));
    }
    const safe = users.map((u) => {
      const { passwordHash, refreshTokenHash, __v, ...rest } = u;
      const isF = followingSet.has(String(u._id));
      let out = { ...rest, isFollowing: isF };
      try {
        // lazy to avoid circular import cost at top
        const vis = rest.profileVisibility || {};
        if (viewerId && String(viewerId) !== String(u._id) && !isF) {
          if ((vis.college || "public") !== "public") { out.college = null; out.collegeSlug = null; }
          if ((vis.course || "public") !== "public") out.course = null;
          if ((vis.academicYear || "public") !== "public") out.academicYear = null;
        } else if (!viewerId) {
          if ((vis.college || "public") !== "public") { out.college = null; out.collegeSlug = null; }
          if ((vis.course || "public") !== "public") out.course = null;
          if ((vis.academicYear || "public") !== "public") out.academicYear = null;
        } else {
          // followers-only: hidden level still hides
          if ((vis.college || "public") === "hidden") { out.college = null; out.collegeSlug = null; }
          if ((vis.course || "public") === "hidden") out.course = null;
          if ((vis.academicYear || "public") === "hidden") out.academicYear = null;
        }
      } catch {}
      return out;
    });
    return { users: safe, total, page: pg, limit: lim, hasMore: skip + lim < total };
  },

  async listPosts(slug, { page = 1, limit = 20, viewerId = null }) {
    const clean = String(slug || "").toLowerCase().trim().slice(0, 80);
    const lim = Math.max(1, Math.min(50, Number(limit) || 20));
    const pg = Math.max(1, Number(page) || 1);
    const skip = (pg - 1) * lim;
    const known = await this.resolveCollege(clean);
    const canonical = known?.slug || clean;
    const members = await User.find({ collegeSlug: canonical }).select("_id isPrivate isDeactivated").lean();
    if (!members.length) {
      if (!known) throw new AppError("College not found", 404, "COLLEGE_NOT_FOUND");
      return { posts: [], total: 0, page: pg, limit: lim, hasMore: false };
    }
    let ids = members.filter((m) => !m.isDeactivated).map((m) => m._id);
    // Private members hidden unless viewer follows them (or is them).
    if (viewerId) {
      const { Follow } = await import("../models/Follow.js");
      const privateIds = members.filter((m) => m.isPrivate && String(m._id) !== String(viewerId)).map((m) => m._id);
      let followingSet = new Set();
      if (privateIds.length) {
        const rows = await Follow.find({ follower: viewerId, following: { $in: privateIds } }).select("following").lean();
        followingSet = new Set(rows.map((r) => String(r.following)));
      }
      ids = ids.filter((id) => {
        const m = members.find((x) => String(x._id) === String(id));
        if (m?.isPrivate && String(id) !== String(viewerId) && !followingSet.has(String(id))) return false;
        return true;
      });
      const hidden = await blockService.blockedIdsFor(viewerId);
      if (hidden.length) {
        const set = new Set(hidden.map(String));
        ids = ids.filter((id) => !set.has(String(id)));
      }
    } else {
      ids = members.filter((m) => !m.isPrivate && !m.isDeactivated).map((m) => m._id);
    }
    if (!ids.length) return { posts: [], total: 0, page: pg, limit: lim, hasMore: false };
    const filter = { author: { $in: ids }, isAnonymous: { $ne: true }, isHidden: { $ne: true } };
    const [posts, total] = await Promise.all([
      Post.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(lim)
        .populate("author", "fullName username avatarUrl isEmailVerified isVerified isPro isOwner isFoundersBestie achievementTier streakCount college collegeSlug")
        .lean(),
      Post.countDocuments(filter),
    ]);
    await attachFlags(posts, viewerId);
    return { posts, total, page: pg, limit: lim, hasMore: skip + lim < total };
  },

  // Self-service membership (Join/Leave button on the college page).
  claim(userId, slug) {
    return setMembership(userId, slug, true);
  },
  unclaim(userId, slug) {
    return setMembership(userId, slug, false);
  },
};
