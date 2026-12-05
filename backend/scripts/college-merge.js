/**
 * Merge duplicate College docs into one canonical college.
 *
 * Dry run (default, prints the plan and changes nothing):
 *   cd backend && node scripts/college-merge.js --map=old-slug:canonical-slug
 *   cd backend && node scripts/college-merge.js --exact
 *
 * Apply:
 *   node scripts/college-merge.js --exact --apply
 *   node scripts/college-merge.js --map=dsce:dayananda-sagar-college-of-engineering --apply
 *
 *   --exact        merge groups whose names are identical after normalization
 *                  (canonical = most members, then oldest doc). Safe.
 *   --map=a:b      merge alias slug `a` into canonical `b`. Repeatable, also
 *                  accepts comma lists: --map=a:b,c:d. Owner-approved only.
 *   --apply        actually write. Without it this script is read-only.
 *
 * What a merge does, in order:
 *   1. repoint User.collegeSlug / CollegeAdmin.collegeSlug at the canonical doc
 *   2. union bannedUserIds and aliases onto the canonical doc
 *   3. recompute memberCount/postCount from User/Post (never cached counts)
 *   4. delete the alias College doc, once nothing points at it
 * Idempotent: a second run finds no alias doc and skips it.
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { College } from "../src/models/College.js";
import { CollegeAdmin } from "../src/models/CollegeAdmin.js";
import { Post } from "../src/models/Post.js";
import { User } from "../src/models/User.js";
import { normalizeCollegeName } from "../src/utils/college.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const MONGO_URI = process.env.MONGO_URI;
const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const EXACT = args.includes("--exact");

function parseMaps() {
  const pairs = [];
  for (const arg of args) {
    if (!arg.startsWith("--map=")) continue;
    const raw = arg.slice("--map=".length);
    for (const pair of raw.split(",")) {
      const [alias, canonical] = pair.split(":");
      if (!alias || !canonical) {
        console.error(`Bad --map value: "${pair}" (expected alias:canonical)`);
        process.exit(1);
      }
      pairs.push({
        alias: alias.toLowerCase().trim(),
        canonical: canonical.toLowerCase().trim(),
      });
    }
  }
  return pairs;
}

async function recomputeCounts(canonicalSlug) {
  const ids = await User.find({ collegeSlug: canonicalSlug }).distinct("_id");
  const postCount = ids.length
    ? await Post.countDocuments({ author: { $in: ids } })
    : 0;
  await College.updateOne(
    { slug: canonicalSlug },
    { $set: { memberCount: ids.length, postCount } },
  );
  return { memberCount: ids.length, postCount };
}

async function mergePair(aliasSlug, canonicalSlug) {
  const [alias, canonical] = await Promise.all([
    College.findOne({ slug: aliasSlug }),
    College.findOne({ slug: canonicalSlug }),
  ]);
  if (!alias) return { aliasSlug, canonicalSlug, action: "skipped", reason: "alias not found" };
  if (!canonical) {
    return { aliasSlug, canonicalSlug, action: "skipped", reason: "canonical not found" };
  }
  if (String(alias._id) === String(canonical._id)) {
    return { aliasSlug, canonicalSlug, action: "skipped", reason: "same doc" };
  }

  const users = await User.countDocuments({ collegeSlug: aliasSlug });
  const admins = await CollegeAdmin.countDocuments({ collegeSlug: aliasSlug });
  const plan = {
    aliasSlug,
    canonicalSlug,
    action: APPLY ? "merged" : "planned",
    users,
    admins,
    banned: (alias.bannedUserIds || []).length,
    aliases: alias.aliases || [],
  };

  if (!APPLY) return plan;

  // 1. admins — one role per user per college, so upsert then drop the old row.
  const adminDocs = await CollegeAdmin.find({ collegeSlug: aliasSlug }).lean();
  for (const doc of adminDocs) {
    await CollegeAdmin.updateOne(
      { collegeSlug: canonicalSlug, user: doc.user },
      {
        $setOnInsert: {
          collegeSlug: canonicalSlug,
          user: doc.user,
          caps: doc.caps,
          grantedBy: doc.grantedBy,
        },
      },
      { upsert: true },
    );
    await CollegeAdmin.deleteOne({ _id: doc._id });
  }

  // 2. members — the canonical display name wins.
  if (users) {
    await User.updateMany(
      { collegeSlug: aliasSlug },
      { $set: { collegeSlug: canonicalSlug, college: canonical.name } },
    );
  }

  // 3. bans + aliases (including the merged doc's own aliases).
  const newAliases = [...new Set([...(alias.aliases || []), aliasSlug])];
  await College.updateOne(
    { slug: canonicalSlug },
    {
      $addToSet: {
        bannedUserIds: { $each: alias.bannedUserIds || [] },
        aliases: { $each: newAliases },
      },
    },
  );

  // 4. counters from source data.
  plan.counts = await recomputeCounts(canonicalSlug);

  // 5. drop the alias doc only after everything points at the canonical one.
  const remainingUsers = await User.countDocuments({ collegeSlug: aliasSlug });
  const remainingAdmins = await CollegeAdmin.countDocuments({ collegeSlug: aliasSlug });
  if (remainingUsers || remainingAdmins) {
    return {
      ...plan,
      action: "partial",
      reason: `still referenced (${remainingUsers} users, ${remainingAdmins} admins) — alias doc kept`,
    };
  }
  await College.deleteOne({ _id: alias._id });
  return plan;
}

async function exactPairs() {
  const colleges = await College.find({}).select("name slug memberCount createdAt").lean();
  const counts = await User.aggregate([
    { $match: { collegeSlug: { $ne: null } } },
    { $group: { _id: "$collegeSlug", count: { $sum: 1 } } },
  ]);
  const usersBySlug = new Map(counts.map((r) => [r._id, r.count]));
  const groups = new Map();
  for (const c of colleges) {
    const key = normalizeCollegeName(c.name);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  }
  const pairs = [];
  for (const [, list] of groups) {
    if (list.length < 2) continue;
    const sorted = [...list].sort(
      (a, b) =>
        (usersBySlug.get(b.slug) || 0) - (usersBySlug.get(a.slug) || 0) ||
        new Date(a.createdAt) - new Date(b.createdAt),
    );
    const canonical = sorted[0];
    for (const other of sorted.slice(1)) {
      pairs.push({ alias: other.slug, canonical: canonical.slug });
    }
  }
  return pairs;
}

async function main() {
  if (!MONGO_URI) {
    console.error("MONGO_URI is not set. Run from backend/ with its .env present.");
    process.exit(1);
  }
  const explicit = parseMaps();
  if (!explicit.length && !EXACT) {
    console.error(
      "Nothing to do. Pass --exact for identical-name duplicates, or " +
        "--map=alias:canonical for each owner-approved merge (add --apply to write).",
    );
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI, {
    maxPoolSize: 5,
    autoIndex: false,
    autoCreate: false,
    serverSelectionTimeoutMS: 10000,
  });

  const pairs = [...(EXACT ? await exactPairs() : []), ...explicit];
  const seen = new Set();
  const results = [];
  for (const pair of pairs) {
    const key = `${pair.alias}->${pair.canonical}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const result = await mergePair(pair.alias, pair.canonical);
    results.push(result);
    console.log(
      `${result.action.padEnd(8)} ${pair.alias} -> ${pair.canonical}` +
        (result.reason ? `  (${result.reason})` : "") +
        (result.users ? `  users:${result.users} admins:${result.admins}` : ""),
    );
  }

  if (APPLY) {
    const outDir = path.join(here, "out");
    fs.mkdirSync(outDir, { recursive: true });
    const file = path.join(outDir, `college-merge-${Date.now()}.json`);
    fs.writeFileSync(
      file,
      JSON.stringify({ appliedAt: new Date().toISOString(), results }, null, 2),
    );
    console.log(`\nAudit trail: ${file}`);
  } else {
    console.log("\nDry run — nothing was written. Re-run with --apply to merge.");
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
