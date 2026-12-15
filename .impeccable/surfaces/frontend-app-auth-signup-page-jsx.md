---
version: 1
slug: "frontend-app-auth-signup-page-jsx"
primary_target: "frontend/app/(auth)/signup/page.jsx"
related_targets: []
---

# CampusZen auth (signup/login) — surface brief

Scope: `frontend/components/auth/AuthShell.jsx` (shared shell), `frontend/app/(auth)/signup/page.jsx`, `frontend/app/(auth)/login/page.jsx`, `.cz-auth` tokens in globals.css. Mode: Operate (visitor completes signup/sign-in). Job: make the form fast to complete — split-screen professional shell, credentials-first order, zero logic changes (validation, OTP, DPDP guardian flow, error mapping untouched). Other auth pages (verify/forgot/reset/parental-consent, admin gate) inherit the shell look only; their forms unchanged.

## Direction contract

THESIS: A calm split-screen where the product introduces itself on the left and the form gets out of the way on the right — refuses the bare centered 440px column on an empty desktop canvas.

OWN-WORLD: Logo azure (#086ef4, scoped .cz-auth) on the existing cz token surfaces; hairline panel border; floating-label fields kept; pill submit; left-aligned headings; theme toggle top-right of the form column.

STORY: Visitor lands, sees brand + chat proof, fills name/username/email/password first, then college/DOB/consent, submits, gets the email code. Login: username, password, remember + forgot on one row.

FIRST VIEWPORT: Desktop — left brand panel (lockup, headline, mini chat, trust items), right form column with lockup-free header (toggle right), title, first fields visible. Mobile — compact lockup+toggle header, title, single-column form.

FORM: seed: none (pinned) — "professional... grid layout so user can easily fill the sign up form" + confirmed answers (split-screen, floating labels kept, credentials-first order, logo azure auth-scoped).

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
