export const ACCENT_COOKIE = "cz-accent";

/**
 * Appearance > Color. Blue is the DESIGN.md accent and the default, so it
 * needs no attribute — the pre-paint script and applyAccent() only stamp
 * `data-cz-accent` for the other five hues, and globals.css repaints the
 * accent tokens from it.
 */
export const ACCENT_COLORS = [
  { id: "blue", label: "Blue", swatch: "#1d9bf0" },
  { id: "yellow", label: "Yellow", swatch: "#ffd400" },
  { id: "pink", label: "Pink", swatch: "#f91880" },
  { id: "purple", label: "Purple", swatch: "#7856ff" },
  { id: "orange", label: "Orange", swatch: "#ff7a1a" },
  { id: "green", label: "Green", swatch: "#00ba7c" },
];

export function normalizeAccent(value) {
  return ACCENT_COLORS.some((c) => c.id === value) ? value : "blue";
}

/** Client-side: the accent the pre-paint script already stamped. */
export function readAccent() {
  if (typeof document === "undefined") return "blue";
  return normalizeAccent(
    document.documentElement.getAttribute("data-cz-accent"),
  );
}

export function applyAccent(accent) {
  if (typeof document === "undefined") return;
  const next = normalizeAccent(accent);
  if (next === "blue") {
    document.documentElement.removeAttribute("data-cz-accent");
  } else {
    document.documentElement.setAttribute("data-cz-accent", next);
  }
}

export function persistAccent(accent) {
  if (typeof document === "undefined") return;
  const next = normalizeAccent(accent);
  document.cookie = `${ACCENT_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
}
