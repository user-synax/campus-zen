"use client";

import { useEffect, useState } from "react";

/**
 * How much of the layout viewport the on-screen keyboard covers,
 * via visualViewport. Bottom-anchored sheets/composers offset
 * themselves by this much so they ride above the keyboard instead
 * of being swallowed by it (iOS Safari keeps 100dvh unchanged
 * while the keyboard is up, so dvh alone doesn't save you).
 * Returns 0 when inactive or unsupported.
 */
export function useKeyboardInset(active = true) {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (!active || typeof window === "undefined" || !window.visualViewport) {
      return;
    }
    const vv = window.visualViewport;
    const update = () =>
      setInset(Math.max(0, Math.round(window.innerHeight - vv.height)));
    update();
    vv.addEventListener("resize", update);
    window.addEventListener("resize", update);
    return () => {
      vv.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
      setInset(0);
    };
  }, [active]);

  return inset;
}
