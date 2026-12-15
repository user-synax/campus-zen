---
version: 1
slug: "frontend-app-page-js"
primary_target: "frontend/app/page.js"
related_targets: []
---

# CampusZen landing — surface brief

Scope: `frontend/app/page.js` + `frontend/components/landing/*` only. Mode: Persuade (visitor decides to create an account). Audience: Indian college students arriving logged-out. Job: in one viewport, make clear this is an email-verified student social network built around chat, and get one click on Create account. Proof: product shown, not described — chat mock in real tokens, real badge/streak SVG assets. Constraints: preserve SEO metadata + existing links (footer), LandingRedirect untouched, no new dependencies, app/auth keep X-blue (landing-scoped violet only), WCAG AA, reduced-motion respected, mobile-first.

## Direction contract

THESIS: A calm, text-first room where verified students talk — refuses the spec-sheet landing (char limits, feature-card grids, WebGL wallpaper) and the generic violet-gradient AI template.

OWN-WORLD: White/newsprint canvas, hairline borders, ink text, one violet accent family. Violet #8169ff carries washes/fills/icons; #5f3df0 carries text and the CTA fill for AA contrast. Flat surfaces, 16px cards, 12px buttons, pill chips/avatars. No gradients, no glass, no sky.

STORY: Visitor reads one headline, sees a real chat, believes only email-verified students with college/course/year profiles are here, clicks Create account. Secondary exits (Log in, Students, Colleges) stay quiet.

FIRST VIEWPORT: Left-aligned column — H1 at ~56px, one supporting line, one violet Create account button + quiet Log in link, one microline (free, Gmail/Proton), three trust items. Right: chat preview card at real scale with a streak chip. Nav slim on top. Mobile: copy, CTA, then chat.

FORM: seed: none (pinned) — "professional, minimal and smooth, with a real social media feel... Electric Violet (#8169ff), on a white canvas... Subtle and purposeful (150-300ms...)"

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
