import mongoose from "mongoose";
import { INTEREST_TAGS } from "../utils/interestTags.js";

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    kind: { type: String, enum: ["post", "article"], default: "post", index: true },
    // anonymous hub — real author kept for moderation, masked in API output.
    // Anonymous posts never appear in profiles/feeds/search, only in anon hub.
    isAnonymous: { type: Boolean, default: false, index: true },
    anonAlias: { type: String, default: null, trim: true, maxlength: 60 },
    title: { type: String, trim: true, maxlength: 120, default: null },
    description: { type: String, trim: true, maxlength: 200, default: null },
    body: { type: String, default: null },
    slug: { type: String, default: null, index: true },
    articleMentions: { type: [String], default: [], index: true },
    text: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    imageUrl: { type: String, default: null },
    // multi-attachment media (V1): images, GIFs (kind "gif") and short
    // videos. imageUrl above is kept as a legacy mirror of the first
    // image/gif so old clients keep rendering. New clients read media[].
    media: {
      type: [
        {
          url: { type: String, required: true },
          kind: { type: String, enum: ["image", "gif", "video"], required: true },
          mime: { type: String, default: null },
          bytes: { type: Number, default: null },
          width: { type: Number, default: null },
          height: { type: Number, default: null },
          // videos only
          duration: { type: Number, default: null },
          posterUrl: { type: String, default: null },
          fileId: { type: String, default: null },
          posterFileId: { type: String, default: null },
          _id: false,
        },
      ],
      default: [],
    },
    likeCount: { type: Number, default: 0, min: 0 },
    replyCount: { type: Number, default: 0, min: 0 },
    repostCount: { type: Number, default: 0, min: 0 },
    // quote post — the original embedded in this post (X-style quote
    // with comment). Populated on reads via the pre-find hook below.
    quotedPost: { type: mongoose.Schema.Types.ObjectId, ref: "Post", default: null, index: true },
    // deduped impressions (per-user-per-day, auth-only). Denormalized total
    // of PostView rows; incremented only on first view per viewer per day.
    viewCount: { type: Number, default: 0, min: 0 },
    edited: { type: Boolean, default: false },
    // 18+ / sensitive flag (Reddit-style). Set by author at upload time.
    // Frontend blurs media when true; viewer setting `showSensitive` gates reveal.
    isSensitive: { type: Boolean, default: false, index: true },
    // Moderation quarantine. Auto-set by the report threshold (reportService)
    // or explicitly by an admin. Hidden posts leave every public feed, search
    // and profile surface but stay in the DB so an admin can restore them.
    isHidden: { type: Boolean, default: false, index: true },
    hiddenAt: { type: Date, default: null },
    hiddenBy: { type: String, enum: ["auto_report", "admin"], default: null },
    hiddenReason: { type: String, default: null, maxlength: 300 },
    hashtags: { type: [String], default: [], index: true },
    mentions: { type: [String], default: [], index: true },
    // interest hub taxonomy (v1, fixed — see utils/interestTags.js). 1-3 tags
    // picked by the author at creation; power GET /posts/hub. Posts without
    // tags (legacy) never surface in the hub.
    interestTags: { type: [String], enum: INTEREST_TAGS, default: [], index: true },
    // poll attachment (V1) — counts denormalized here so feeds never aggregate.
    // Per-user votes live in PollVote; expiry is computed (no cron on free tier).
    poll: {
      type: {
        options: {
          type: [
            {
              text: { type: String, required: true, trim: true, maxlength: 80 },
              votes: { type: Number, default: 0, min: 0 },
              _id: false,
            },
          ],
          validate: {
            validator: (v) => Array.isArray(v) && v.length >= 2 && v.length <= 4,
            message: "Poll needs 2-4 options",
          },
        },
        totalVotes: { type: Number, default: 0, min: 0 },
        expiresAt: { type: Date, required: true },
      },
      default: null,
    },
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ isAnonymous: 1, createdAt: -1 });
// article slug is unique per author — enforced in service with retry, indexed for lookup
postSchema.index({ author: 1, slug: 1 }, { unique: true, partialFilterExpression: { kind: "article" } });
postSchema.index({ kind: 1, createdAt: -1 });
// for feed pagination
postSchema.index({ createdAt: -1, _id: -1 });
// for hashtag feeds
postSchema.index({ hashtags: 1, createdAt: -1 });
// moderation queue: hidden posts, newest-quarantined first
postSchema.index({ isHidden: 1, hiddenAt: -1 });
// interest hub feed: one tag + newest-first keyset cursors
postSchema.index({ interestTags: 1, createdAt: -1, _id: -1 });
// text search for PRD §13 — optimized, lightweight
postSchema.index({ text: "text" });

// Every read carries the quoted original (with its author) so cards
// render the embed without per-query populate plumbing. The select is
// a lean projection — the embed never needs the quoted post's own
// quote, counts beyond display, or moderation fields.
postSchema.pre(/^find/, function () {
  this.populate({
    path: "quotedPost",
    select: "text media imageUrl kind slug title description isSensitive isAnonymous anonAlias createdAt author",
    populate: {
      path: "author",
      select: "fullName username avatarUrl isEmailVerified isVerified isPro isOwner isFoundersBestie achievementTier streakCount",
    },
  });
});

export const Post = mongoose.model("Post", postSchema);
