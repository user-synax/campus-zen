<p align="center">
  <img src="frontend/public/campusZen.png" alt="CampusZen" width="120" />
</p>

<h1 align="center">CampusZen</h1>

<p align="center">
  A student-first social network. Discover students, follow people, post short updates, and interact — built for campus life in India.
</p>

<p align="center">
  <a href="https://github.com/user-synax/campus-zen"><img src="https://img.shields.io/badge/status-post--MVP-blue?style=flat-square" alt="status" /></a>
  <img src="https://img.shields.io/badge/frontend-Next.js_16-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/backend-Express_4-green?style=flat-square&logo=express" alt="Express" />
  <img src="https://img.shields.io/badge/database-MongoDB-47A248?style=flat-square&logo=mongodb" alt="MongoDB" />
  <img src="https://img.shields.io/badge/package_manager-Bun-fbf0df?style=flat-square&logo=bun" alt="Bun" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue?style=flat-square" alt="license" /></a>
</p>

<p align="center">
  <a href="#-quickstart">Quickstart</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-api-reference">API</a> ·
  <a href="#-license">License</a> ·
  <a href="docs.md">Developer docs</a> ·
  <a href="PRD.md">PRD</a> ·
  <a href="DESIGN.md">Design</a>
</p>

---

## What is CampusZen?

CampusZen started as an X-style social web app scoped to college students. The core loop, done well:

```
Sign up → Verify email (OTP) → Discover students → Follow → Post → Like / Reply / Repost → Get notified → Return
```

It shipped the planned MVP and has since grown past it: long-form articles, an anonymous hub, an interest hub, ranked feeds, gamified badges and streaks, 1:1 realtime DMs, per-device sessions, DPDP-compliant consent, and college-level moderation. Still no reels, no recommendation black box — see `PRD.md` for the full scope and explicit non-goals.

[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/user-synax/campus-zen?utm_source=readme&utm_medium=badge)

## ✨ Features

**Auth & accounts**

- Signup / login / logout, current-session (`/auth/me`), token refresh with rotation
- Per-device sessions (`/auth/sessions`): list signed-in devices, revoke one or all others; refresh tokens carry a session id, so a replayed/stolen token is detectable and `User.refreshTokenHash` is only a legacy fallback
- Email verification + password reset via 6-digit OTP (Resend HTTPS via plain `fetch`, Gmail SMTP fallback, bcrypt-hashed, 10-min expiry, 5-attempt cap, 30s resend throttle)
- Signup is limited to `gmail.com` / `proton.me` (enforced frontend + backend Zod); verification and password recovery accept existing accounts on any domain
- OTP verification is mandatory: signup and login issue no session until the emailed code is entered
- DPDP compliance: 13+ age gate, one-shot date of birth (`POST /users/me/dob`, 18+ gates sensitive content), recorded consent with an append-only ledger (`ConsentRecord`), guardian-consent flow for 13–17 (`/parental-consent/*`, `/app/consent`, `/(auth)/parental-consent`), withdrawal support
- HTTP-only cookies (`SameSite=lax` / `none` + `Secure` in prod), `trust proxy` ready

**Profiles & social graph**

- Profile: avatar, cover, display name, username, bio, college, course/branch, year, accent, social links, **custom links** (max 3, HTTPS-only, validated frontend + backend), pinned post, follower/following/post counts
- Cosmetic profile perks: accent colour, profile theme (`haze` / `grid` / `noir`) and handle style (`bold` / `mono`) — the Pro-only values are admin-granted (`PATCH /api/admin/users/:id/pro`), nothing touches reach, ranking, verification or moderation
- Badges: red owner ring (`OWNER_EMAIL`), gold Pro, blue verified (admin-granted via appeal review), plus the achievement ladder (below)
- Follow / unfollow (duplicate-proof via partial unique indexes), followers/following lists, suggested students (`/me/suggestions`)
- Private accounts + follow requests (`/me/follow-requests/incoming|outgoing`, accept/decline), privacy settings (`PATCH /me/privacy`)
- Account lifecycle: data export (`GET /me/export`), deactivate/reactivate, delete
- Student directory (`/u`) with guest blur, public profiles (`/u/[username]`), college pages (`/c`, `/c/[slug]`) with members + posts, self-service **join/leave** (`POST/DELETE /colleges/:slug/claim`), a live "Active now" presence strip (SSE), and college-level moderation (owner-delegated caps `kick` / `ban` / `moderatePosts` via `/colleges/:slug/admins|members|posts/*`)
- Block / unblock (mutual hide + auto-unfollow both ways), report posts/users (auto-quarantine past the report threshold) + appeals (`POST /reports/appeals`)

**Posts & feed**

- Create / edit / delete own posts: 500 chars + multi-attachment media (images, GIFs, short video with posters, see `backend/src/models/Post.js`) or 2–4 option poll, Zod-validated, hashtags + mentions extracted automatically
- Long-form **articles** (`kind: "article"`, 50k char body, `/app/a/[username]/[slug]`) and **anonymous hub** posts (text + images, masked author, `/app/anonymous`)
- Interest **Hub** topic feeds (coding, design, cybersecurity, devops, drawing, business — `/app/hub`, `GET /posts/hub?tag=`), 1–3 interest tags per post
- Like / unlike, reply threads, repost / unrepost, bookmark / unbookmark, poll votes (changeable, expiry-computed)
- Home feed tabs: **Following**, **For you** (ranked: engagement + recency score with a diversity cap, then per-session randomized public posts once ranking runs out — one endless scroll on `posts/ranked` + `posts/public`), plus Articles / Anonymous / Hub under "More"; all cursor-paginated
- Single-post view (`/app/p/[id]`), bookmarks (`/app/bookmarks`), hashtags (`/app/tag/[tag]`), trending sidebar + suggestions rail
- Search users + posts + colleges (`/search?q=&type=`)

**Gamification**

- **Achievement ladder** — 9 tiers (bronze → silver → gold, three sub-levels each), earned from posts, quality followers, likes and profile completeness; highest unlocked tier stored denormalized on `User.achievementTier` (`GET /users/me/achievements`)
- **Daily streaks** — consecutive UTC days with a post/article; `streakCount`, `longestStreak`, streak-flame assets
- Badge-unlock notifications (`badge_unlock`), anti-gaming hardening (only followers active in the last 30 days count toward tier thresholds)

**Notifications & messaging**

- In-app notifications for follows, likes, replies, reposts, mentions, follow-request events, badge unlocks, college kick/ban, admin notices
- Unread count, mark single / mark all read, clear-read + delete, pushed live over SSE (`GET /api/events`)
- Web Push (VAPID via `web-push`): public key, subscribe/unsubscribe (`/api/push/*`), OS-level delivery when app closed
- **Direct messages** (`/app/messages`, `/api/conversations/*`): 1:1 conversations, realtime delivery + typing indicators + read receipts over SSE (`chat:message` / `chat:typing` / `chat:read`), unread counts, delete message, block-aware (blocked users can't DM)

**Admin (env-gated `ADMIN_EMAIL` + `ADMIN_PASSKEY`)**

- `/admin` page + `/api/admin/*`: stats, user search/filter, per-user detail, **restrict** (timed read-only) / unrestrict, **ban** / unban, account standing (`good` / `limited` / `restricted` / `suspended` / `banned`), **broadcast announcements** (all or selected users, in-app + Web Push), reports list/resolve, appeals review, auto-hidden (quarantine) posts queue with restore, suspend/unsuspend, verified + **Pro** grants, verification requests

**Safety & hardening**

- `helmet` (strict JSON-only CSP), `cors` (locked to `FRONTEND_URL`), `hpp`, `express-mongo-sanitize`, per-route rate limits, 10kb body cap (1mb on `/api/posts/articles`)
- Admin writes sit behind a trusted-origin guard (`requireTrustedOrigin`, `/api/admin/*`) — cookie-authenticated and CSRF-safe
- Reports auto-quarantine: past the threshold a post is hidden everywhere (`Post.isHidden`) until an admin restores or deletes it
- Per-device sessions with token-rotation theft detection; invalid JWTs rejected centrally
- Central `AppError` + `asyncHandler` error format: `{ success, message, code, details }`
- Fail-closed signup: if OTP email fails, the user record is rolled back

## 🧱 Tech stack

| Layer    | Choice |
| -------- | ------ |
| Frontend | Next.js 16 (App Router), React 19, JavaScript (JSX), Tailwind CSS v4, shadcn/ui, Framer Motion + Motion, lucide-react, date-fns, Biome |
| Backend  | Node.js (ESM), Express 4, Zod, Mongoose 8, JWT + bcryptjs, Multer (avatar/cover/post images), Nodemailer, Appwrite (server-side avatar/cover storage), SSE realtime |
| Database | MongoDB (Mongoose, text + compound indexes, TTL for OTPs) |
| Tooling  | Bun 1.4.2 (both workspaces, independent `package.json` files, no root workspace) |

Frontend and backend are separate apps. The browser talks to Next.js, Next.js talks to Express over `fetch` with `credentials: "include"`. The frontend never touches MongoDB directly.

```
Browser → Next.js (:3000) → Express API (:4000) → MongoDB
                              ↳ Appwrite (avatars) / Resend or SMTP (OTP)
```

## 📁 Monorepo layout

```
campus-zen/
├── README.md            # this file
├── LICENSE              # GNU AGPL-3.0
├── PRD.md               # product requirements (see file for scope and non-goals)
├── DESIGN.md            # design tokens & guidelines
├── docs.md              # full developer guide
│
├── frontend/            # Next.js app
│   ├── app/
│   │   ├── page.js              # landing (Hero, HowItWorks, Features, TrustSafety, Scope, FinalCTA)
│   │   ├── (auth)/              # login, signup, forgot/reset-password, verify-email, parental-consent
│   │   ├── app/                 # authenticated shell: feed tabs (following/for-you/discovery/articles/
│   │   │                        #   anonymous/hub), messages, notifications (SSE live), bookmarks, analytics,
│   │   │                        #   tag/[tag], menu (+ menu/[section] sub-pages), profile, p/[id], a/[username]/[slug]
│   │   ├── c/                   # colleges directory + [slug] (members, posts, join/leave, active-now, moderation)
│   │   ├── admin/               # admin dashboard (env-gated; sections: overview, users, reports, appeals,
│   │   │                        #   verification, broadcasts, hidden posts)
│   │   ├── u/                   # public: students directory + [username]
│   │   ├── author/              # author page (SEO)
│   │   └── privacy/ terms/      # legal (DPDP-aligned)
│   ├── components/app/  # PostCard, PostComposer, LeftNav, BottomNav, ProfileHeader, BadgesTab, ...
│   ├── components/admin/ # Admin dashboard sections
│   ├── components/auth/ # AuthShell, OtpInput, PasswordStrength
│   ├── components/landing/ # LandingNav, Hero, HeroVisual, Features, TrustSafety, Scope, FinalCTA
│   ├── components/ui/   # primitives: button, input, label, checkbox, sonner, badge
│   └── lib/api.js       # central API client (single source of truth, auto-refresh)
│
└── backend/             # Express API
    └── src/
        ├── app.js / server.js
        ├── config/      # env, db, appwrite, perks (cosmetic Pro gating), policy (DPDP versions)
        ├── routes/      # auth, users, posts, hashtags, search, notifications, reports, colleges,
        │                #   events (SSE), push, admin, verifications, conversations (DM)
        ├── controllers/ # thin, asyncHandler-wrapped
        ├── services/    # business logic lives here (auth, post, chat, presence, session, achievement,
        │                #   collegeAdmin, analytics, verification, admin, ...)
        ├── middleware/  # auth, adminAuth, collegeAuth, originGuard, validate (Zod), rateLimiter,
        │                #   upload (Multer), errorHandler
        ├── models/      # User, Post, Comment, Like, Follow, FollowRequest, Repost, Bookmark, PollVote,
        │                #   Notification, Block, Report, Appeal, Otp, College, CollegeAdmin, Conversation,
        │                #   Message, Session, AdminBroadcast, ConsentRecord, PostView, PushSubscription,
        │                #   VerificationRequest
        └── utils/       # AppError, jwt, otp, email, cookies, hashtags, mentions, cache, feedOrder,
                         #   achievements, accountState, interestTags, links, articles
```

> Full file map, architecture diagrams, and conventions: [`docs.md`](docs.md).

## 🚀 Quickstart

### Prerequisites

- Bun ≥ 1.4.2, Node.js LTS, MongoDB (local or Atlas), Appwrite account (avatars), Resend API key + verified sender (preferred) or Gmail SMTP app password (OTP emails)

```bash
git clone https://github.com/user-synax/campus-zen.git
cd campus-zen
```

### 1. Backend (`http://localhost:4000`)

```bash
cd backend
bun install
cp .env.example .env   # then fill in values below
bun run dev            # node --watch src/server.js
```

| Var | Example |
| --- | ------- |
| `MONGO_URI` | `mongodb://localhost:27017/campuszen` |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | 32+ random chars each |
| `FRONTEND_URL` | `http://localhost:3000` |
| `COOKIE_SECURE` | `false` locally, `true` in prod |
| `RESEND_API_KEY` | Resend API key (preferred transport) |
| `EMAIL_FROM` | Sender on a Resend-verified domain, e.g. `noreply@campuszen.tech` |
| `EMAIL_FROM_NAME` | `CampusZen` |
| `SMTP_HOST/PORT/USER/PASS` | Optional fallback: Gmail SMTP + App Password |
| `SMTP_FROM` | Optional SMTP sender; defaults to `SMTP_USER` when Resend is configured |
| `APPWRITE_ENDPOINT` / `APPWRITE_PROJECT_ID` / `APPWRITE_API_KEY` / `APPWRITE_BUCKET_ID` | avatar/cover/post media storage (server-side only) |
| `APPWRITE_VIDEO_BUCKET_ID` | Optional split bucket for videos (falls back to `APPWRITE_BUCKET_ID`) |
| `OWNER_EMAIL` | Owner badge (red) sync — set on User pre-save |
| `JWT_ACCESS_EXPIRES` / `JWT_REFRESH_DEFAULT_EXPIRES` / `JWT_REFRESH_REMEMBER_EXPIRES` | Optional token lifetime overrides (defaults `15m` / `1d` / `7d`) |

### 2. Frontend (`http://localhost:3000`)

```bash
cd frontend
bun install
printf 'NEXT_PUBLIC_API_URL=http://localhost:4000\nNEXT_PUBLIC_VAPID_PUBLIC_KEY=<your VAPID public key>\nFREEAI_API_KEY=<your FreeAI API key>\n' > .env
bun run dev
```

| Script | What it does |
| ------ | ------------ |
| Frontend `bun run dev / build / start` | `next dev / build / start` |
| Frontend `bun run lint / format` | `biome check / biome format --write` |
| Backend `bun run dev / start` | `node --watch src/server.js / node src/server.js` |

Verify: `GET /health` and `GET /api/health` on `:4000` should return `{ success: true }`.

## 🔌 API reference

Base URL: `http://localhost:4000/api`. Success shape: `{ success: true, data }`. Error shape: `{ success: false, message, code, details }`. Full method list lives in `frontend/lib/api.js`.

| Method | Endpoint | Auth | Description |
| ------ | -------- | ---- | ----------- |
| `POST` | `/auth/signup` | – | Create account from credentials only (name/username/email/password), send OTP; college + DOB + consent are collected at the post-verification gate (`POST /users/me/dob`, `/me/consent`) before any write is allowed — sending `dob` keeps the old strict path (consent + 13–17 guardian required) |
| `GET` | `/auth/policy` | – | Current policy/terms/privacy versions (DPDP re-consent) |
| `POST` | `/auth/parental-consent/verify` | – | Guardian approves a minor's account |
| `POST` | `/auth/parental-consent/withdraw/request` | – | Request guardian-consent withdrawal (rate-limited) |
| `POST` | `/auth/parental-consent/withdraw/verify` | – | Confirm guardian-consent withdrawal |
| `POST` | `/auth/login` | – | Login, set HTTP-only cookies |
| `POST` | `/auth/logout` | Yes | Logout, clear cookies |
| `GET` | `/auth/me` | Yes | Current user (also for suspended accounts, read-only) |
| `POST` | `/auth/refresh` | Cookie | Rotate tokens (per-device session) |
| `GET / DELETE` | `/auth/sessions` | Yes | List signed-in devices / revoke all others |
| `DELETE` | `/auth/sessions/:id` | Yes | Revoke one device session |
| `POST` | `/auth/verify-email` | – | Verify OTP |
| `POST` | `/auth/resend-otp` | – | Resend OTP (`verify` / `reset` / `guardian`, 30s throttle) |
| `POST` | `/auth/forgot-password` | – | Request reset OTP |
| `POST` | `/auth/verify-reset-otp` | – | Check reset OTP without resetting |
| `POST` | `/auth/reset-password` | – | Reset with OTP, revoke sessions |
| `GET` | `/users/:username` | Optional | Profile |
| `PATCH` | `/users/me` | Yes | Edit profile: name, bio, college/course/year, accent, `profileTheme`/`handleStyle` (Pro values gated), `customLinks` (max 3), socials (also `PUT` alias) |
| `POST` | `/users/me/dob` | Yes | Set date of birth once (13+ gate, 18+ unlocks sensitive content; never editable) |
| `POST` | `/users/me/consent` | Yes | Record DPDP consent (`acceptTerms`, optional `analytics`) |
| `POST` | `/users/me/consent/withdraw` | Yes | Withdraw consent (keeps a minimal record in the ledger) |
| `POST` | `/users/me/guardian-consent/resend` | Yes | Re-send guardian-consent email |
| `GET` | `/users/me/achievements` | Yes | Badge ladder + streak + progress to next tier |
| `POST / DELETE` | `/users/:id/follow` | Yes | Follow / unfollow |
| `POST / DELETE` | `/users/:id/block` | Yes | Block / unblock |
| `POST` | `/users/me/avatar` | Yes | Avatar upload (multipart, 5MB, jpg/png/webp) |
| `POST` | `/users/me/cover` | Yes | Cover upload (multipart) |
| `POST / DELETE` | `/users/me/pin` | Yes | Pin / unpin post |
| `GET` | `/users/me/suggestions` | Yes | Suggested students |
| `GET` | `/users/me/follow-requests/incoming\|outgoing` | Yes | Private-account follow requests |
| `POST` | `/users/me/follow-requests/:id/accept\|decline` | Yes | Accept / decline request |
| `PATCH` | `/users/me/privacy` | Yes | Privacy settings (private account) |
| `GET` | `/users/me/export` | Yes | DPDP data export |
| `POST` | `/users/me/deactivate\|reactivate` | Yes | Deactivate / reactivate |
| `DELETE` | `/users/me` | Yes | Delete account |
| `GET` | `/users/me/bookmarks` | Yes | Bookmarked posts |
| `GET` | `/users/:username/posts|replies|likes|reposts|media` | Optional | Profile tab feeds |
| `POST` | `/posts/` | Yes | Create post (text + media[] image/gif/video or poll) |
| `POST` | `/posts/anonymous` | Yes | Create anonymous hub post |
| `GET` | `/posts/anonymous/feed` | Yes | Anonymous hub feed |
| `POST` | `/posts/articles` | Yes | Create article (long-form) |
| `GET` | `/posts/articles` | Optional | List articles |
| `GET` | `/posts/articles/:username/:slug` | Optional | Get article by slug |
| `PATCH` | `/posts/articles/:id` | Yes | Update own article |
| `GET` | `/posts/?author=&likedBy=&repostedBy=&kind=` | Optional | List posts by filter |
| `GET` | `/posts/feed?cursor=` | Yes | Following feed (cursor pagination; legacy `?page=` still honored) |
| `GET` | `/posts/ranked?cursor=` | Optional | "For you" ranked feed (engagement + recency, diversity cap) |
| `GET` | `/posts/public?cursor=` | No | Discovery feed — randomized per session (seeded cursor); guests allowed |
| `GET` | `/posts/hub?tag=` | No | Interest Hub topic feed |
| `GET / PATCH / DELETE` | `/posts/:id` | Varies | Read / edit own / delete own |
| `POST / DELETE` | `/posts/:id/like` | Yes | Like / unlike |
| `POST / DELETE` | `/posts/:id/repost` | Yes | Repost / remove |
| `POST / DELETE` | `/posts/:id/bookmark` | Yes | Bookmark / remove |
| `POST` | `/posts/:id/vote` | Yes | Vote in poll |
| `POST` | `/posts/:id/view` | Yes | Record post view (impression) |
| `GET` | `/posts/analytics/overview?range=` | Yes | Author analytics (24h/7d) |
| `POST / GET` | `/posts/:id/replies` | Varies | Reply / list replies |
| `GET` | `/conversations/participants?q=` | Yes | Search DM participants by name/username |
| `GET` | `/conversations/` | Yes | List my conversations (unread counts) |
| `POST` | `/conversations/` | Yes | Open/create a 1:1 conversation |
| `GET / POST` | `/conversations/:id/messages` | Yes | List messages / send message |
| `PATCH` | `/conversations/:id/read` | Yes | Mark conversation read |
| `POST` | `/conversations/:id/typing` | Yes | Typing indicator (ephemeral, via SSE) |
| `DELETE` | `/conversations/messages/:messageId` | Yes | Delete a message (soft-delete) |
| `GET` | `/search/?q=&type=` | Optional | Search users, posts, colleges (`all|users|posts|colleges`) |
| `GET` | `/hashtags/trending` | Yes | Trending hashtags |
| `GET` | `/hashtags/:tag/posts` | Optional | Posts by hashtag |
| `GET` | `/colleges/` | Optional | List/search colleges |
| `GET` | `/colleges/:slug` | Optional | College info |
| `GET` | `/colleges/:slug/members\|posts` | Optional | Members / college posts |
| `POST / DELETE` | `/colleges/:slug/claim` | Yes | Join / leave my college |
| `GET` | `/colleges/:slug/active-now` | Optional | Live "online now" snapshot (SSE `presence` keeps it fresh) |
| `GET` | `/colleges/:slug/my-caps` | Optional | Viewer's moderation caps for the page |
| `GET / POST / PATCH / DELETE` | `/colleges/:slug/admins[/:userId]` | Owner | List/grant college admins, set caps (`kick`/`ban`/`moderatePosts`), revoke |
| `DELETE` | `/colleges/:slug/members/:userId` | Cap `kick` | Remove a member from the college |
| `POST / DELETE` | `/colleges/:slug/members/:userId/ban` | Cap `ban` | Ban / unban a member from the college |
| `DELETE` | `/colleges/:slug/posts/:postId` | Cap `moderatePosts` | Delete a post by a college member |
| `GET` | `/events` | Yes | SSE realtime (`notification`, `unread-count`, `post:update`, `follow:update`, `presence`, `chat:message` / `chat:typing` / `chat:read`) |
| `GET` | `/push/public-key` | – | VAPID public key |
| `POST / DELETE` | `/push/subscribe\|unsubscribe` | Yes | Web Push subscribe / remove |
| `GET` | `/push/subscriptions` | Yes | List push subscriptions |
| `GET` | `/notifications/` | Yes | List (paginated) |
| `PATCH` | `/notifications/:id/read` | Yes | Mark one read |
| `PATCH` | `/notifications/read-all` | Yes | Mark all read |
| `DELETE` | `/notifications/clear-read` | Yes | Clear read |
| `DELETE` | `/notifications/:id` | Yes | Delete one |
| `GET` | `/notifications/unread-count` | Yes | Unread badge count |
| `POST` | `/reports/` | Yes | Report user or post |
| `GET` | `/reports/me`, `/reports/appeals/me` | Yes | My reports / appeals |
| `POST` | `/reports/appeals`, `/reports/:id/appeal` | Yes | File appeal |
| `GET` | `/verifications/me` | Yes | Verification status + eligibility |
| `POST` | `/verifications/request` | Yes | Request blue-tick verification |
| `POST` | `/admin/login` | – | Admin login (env creds; 10 per 15 min) |
| `GET` | `/admin/stats` | Admin | Platform stats |
| `GET` | `/admin/users?q=&status=&sort=` | Admin | Search/filter users (good/restricted/suspended/banned/verified/…) |
| `GET` | `/admin/users/:id` | Admin | User detail |
| `POST` | `/admin/users/:id/restrict\|unrestrict` | Admin | Timed read-only restriction / lift |
| `POST` | `/admin/users/:id/ban\|unban` | Admin | Permanent ban / unban |
| `PATCH` | `/admin/users/:id/status` | Admin | Set account standing (`good`/`limited`/`restricted`/`suspended`/`banned`) + reason |
| `PATCH` | `/admin/users/:id/suspend\|unsuspend` | Admin | Suspend / unsuspend |
| `PATCH` | `/admin/users/:id/verified` | Admin | Grant / revoke blue tick |
| `PATCH` | `/admin/users/:id/pro` | Admin | Grant / revoke Pro (cosmetic perks) |
| `GET / POST` | `/admin/broadcasts` | Admin | List / send broadcast announcements (in-app + Web Push; all or selected users) |
| `GET / PATCH` | `/admin/reports\|appeals\|verifications[?status=][/:id]` | Admin | Queues and review actions |
| `DELETE` | `/admin/posts/:id` | Admin | Delete post |
| `GET` | `/admin/hidden` | Admin | Auto-hidden (quarantine) posts queue |
| `POST` | `/admin/posts/:id/restore` | Admin | Restore a quarantined post |

Rate limits (see `backend/src/middleware/rateLimiter.js` and the `*Routes.js` files): signup 5/hr, login 10/min, verify 10/min, forgot/reset 5/hr, resend 3/10min, feed 60/min, post create 30/hr, chat 120/min, follows 30/min, blocks 20/min, avatar 20/hr, DOB 10/hr, admin login 10/15min.

## 🎨 Design

X-style monochrome interface with exactly one chromatic accent. Tokens live in
`frontend/app/globals.css`; the spec is [`DESIGN.md`](DESIGN.md).

- **Palette** — canvas `#ffffff` · ink `#0f1419` · secondary `#536471` · tertiary `#829aab` · hairline `#cfd9de` / `#eff3f4` · hover `#eff3f4` · **accent `#1d9bf0`**
- **Single accent** — `#1d9bf0` appears only on things you can tap: follow/post buttons, links, verified badges, active nav, unread dots. Engagement states (like `#f91880`, repost `#00ba7c`, error `#f4212e`) are semantic, not decoration.
- **Type** — Inter (the documented TwitterChirp substitute) with `font-feature-settings: "ss01"`, 15px/20px body, 20px/23px headings, weights 400/500/700/800
- **Radii** — `16px` (cards, modals) and `9999px` (every button, tag, avatar); inputs `4px` per `DESIGN.md`
- **Layout** — 990px shell, three columns on desktop: `68px` collapsed icon rail (every item carries a tooltip) · feed · `290px` right rail; bottom tab bar on mobile
- **Surfaces** — white on white. Cards are never elevated; they are separated by 1px hairlines. Shadows are for dropdown overlays only.
- **Light + dark** — same token system inverted. The `cz-theme` cookie is read in the root layout and stamped on `<html>`, so the first paint is already correct — no flash, no client script. Toggle in the icon rail or under **Menu → Appearance**.

## 🗺️ Roadmap

- [x] **MVP** — auth + OTP, profiles (avatar/cover/pinned), follow, text+image+poll posts, feed (Following/Discovery), like/reply/repost/bookmark, hashtags + trending, colleges, search, notifications (in-app + SSE realtime), block/report, suggestions
- [x] **Shipped past MVP** — multi-media posts (image/gif/video, `Post.media`), mentions autocomplete + extraction, Web Push (`/api/push/*`), private accounts + follow requests, account export/deactivate/delete, admin dashboard (`/admin` + `/api/admin/*` incl. broadcasts, restrict/ban, account standing, hidden-post restore, Pro grant), report appeals, articles (long-form), anonymous hub posts, interest Hub, post views + analytics, blue-tick verification, **realtime 1:1 DMs** (typing indicators, read receipts, unread counts over SSE), **ranked For You feed** (`/posts/ranked`), **achievement ladder + daily streaks**, **college join/leave + active-now + college-level moderation** (kick/ban/moderatePosts), **cosmetic profile perks** (Pro-only accents/themes/handle styles) + **custom links**, **per-device sessions** (list/revoke), **DPDP compliance** (age gate, one-shot DOB, consent ledger, guardian consent for minors)
- [x] **V1** — largely shipped: improved feed ranking (ranked For You), expanded college pages (join/leave, active-now, delegated moderation), profile customization (accents, themes, handle styles, custom links, badges), better notifications (mention, badge-unlock, admin broadcast, college kick/ban)
- [ ] **V2** — communities (college groups, roles, feeds, discovery)
- [ ] **V3** — group chats, voice/video, clips, events (1:1 DMs shipped; the rest not)

Out of MVP by design: stories, marketplace, premium, AI, mobile apps — see PRD §23. (1:1 DMs shipped after the MVP.)

## 🤝 Contributing

1. Fork + branch off `main` (`feat/<name>`, `fix/<name>`).
2. Keep frontend/backend deps separate; run `biome` before pushing frontend changes.
3. Backend: put logic in `services/`, keep controllers thin, validate with Zod, use `AppError` + `asyncHandler`.
4. Never commit `.env`; update `backend/.env.example` when adding vars.
5. Open a PR describing the user flow tested (signup → post → interact).
6. By submitting a contribution, you agree that it is licensed under the same [AGPL-3.0](LICENSE) license as the project.

## 📄 License

Copyright (C) 2026 Ayush.

CampusZen is free software licensed under the [GNU Affero General Public License v3.0](LICENSE). You may use, study, and modify the code. If you distribute a modified version, or run one as a network service, you must release your complete source code under the same license and preserve copyright and license notices (see section 13 of the license).

**Trademark.** The CampusZen name, logo, and branding are not covered by the AGPL license and may not be used without permission. Forks and derivative works must use their own name and branding.

## 📚 Docs

- [`docs.md`](docs.md) — complete developer guide (setup, architecture, schema, patterns, deployment)
- [`PRD.md`](PRD.md) — product requirements, MVP criteria, roadmap
- [`DESIGN.md`](DESIGN.md) — design tokens and component rules

---

<p align="center">Built for students, by students. If CampusZen helps your campus connect, star the repo.</p>
