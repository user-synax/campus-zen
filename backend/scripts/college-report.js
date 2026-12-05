/**
 * Read-only scan for duplicate / fragmented colleges.
 *
 *   cd backend && node scripts/college-report.js
 *
 * Writes scripts/out/college-report-<timestamp>.json and prints a summary.
 * Never writes to the database — no counters are refreshed, nothing is merged.
 * Feed the JSON back to curate aliases before running college-merge.js.
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { College } from "../src/models/College.js";
import { User } from "../src/models/User.js";
import { normalizeCollegeName } from "../src/utils/college.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const MONGO_URI = process.env.MONGO_URI;

function tokens(name) {
  return new Set(
    String(normalizeCollegeName(name) || "")
      .split(" ")
      .filter((w) => w && !["of", "and", "the", "for", "in", "at"].includes(w)),
  );
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const t of a) if (b.has(t)) shared += 1;
  return shared / (a.size + b.size - shared);
}

function groupBy(items, keyFn) {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (!key) continue;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
}

async function main() {
  if (!MONGO_URI) {
    console.error("MONGO_URI is not set. Run from backend/ with its .env present.");
    process.exit(1);
  }
  await mongoose.connect(MONGO_URI, {
    maxPoolSize: 5,
    autoIndex: false,
    autoCreate: false,
    serverSelectionTimeoutMS: 10000,
  });

  const colleges = await College.find({})
    .select("name slug memberCount postCount aliases bannedUserIds createdAt")
    .sort({ memberCount: -1, name: 1 })
    .lean();

  const memberRows = await User.aggregate([
    { $match: { collegeSlug: { $ne: null } } },
    {
      $group: {
        _id: "$collegeSlug",
        count: { $sum: 1 },
        names: { $addToSet: "$college" },
      },
    },
  ]);
  const usersBySlug = new Map(memberRows.map((r) => [r._id, r.count]));
  const namesBySlug = new Map(memberRows.map((r) => [r._id, r.names || []]));

  const bySlug = new Map(colleges.map((c) => [c.slug, c]));
  const aliasTargets = new Map();
  for (const c of colleges) {
    for (const a of c.aliases || []) aliasTargets.set(a, c.slug);
  }

  // Users still pointing at a slug that has no College doc.
  const orphanSlugs = [...usersBySlug.entries()]
    .filter(([slug]) => !bySlug.has(slug) && !aliasTargets.has(slug))
    .map(([slug, count]) => ({
      slug,
      count,
      // The free-text names members typed for a slug with no College doc.
      sampleNames: namesBySlug.get(slug) || [],
    }))
    .sort((a, b) => b.count - a.count);

  // Users whose slug is an alias — they belong to the canonical college.
  const usersOnAlias = [...usersBySlug.entries()]
    .filter(([slug]) => aliasTargets.has(slug))
    .map(([slug, count]) => ({ slug, canonicalSlug: aliasTargets.get(slug), count }));

  // Exact same display name after normalization, but distinct docs.
  const nameGroups = groupBy(
    colleges,
    (c) => normalizeCollegeName(c.name),
  );
  const exactDuplicates = [...nameGroups.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([normalized, list]) => ({
      normalized,
      colleges: list.map((c) => ({
        slug: c.slug,
        name: c.name,
        memberCount: usersBySlug.get(c.slug) || 0,
        postCount: c.postCount || 0,
      })),
      suggestedCanonical: [...list].sort(
        (a, b) => (usersBySlug.get(b.slug) || 0) - (usersBySlug.get(a.slug) || 0),
      )[0].slug,
    }));

  // Near-misses: token overlap or one name contained in the other. Suggestions
  // only — an owner must approve each pair before it is merged.
  const similarCandidates = [];
  for (let i = 0; i < colleges.length; i += 1) {
    for (let j = i + 1; j < colleges.length; j += 1) {
      const a = colleges[i];
      const b = colleges[j];
      const na = normalizeCollegeName(a.name) || "";
      const nb = normalizeCollegeName(b.name) || "";
      if (!na || !nb || na === nb) continue;
      const jac = jaccard(tokens(a.name), tokens(b.name));
      const contained = na.includes(nb) || nb.includes(na);
      if (jac >= 0.6 || contained) {
        const bigger =
          (usersBySlug.get(a.slug) || 0) >= (usersBySlug.get(b.slug) || 0) ? a : b;
        const smaller = bigger === a ? b : a;
        similarCandidates.push({
          keep: bigger.slug,
          merge: smaller.slug,
          reason: contained ? "name contained" : `token overlap ${jac.toFixed(2)}`,
          a: { slug: a.slug, name: a.name },
          b: { slug: b.slug, name: b.name },
        });
      }
    }
  }

  // Single-member colleges are often test rows or one-off typos.
  const singletons = colleges
    .filter((c) => (usersBySlug.get(c.slug) || 0) <= 1)
    .map((c) => ({ slug: c.slug, name: c.name, members: usersBySlug.get(c.slug) || 0 }));

  const report = {
    generatedAt: new Date().toISOString(),
    totals: {
      collegeDocs: colleges.length,
      usersWithCollege: memberRows.reduce((n, r) => n + r.count, 0),
      exactDuplicateGroups: exactDuplicates.length,
      similarCandidatePairs: similarCandidates.length,
      orphanSlugs: orphanSlugs.length,
      usersOnAlias: usersOnAlias.reduce((n, r) => n + r.count, 0),
      singletonColleges: singletons.length,
    },
    exactDuplicates,
    similarCandidates,
    orphanSlugs,
    usersOnAlias,
    singletons,
    colleges: colleges.map((c) => ({
      slug: c.slug,
      name: c.name,
      memberCount: usersBySlug.get(c.slug) || 0,
      cachedMemberCount: c.memberCount || 0,
      postCount: c.postCount || 0,
      aliases: c.aliases || [],
      banned: (c.bannedUserIds || []).length,
    })),
  };

  const outDir = path.join(here, "out");
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `college-report-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify(report, null, 2));

  console.log("\nCollege report");
  console.log("─".repeat(60));
  for (const [k, v] of Object.entries(report.totals)) {
    console.log(`  ${k.padEnd(24)} ${v}`);
  }
  if (exactDuplicates.length) {
    console.log("\nExact-name duplicates (safe candidates):");
    for (const g of exactDuplicates) {
      console.log(`  ${g.normalized}`);
      for (const c of g.colleges) {
        console.log(`    - ${c.slug}  (${c.memberCount} members)  "${c.name}"`);
      }
      console.log(`    keep: ${g.suggestedCanonical}`);
    }
  }
  if (orphanSlugs.length) {
    console.log("\nSlugs with members but no College doc:");
    for (const o of orphanSlugs.slice(0, 20)) {
      console.log(`  - ${o.slug}  (${o.count} member${o.count === 1 ? "" : "s"})`);
    }
  }
  console.log(`\nFull report: ${file}\n`);

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
