import { User } from "../models/User.js";
import { Post } from "../models/Post.js";
import { Like } from "../models/Like.js";
import { Repost } from "../models/Repost.js";
import { Bookmark } from "../models/Bookmark.js";
import { blockService } from "./blockService.js";

export const searchService = {
  async search({ q, page = 1, limit = 20, type = "all", viewerId }) {
    const query = String(q || "").trim();
    if (!query || query.length < 1) {
      return { users: [], posts: [], colleges: [], totalUsers: 0, totalPosts: 0, totalColleges: 0, page: Number(page), limit: Number(limit), hasMoreUsers: false, hasMorePosts: false, hasMoreColleges: false };
    }
    if (query.length > 100) {
      // truncate
      q = query.slice(0, 100);
    }

    const lim = Math.max(1, Math.min(50, Number(limit)));
    const pg = Math.max(1, Number(page));
    const skip = (pg - 1) * lim;

    const wantUsers = type === "all" || type === "users";
    const wantPosts = type === "all" || type === "posts";
    const wantColleges = type === "all" || type === "colleges";

    // escape regex
    const esc = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(esc, "i");

    const promises = [];

    // users — use text index when query >=2 chars for speed, fallback regex for 1 char
    let usersPromise = Promise.resolve({ users: [], total: 0 });
    if (wantUsers) {
      usersPromise = (async () => {
        // try text search first for >=2 chars
        let filter;
        let sort = { score: { $meta: "textScore" } };
        let useText = query.length >= 2;
        if (useText) {
          filter = { $text: { $search: query } };
        } else {
          filter = { $or: [{ username: re }, { fullName: re }, { bio: re }, { college: re }, { course: re }] };
          sort = { createdAt: -1 };
        }
        // mutual hide + strict private + deactivated for logged-in viewers
        const exclude = new Set();
        if (viewerId) {
          const hidden = await blockService.blockedIdsFor(viewerId);
          for (const id of hidden) exclude.add(String(id));
          const { privacyService } = await import("./privacyService.js");
          const privateHide = await privacyService.privateIdsToHide(viewerId);
          for (const id of privateHide) exclude.add(String(id));
        } else {
          filter.isDeactivated = { $ne: true };
          const privates = await User.find({ isPrivate: true }).select("_id").lean();
          for (const u of privates) exclude.add(String(u._id));
        }
        if (exclude.size) {
          const arr = [...exclude];
          if (filter._id) filter._id = { ...filter._id, $nin: arr };
          else filter._id = { $nin: arr };
        }
        // Deactivated never appear for logged-in viewers either.
        if (viewerId) filter.isDeactivated = { $ne: true };
        const [users, total] = await Promise.all([
          User.find(filter, useText ? { score: { $meta: "textScore" } } : {})
            .sort(useText ? { score: { $meta: "textScore" } } : { createdAt: -1 })
            .skip(skip)
            .limit(lim)
            .select("fullName username avatarUrl bio college course academicYear followersCount followingCount isEmailVerified isVerified isPro isOwner isFoundersBestie achievementTier streakCount")
            .lean(),
          User.countDocuments(filter),
        ]);
        // add isFollowing for viewer + per-field visibility
        let followingSet = new Set();
        if (viewerId && users.length) {
          const { Follow } = await import("../models/Follow.js");
          const ids = users.map((u) => u._id);
          const follows = await Follow.find({ follower: viewerId, following: { $in: ids } }).select("following").lean();
          followingSet = new Set(follows.map((f) => String(f.following)));
        }
        const { privacyService } = await import("./privacyService.js");
        const safe = users.map((u) => {
          const isF = followingSet.has(String(u._id));
          return { ...privacyService.applyProfileVisibility(u, viewerId, isF), isFollowing: isF };
        });
        return { users: safe, total };
      })();
    }

    let postsPromise = Promise.resolve({ posts: [], total: 0 });
    if (wantPosts) {
      postsPromise = (async () => {
        const { privacyService } = await import("./privacyService.js");
        const stripPrivate = async (posts) => {
          if (!posts.length) return posts;
          const hide = await privacyService.privateIdsToHide(viewerId || null);
          if (!hide.size) {
            // Still drop private authors for guests (privateIdsToHide(null) covers).
            return posts.filter((p) => !p.author?.isPrivate || String(p.author?._id) === String(viewerId || ""));
          }
          return posts.filter((p) => !hide.has(String(p.author?._id || p.author)));
        };
        // hashtag search: query starts with # → exact tag match
        if (query.startsWith("#")) {
          const rawTag = query.replace(/^#+/, "").toLowerCase().trim().slice(0, 30);
          if (!rawTag) return { posts: [], total: 0 };
          let filter = { hashtags: rawTag, isAnonymous: { $ne: true }, isHidden: { $ne: true } };
          const hide = await privacyService.privateIdsToHide(viewerId || null);
          const blocked = viewerId ? await blockService.blockedIdsFor(viewerId) : [];
          const allHide = new Set([...blocked.map(String), ...hide]);
          if (allHide.size) filter.author = { $nin: [...allHide] };
          const lim2 = Math.max(1, Math.min(50, Number(limit)));
          const pg2 = Math.max(1, Number(page));
          const skip2 = (pg2 - 1) * lim2;
          let [posts, total] = await Promise.all([
            Post.find(filter).sort({ createdAt: -1 }).skip(skip2).limit(lim2).populate("author", "fullName username avatarUrl isEmailVerified isVerified isPro isOwner isFoundersBestie achievementTier streakCount isPrivate").lean(),
            Post.countDocuments(filter),
          ]);
          posts = await stripPrivate(posts);
          if (viewerId && posts.length) {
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
          return { posts, total };
        }
        // use regex for now — text index exists but regex is predictable for small data; use text when query >=2
        // articles: match title/description/body too
        // Anonymous hub posts never appear in search — hub-only.
        let filter;
        if (query.length >= 2) {
          // try text search, fallback to regex if no results? For now use regex for consistency
          filter = { $or: [{ text: re }, { title: re }, { description: re }, { body: re }], isAnonymous: { $ne: true }, isHidden: { $ne: true } };
        } else {
          filter = { $or: [{ text: re }, { title: re }, { description: re }, { body: re }], isAnonymous: { $ne: true }, isHidden: { $ne: true } };
        }
        // hide posts by blocked + private + deactivated authors
        {
          const blocked = viewerId ? await blockService.blockedIdsFor(viewerId) : [];
          const hide = await privacyService.privateIdsToHide(viewerId || null);
          const allHide = new Set([...blocked.map(String), ...hide]);
          if (allHide.size) filter.author = { $nin: [...allHide] };
        }
        let [posts, total] = await Promise.all([
          Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(lim).populate("author", "fullName username avatarUrl isEmailVerified isVerified isPro isOwner isFoundersBestie achievementTier streakCount isPrivate").lean(),
          Post.countDocuments(filter),
        ]);
        posts = await stripPrivate(posts);
        // add isLiked/isReposted/isBookmarked for viewer
        if (viewerId && posts.length) {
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
        return { posts, total };
      })();
    }

    const [uRes, pRes, cRes] = await Promise.all([usersPromise, postsPromise, (async () => {
      if (!wantColleges) return { colleges: [], total: 0 };
      try {
        const { College } = await import("../models/College.js");
        const escC = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const reC = new RegExp(escC, "i");
        const collegeLim = type === "all" ? 5 : lim;
        const collegeSkip = type === "all" ? 0 : skip;
        const filterC = { $or: [{ name: reC }, { slug: reC }] };
        const [colleges, total] = await Promise.all([
          College.find(filterC).sort({ memberCount: -1, name: 1 }).skip(collegeSkip).limit(collegeLim).lean(),
          College.countDocuments(filterC),
        ]);
        return { colleges, total };
      } catch { return { colleges: [], total: 0 }; }
    })()]);

    return {
      users: uRes.users || [],
      posts: pRes.posts || [],
      colleges: cRes.colleges || [],
      totalUsers: uRes.total || 0,
      totalPosts: pRes.total || 0,
      totalColleges: cRes.total || 0,
      page: pg,
      limit: lim,
      hasMoreUsers: skip + lim < (uRes.total || 0),
      hasMorePosts: skip + lim < (pRes.total || 0),
      hasMoreColleges: skip + lim < (cRes.total || 0),
    };
  },
};
