export function cleanCollegeName(name) {
  return String(name || "").trim().replace(/\s+/g, " ").slice(0, 120) || null;
}

// Loose form used only to GROUP names for the duplicate report — never to
// decide that two colleges are the same without an owner approving it.
// "St. Xavier's College, Mumbai" -> "st xaviers college mumbai"
export function normalizeCollegeName(name) {
  const clean = String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return clean || null;
}

export function slugifyCollege(name) {
  const cleaned = String(name || "").trim().toLowerCase();
  if (!cleaned) return null;
  const ascii = cleaned
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
  const slug = ascii
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80);
  return slug || null;
}
