/**
 * Seed College docs from data/colleges-india.json (1,203 curated Indian
 * institutions: name, city, state, NIRF rank where available).
 *
 * Source snapshot: india_colleges.csv from
 * https://github.com/io-PEAK/india-edu-cities-data (major colleges /
 * universities across all 37 states & UTs), deduped by the app's own
 * slugifyCollege rules. City/state/rank stay in the JSON for curation —
 * the College schema only stores name + slug (+ counters), so seeding
 * writes just those two.
 *
 * Same upsert as the admin panel's "Seed India colleges" button
 * (POST /api/admin/colleges/seed-india -> collegeService.seedColleges):
 * idempotent by slug, existing docs are never touched.
 *
 *   cd backend && node scripts/college-seed.js [--dry-run] [--limit N]
 *
 * --dry-run    validate + summarize the dataset without connecting
 * --limit N    seed only the first N entries (file is NIRF-rank first)
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { collegeService } from "../src/services/collegeService.js";
import { cleanCollegeName, slugifyCollege } from "../src/utils/college.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(here, "data", "colleges-india.json");
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const limitAt = args.indexOf("--limit");
const limit = limitAt >= 0 ? Number(args[limitAt + 1]) : Infinity;

function loadRows() {
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

async function main() {
  const rows = loadRows().slice(0, limit);

  if (dryRun) {
    const seen = new Set();
    let invalid = 0;
    let duplicates = 0;
    const names = [];
    for (const row of rows) {
      const name = cleanCollegeName(row?.name);
      const slug = slugifyCollege(row?.name);
      if (!name || !slug) invalid += 1;
      else if (seen.has(slug)) duplicates += 1;
      else {
        seen.add(slug);
        names.push(name);
      }
    }
    console.log(`Dataset: ${rows.length} rows -> ${names.length} to seed (invalid: ${invalid}, duplicate slugs: ${duplicates})`);
    console.log("First 3:", names.slice(0, 3).join(" | "));
    console.log("Last 3:", names.slice(-3).join(" | "));
    return;
  }

  const MONGO_URI = process.env.MONGO_URI;
  if (!MONGO_URI) {
    console.error("MONGO_URI is not set. Run from backend/ with its .env present, or use --dry-run.");
    process.exit(1);
  }
  await mongoose.connect(MONGO_URI, {
    maxPoolSize: 5,
    autoIndex: false,
    autoCreate: false,
    serverSelectionTimeoutMS: 10000,
  });

  const r = await collegeService.seedColleges(rows);

  console.log(`\nCollege seed`);
  console.log("─".repeat(60));
  console.log(`  dataset rows      ${r.total}`);
  console.log(`  attempted         ${r.attempted} (invalid: ${r.invalid}, duplicate slugs: ${r.duplicates})`);
  console.log(`  inserted          ${r.inserted}`);
  console.log(`  already present   ${r.alreadyPresent}`);
  console.log(`  write errors      ${r.writeErrors}`);

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
