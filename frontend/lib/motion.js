export const MOTION_COOKIE = "cz-motion";

/**
 * Appearance > Reduce motion. "reduced" stamps `data-cz-motion="reduced"`
 * on <html>; globals.css then shortens every animation and transition.
 */
export function normalizeMotion(value) {
  return value === "reduced" ? "reduced" : "full";
}

export function readMotion() {
  if (typeof document === "undefined") return "full";
  return document.documentElement.getAttribute("data-cz-motion") === "reduced"
    ? "reduced"
    : "full";
}

export function applyMotion(motion) {
  if (typeof document === "undefined") return;
  const next = normalizeMotion(motion);
  if (next === "reduced") {
    document.documentElement.setAttribute("data-cz-motion", "reduced");
  } else {
    document.documentElement.removeAttribute("data-cz-motion");
  }
}

export function persistMotion(motion) {
  if (typeof document === "undefined") return;
  const next = normalizeMotion(motion);
  document.cookie = `${MOTION_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
}
