# CampusZen — Developer Documentation

> **CampusZen** is a student-focused social media web application (X/Twitter-style), designed specifically for college students in India. This document serves as the complete developer guide for anyone contributing to or learning from the codebase.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Repository Structure](#3-repository-structure)
4. [Architecture Overview](#4-architecture-overview)
5. [Getting Started](#5-getting-started)
6. [Frontend Deep Dive](#6-frontend-deep-dive)
7. [Backend Deep Dive](#7-backend-deep-dive)
8. [API Reference](#8-api-reference)
9. [Authentication & Security](#9-authentication--security)
10. [Database Schema](#10-database-schema)
11. [Design System](#11-design-system)
12. [Conventions & Patterns](#12-conventions--patterns)
13. [Deployment](#13-deployment)
14. [Testing](#14-testing)
15. [Useful Files Map](#15-useful-files-map)

---

## 1. Project Overview

| Detail | Value |
|--------|-------|
| **Name** | CampusZen |
| **Type** | Full-stack social media web application |
| **Target Users** | College students in India |
| **Status** | Post-MVP — V1 largely shipped (November 2026) |
| **Allowed Email Domains** | `gmail.com`, `proton.me` |
| **Brand Aesthetic** | X-style monochrome, single accent `#1d9bf0`, Inter (TwitterChirp substitute), light + dark via `cz-theme` cookie — see `DESIGN.md` and `frontend/app/globals.css` |

### Product Flow

```
Sign Up → Verify Email (OTP) → Login → Discover Students → Follow → Post → Interact → Return
```

### Related Documents

- **[PRD.md](./PRD.md)** — Full Product Requirements Document
- **[DESIGN.md](./DESIGN.md)** — Design system tokens & visual guidelines

---

## 2. Tech Stack

### Frontend

| Category | Technology | Version |
|----------|-----------|---------|
| Framework | Next.js (App Router) | 16.3.6 |
| UI Library | React | 19.2.8 |
| Language | JavaScript (JSX) | — |
| Styling | Tailwind CSS v4 | ^4 |
| UI Components | shadcn/ui | ^4.21.0 |
| Animations | Framer Motion + Motion | ^13.4.3 / ^13.4.4 |
| Icons | lucide-react | 0.511.0 |
| Date utilities | date-fns | ^4.4.0 |
| Query | @tanstack/react-query | ^5.104.0 |
| Markdown | marked (Article/RichText rendering) | ^18.0.14 |
| Analytics | @vercel/analytics + @vercel/speed-insights (consent-gated via `ConsentAwareAnalytics`) | ^2.0.x |
| Class utilities | clsx, tailwind-merge, cn, class-variance-authority | various |
| Base UI | @base-ui/react | ^1.8.0 |
| Primitives | @radix-ui/react-slot, @radix-ui/react-tooltip, sonner (CzToaster), tw-animate-css | various |
| Linter/Formatter | Biome | 2.4.2 |
| Package Manager | Bun | 1.4.2 |

### Backend

| Category | Technology | Version |
|----------|-----------|---------|
| Runtime | Node.js (ESM modules) | — |
| Framework | Express.js | ^4.21.2 |
| Language | JavaScript (ESM) | — |
| Database | MongoDB via Mongoose | ^8.9.5 |
| Validation | Zod | ^3.24.1 |
| Auth | JWT (jsonwebtoken) + bcryptjs | ^9.0.2 / ^2.4.3 |
| File uploads | Multer | ^2.4.0 |
| Email | Resend over plain HTTPS `fetch` (no SDK) + Nodemailer (SMTP fallback) | ^10.0.10 (nodemailer) |
| File storage | Appwrite (server-side SDK) | `appwrite ^28.0.0` + `node-appwrite ^29.0.0` (both installed; server-side only) |
| Push | Web Push via `web-push` | `^3.6.7` (VAPID, `/api/push/*`) |
| Security | helmet, cors, hpp, express-mongo-sanitize, express-rate-limit | various |
| Compression | compression | ^1.8.0 |
| Package Manager | Bun | 1.4.2 |

---

## 3. Repository Structure

```
campus-zen/
├── README.md                       # Project overview, quickstart, API summary
├── PRD.md                          # Product Requirements Document
├── DESIGN.md                       # Design system tokens & guidelines
├── docs.md                         # This file — developer documentation
│
├── frontend/                       # Next.js frontend application
│   ├── app/                        # Next.js App Router pages
│   │   ├── layout.js               # Root layout (Inter font, metadata, cz-theme, QueryProvider, PushRegistrar, ConsentAwareAnalytics)
│   │   ├── page.js                 # Landing page (Hero, HowItWorks, Features, TrustSafety, Scope, FinalCTA)
│   │   ├── globals.css             # Tailwind v4 + X-style tokens (light :root / .dark, Inter, #1d9bf0)
│   │   ├── (auth)/                 # Auth route group
│   │   │   ├── layout.jsx
│   │   │   ├── login/page.jsx
│   │   │   ├── signup/page.jsx
│   │   │   ├── forgot-password/
│   │   │   ├── reset-password/
│   │   │   ├── verify-email/
│   │   │   └── parental-consent/    # Guardian-consent approval for minor accounts
│   │   ├── app/                    # Authenticated app shell
│   │   │   ├── layout.jsx          # Auth guard + 3-column layout
│   │   │   ├── page.jsx            # Home feed tabs (Following / For you / Discovery + More: Articles, Anonymous, Hub)
│   │   │   ├── create/page.jsx     # Create post (text + media[] + poll)
│   │   │   ├── edit/[id]/          # Edit own post or article
│   │   │   ├── a/[username]/[slug]/ # Article view by author + slug
│   │   │   ├── messages/           # Direct messages (1:1, realtime)
│   │   │   ├── analytics/          # Author insights (impressions, likes, replies, reposts, bookmarks)
│   │   │   ├── anonymous/          # Anonymous hub feed
│   │   │   ├── hub/                # Interest Hub topic feed
│   │   │   ├── consent/            # DPDP consent (re-)record page
│   │   │   ├── notifications/      # Notifications page (SSE live)
│   │   │   ├── search/             # Search (users + posts + colleges)
│   │   │   ├── bookmarks/          # Saved posts
│   │   │   ├── tag/[tag]/         # Hashtag feed (under app/, route /app/tag/[tag])
│   │   │   ├── menu/               # Menu/settings index + menu/[section]/ sub-pages (account, appearance,
│   │   │   │                       #   notifications, content, privacy, people, safety, security, data)
│   │   │   ├── profile/            # Own profile + [username]
│   │   │   ├── p/[id]/             # Single post view (+ share-image/ OG route)
│   │   │   └── verified/           # Verification status + request blue tick
│   │   ├── c/                      # Colleges directory + [slug] (join/leave, active-now, moderation)
│   │   ├── admin/                  # Admin dashboard (robots noindex, env-gated)
│   │   ├── u/                      # Public profiles
│   │   │   ├── page.jsx            # Students directory
│   │   │   └── [username]/page.jsx
│   │   ├── author/                 # Author page (SEO)
│   │   ├── docs/                   # Docs viewer redirect
│   │   ├── privacy/page.jsx        # DPDP-aligned privacy notice
│   │   └── terms/page.jsx
│   │
│   ├── components/
│   │   ├── app/                    # Feature components (~55 files)
│   │   │   ├── PostCard.jsx        # Post with like/reply/repost/bookmark/poll
│   │   │   ├── PostComposer.jsx    # Text + media[] + poll composer + MentionAutocomplete
│   │   │   ├── ArticleComposer.jsx + ArticleEditor.jsx + ArticleMentionCard.jsx
│   │   │   ├── AnonymousComposer.jsx
│   │   │   ├── PostMedia.jsx + VideoPlayer.jsx + CzImage.jsx + ImageLightbox.jsx
│   │   │   ├── PollBlock.jsx + ReplyComposer.jsx + RichText.jsx + Markdown.jsx
│   │   │   ├── LeftNav.jsx + BottomNav.jsx + AppShell.jsx + PageHeader.jsx
│   │   │   ├── RightMinimal.jsx    # Trends / suggestions rail
│   │   │   ├── ProfileHeader.jsx + ProfileMedia.jsx + ProfileTabsContent.jsx + PinnedSection.jsx + ProfileStyle.jsx
│   │   │   ├── BadgesTab.jsx       # Achievement ladder + streaks on profiles
│   │   │   ├── PrivateProfile.jsx + BlockedProfile.jsx + PrivacySettings.jsx + AccountData.jsx
│   │   │   ├── AccountDetails.jsx + AccountBanned.jsx + AccountSuspended.jsx + DevicesSettings.jsx + ContentSettings.jsx
│   │   │   ├── FollowModal.jsx + FollowRequests.jsx + UserCard.jsx
│   │   │   ├── EditProfileModal.jsx + ReportDialog.jsx + SafetyReports.jsx + ShareDialog.jsx + Explore.jsx
│   │   │   ├── PushRegistrar.jsx + PushSettings.jsx + PushEnableBanner.jsx + OfflineBanner.jsx
│   │   │   ├── MentionAutocomplete.jsx + InterestTagChips.jsx + InterestTagPickerModal.jsx
│   │   │   ├── EmptyState.jsx, VerifyBanner.jsx
│   │   │   ├── ThemeToggle.jsx, AnimatedNumber.jsx
│   │   ├── admin/                  # Admin dashboard sections (AdminRail, OverviewSection, UsersSection,
│   │   │                           #   ReportsSection, AppealsSection, VerificationSection, BroadcastSection,
│   │   │                           #   HiddenSection, ui.jsx)
│   │   ├── auth/                   # AuthShell, GuestGuard, OtpInput, PasswordStrength
│   │   ├── landing/                # LandingNav, Hero, HeroVisual, LandingCloudscape, HowItWorks,
│   │   │                           #   Features, TrustSafety, Scope, FinalCTA, LandingFooter, Reveal, LandingRedirect
│   │   ├── forgeui/cloudscape.jsx  # WebGL background
│   │   ├── BrandLogo.jsx + ConsentAwareAnalytics.jsx
│   │   ├── providers/query-provider.jsx  # TanStack Query provider
│   │   └── ui/                     # shadcn/ui primitives
│   │       ├── button.jsx
│   │       ├── input.jsx
│   │       ├── checkbox.jsx
│   │       ├── label.jsx
│   │       ├── sonner.jsx          # CzToaster
│   │       ├── verified-badge.jsx + achievement-badge.jsx + streak-flame.jsx + contribution-graph.jsx
│   │
│   ├── lib/
│   │   ├── api.js                  # Central API client (all endpoints, auto-refresh)
│   │   ├── queryClient.js          # TanStack Query client config
│   │   ├── hooks/queries.js + useRequireSession.js + useSSE.js + usePush.js
│   │   ├── theme.js                # cz-theme cookie read/write
│   │   ├── push.js                 # Web Push helpers
│   │   ├── media.js                # media validation (image/gif/video + posters)
│   │   ├── optimistic.js + railCache.js + avatar.js + college.js
│   │   ├── interestTags.js         # Interest Hub taxonomy (mirrors backend/src/utils/interestTags.js)
│   │   ├── articles.js + links.js + perks.js + accountStatus.js + sensitive.js
│   │   ├── postViews.js            # deduped impression helper (client-side)
│   │   ├── share.js + share-server.js + imageUrl.js + authRedirect.js
│   │   ├── hiddenPosts.js          # LocalStorage for hidden/reported posts
│   │   └── utils.js                # cn() re-export
│   │
│   ├── .env                        # NEXT_PUBLIC_API_URL (+ NEXT_PUBLIC_VAPID_PUBLIC_KEY for Push)
│   ├── biome.json                  # Linter/formatter config
│   ├── components.json             # shadcn/ui config
│   ├── jsconfig.json               # Path alias @/*
│   ├── next.config.mjs             # CSP, image remotePatterns, staleTimes, headers
│   └── postcss.config.mjs
│
├── backend/                        # Express API server
│   ├── src/
│   │   ├── app.js                  # Express app setup (middleware, routes)
│   │   ├── server.js               # Entry point (DB connect, listen, shutdown)
│   │   ├── config/
│   │   │   ├── env.js              # Environment variable validation (fail-fast in prod)
│   │   │   ├── db.js               # MongoDB connection
│   │   │   ├── appwrite.js         # Appwrite storage (server-side uploads)
│   │   │   ├── perks.js            # Cosmetic Pro gating (server-side source of truth)
│   │   │   └── policy.js           # DPDP policy/terms/privacy versions, age gates, grievance
│   │   ├── controllers/            # Request handlers (13 files)
│   │   │   ├── authController.js
│   │   │   ├── userController.js
│   │   │   ├── postController.js
│   │   │   ├── followController.js
│   │   │   ├── blockController.js
│   │   │   ├── notificationController.js
│   │   │   ├── pushController.js
│   │   │   ├── reportController.js
│   │   │   ├── searchController.js
│   │   │   ├── hashtagController.js
│   │   │   ├── collegeController.js
│   │   │   ├── chatController.js
│   │   │   └── adminController.js
│   │   ├── middleware/
│   │   │   ├── auth.js             # protect, optionalAuth, protectAllowSuspended (+ protectSSE for /api/events)
│   │   │   ├── adminAuth.js        # requireAdmin (ADMIN_EMAIL + PASSKEY, adminToken cookie)
│   │   │   ├── collegeAuth.js      # requireOwner / requireCollegeCap (college moderation)
│   │   │   ├── originGuard.js      # requireTrustedOrigin (cookie-auth admin writes, CSRF guard)
│   │   │   ├── validate.js         # Zod validation middleware
│   │   │   ├── rateLimiter.js      # Express rate limiters (named exports)
│   │   │   ├── errorHandler.js     # notFound + errorHandler
│   │   │   └── upload.js           # Multer (avatarUpload, postMediaFields) → Appwrite
│   │   ├── models/                 # Mongoose schemas (23 files)
│   │   │   ├── User.js             # Profile, counters, avatar/cover, pinned, socials, customLinks, perks (accent/theme/handle),
│   │   │   │                       #   badges (isOwner/isPro/isVerified), achievement tier + streak, privacy, suspend/restrict/ban,
│   │   │   │                       #   DPDP (dob, consent, isMinor/guardian)
│   │   │   ├── Post.js             # Text 500 + imageUrl legacy + media[] (image/gif/video) + hashtags/mentions + poll
│   │   │   │                       #   + articles (kind/title/description/body/slug) + anonymous (isAnonymous/anonAlias)
│   │   │   │                       #   + views (viewCount) + sensitive flag + interestTags + isHidden quarantine
│   │   │   ├── Comment.js          # Replies
│   │   │   ├── Like.js
│   │   │   ├── Follow.js + FollowRequest.js  # Direct + private-account requests
│   │   │   ├── Repost.js
│   │   │   ├── Bookmark.js
│   │   │   ├── PollVote.js         # Per-user poll votes
│   │   │   ├── Notification.js     # follows, likes, replies, reposts, mention, follow_(re)quest, badge_unlock,
│   │   │   │                       #   report/appeal updates, admin_broadcast/admin_notice, college_kick/ban
│   │   │   ├── Block.js
│   │   │   ├── Report.js + Appeal.js
│   │   │   ├── PushSubscription.js # Web Push (VAPID)
│   │   │   ├── Otp.js              # TTL-indexed OTPs (verify / reset / guardian)
│   │   │   ├── College.js
│   │   │   ├── CollegeAdmin.js     # Delegated in-college moderation (kick/ban/moderatePosts caps)
│   │   │   ├── CollegeRequest.js   # Missing-college requests (admin-reviewed; approval creates the College)
│   │   │   ├── Conversation.js     # 1:1 DM thread (2 participants, participantKey, unreadCounts)
│   │   │   ├── Message.js          # DM messages (readAt, soft-deletedAt)
│   │   │   ├── Session.js          # Per-device signed-in sessions (sid claim, rotation, theft detection)
│   │   │   ├── AdminBroadcast.js   # Audit trail for /admin broadcast announcements
│   │   │   ├── ConsentRecord.js    # DPDP consent ledger (append-only history)
│   │   │   ├── PostView.js         # Deduped per-user-per-day post impressions
│   │   │   └── VerificationRequest.js # Blue-tick requests (open/approved/rejected)
│   │   ├── routes/                 # Express routers (13 files)
│   │   │   ├── authRoutes.js       # /api/auth/* (signup, OTP, login, sessions, policy, parental consent)
│   │   │   ├── userRoutes.js       # /api/users/* (+/me/dob, /me/consent, /me/achievements)
│   │   │   ├── postRoutes.js
│   │   │   ├── hashtagRoutes.js
│   │   │   ├── searchRoutes.js
│   │   │   ├── notificationRoutes.js
│   │   │   ├── pushRoutes.js       # /api/push/* (VAPID public-key + subscribe/unsubscribe)
│   │   │   ├── sseRoutes.js        # GET / + /events alias, replay buffer, presence
│   │   │   ├── reportRoutes.js
│   │   │   ├── collegeRoutes.js    # + claim/unclaim, my-caps, active-now, admins, kick/ban, moderate
│   │   │   ├── adminRoutes.js      # Env-gated admin console (+ pro grant, broadcasts, hidden posts)
│   │   │   ├── verificationRoutes.js # /api/verifications (me, request)
│   │   │   └── chatRoutes.js       # /api/conversations/* (1:1 DMs)
│   │   ├── services/               # Business logic (20 files)
│   │   │   ├── authService.js + sessionService.js + otpService.js
│   │   │   ├── userService.js + privacyService.js
│   │   │   ├── postService.js
│   │   │   ├── followService.js
│   │   │   ├── blockService.js
│   │   │   ├── notificationService.js + pushService.js
│   │   │   ├── chatService.js + presenceService.js
│   │   │   ├── reportService.js
│   │   │   ├── searchService.js
│   │   │   ├── collegeService.js + collegeAdminService.js
│   │   │   ├── adminService.js
│   │   │   ├── analyticsService.js   # Post view/engagement analytics (24h/7d)
│   │   │   ├── achievementService.js # Badge ladder + streak computation
│   │   │   └── verificationService.js # Blue-tick verification requests
│   │   └── utils/                  # Shared utilities (21 files)
│   │       ├── AppError.js         # Custom error class (statusCode, code, details, isOperational)
│   │       ├── asyncHandler.js
│   │       ├── cookies.js
│   │       ├── email.js            # Resend-over-fetch + SMTP fallback, OTP/welcome/reset templates
│   │       ├── jwt.js
│   │       ├── otp.js
│   │       ├── cache.js            # In-memory TTL cache (feed order, ranked feed, rails)
│   │       ├── feedOrder.js        # Seeded shuffle + cursor helpers ("For you" session ordering)
│   │       ├── hashtags.js
│   │       ├── mentions.js
│   │       ├── interestTags.js     # Interest Hub taxonomy (mirrors frontend/lib/interestTags.js)
│   │       ├── achievements.js     # Pure badge ladder (9 tiers, 3 metals × 3 levels)
│   │       ├── accountState.js     # Restricted-until auto-lift checks
│   │       ├── articles.js         # Article slug helpers
│   │       ├── age.js              # Age gating from DOB
│   │       ├── anon.js             # Anonymous alias generation
│   │       ├── device.js           # User-agent parsing for session device labels
│   │       ├── links.js            # Custom-link validation (HTTPS only, max 3)
│   │       ├── college.js
│   │       ├── backfill-hashtags.js
│   │       └── backfill-mentions.js
│   │
│   ├── .env                        # All env vars (git-ignored)
│   ├── .env.example                # Template for env setup
│   └── package.json
```

---

## 4. Architecture Overview

### System Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                              │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP/JSON (credentials: include)
                           ▼
┌─────────────────────────────────────────────────────────────┐
│              Next.js Frontend (port 3000)                    │
│  ┌──────────┐  ┌──────────────┐  ┌───────────────────────┐ │
│  │  App     │→ │  api.js      │→ │  Express API          │ │
│  │  Router  │  │  (fetch)     │  │  (port 4000)          │ │
│  └──────────┘  └──────────────┘  └──────────┬────────────┘ │
│                                              │              │
│  Route Groups:                               ▼              │
│    (auth) → login, signup, etc.    ┌──────────────────┐    │
│    app/  → authenticated shell     │   Services       │    │
│    u/    → public profiles         │   (business      │    │
│    c/    → colleges                │    logic)        │    │
│    admin/→ moderation console       └────────┬─────────┘    │
│                                             │              │
│                                    ┌────────▼─────────┐    │
│                                    │   Models         │    │
│                                    │   (Mongoose)     │    │
│                                    └────────┬─────────┘    │
└─────────────────────────────────────────────┼──────────────┘
                                              │
                                              ▼
                                    ┌──────────────────┐
                                    │    MongoDB       │
                                    └──────────────────┘
```

### Frontend Architecture

- **Framework**: Next.js 16 App Router with React 19
- **Rendering**: App pages are client components (`"use client"`) — data loads client-side via `lib/api.js`. A few public routes are server components with metadata/OG (`/author`, `/privacy`, `/terms`, `/docs`), and `app/p/[id]/share-image` + `manifest.js` + `sitemap.js` + `robots.js` are server routes
- **State**: TanStack Query for server state (`lib/hooks/queries.js`, `query-provider.jsx`) — feeds, user, notifications are cached there and patched optimistically (`lib/optimistic.js`). Ephemeral UI stays in local `useState`. No Redux-style global store
- **Cross-tab / cross-component signals**: browser events (`cz:notif-read`, `cz:presence`) + SSE (`lib/hooks/useSSE.js`)
- **Data Fetching**: Direct `fetch` calls via centralized `lib/api.js` object (single source of truth, auto-refresh singles the refresh call)
- **Route Groups**:
  - `(auth)` — Unauthenticated pages (login, signup, forgot-password, reset-password, verify-email, parental-consent)
  - `app/` — Authenticated app shell with auth guard and 3-column layout
  - `u/` — Public profiles (students directory + individual profiles)
  - `c/` — Colleges (directory + `[slug]` with join/leave, active-now strip, moderation)
  - `admin/` — Env-gated admin dashboard

### Backend Architecture

**Pattern**: Layered MVC + Service Layer

```
Routes → Middleware (validate, rate limit, auth) → Controllers → Services → Models → MongoDB
```

| Layer | Responsibility | Key Characteristics |
|-------|---------------|---------------------|
| **Routes** | URL mapping, HTTP methods | Thin — delegate to controllers |
| **Middleware** | Cross-cutting concerns | Zod validation, JWT auth, rate limiting, error handling |
| **Controllers** | Request/response handling | Thin — wrap with `asyncHandler`, delegate to services |
| **Services** | Business logic | All complex operations live here |
| **Models** | Data access & schema | Mongoose schemas with `toSafeObject()` serialization |

---

## 5. Getting Started

### Prerequisites

- [Bun](https://bun.sh/) 1.4.2+ (package manager)
- [Node.js](https://nodejs.org/) (latest LTS)
- [MongoDB](https://www.mongodb.com/) (local or Atlas)
- [Appwrite](https://appwrite.io/) account (for avatar file storage)
- Resend API key (verified sending domain, preferred) or Gmail SMTP app password — **the backend refuses to boot without one**, because OTP verification is mandatory
- Optional: Web Push VAPID keys (`npx web-push generate-vapid-keys`), `OWNER_EMAIL`, `ADMIN_EMAIL` + `ADMIN_PASSKEY`

### Initial Setup

```bash
# Clone the repository
git clone <repo-url>
cd campus-zen
```

### Backend Setup

```bash
cd backend

# Install dependencies
bun install

# Configure environment variables
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secrets, email (Resend or SMTP), Appwrite keys

# Start development server (auto-reload)
bun run dev

# Server starts on http://localhost:4000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
bun install

# Configure environment variables
printf 'NEXT_PUBLIC_API_URL=http://localhost:4000\nNEXT_PUBLIC_VAPID_PUBLIC_KEY=<your VAPID public key>\n' > .env

# Start development server
bun run dev

# App starts on http://localhost:3000
```

### Available Scripts

#### Frontend (`frontend/package.json`)

| Script | Command | Description |
|--------|---------|-------------|
| `dev` | `next dev` | Start dev server with hot reload |
| `build` | `next build` | Production build |
| `start` | `next start` | Start production server |
| `lint` | `biome check` | Lint code |
| `format` | `biome format --write` | Format code |

#### Backend (`backend/package.json`)

| Script | Command | Description |
|--------|---------|-------------|
| `dev` | `node --watch src/server.js` | Start dev server with auto-reload |
| `start` | `node src/server.js` | Start production server |
| `college:report` | `node scripts/college-report.js` | Read-only duplicate-college report (writes JSON to `scripts/out/`) |
| `college:merge` | `node scripts/college-merge.js` | Merge duplicate colleges (dry run by default; `--exact`, `--map=a:b`, `--apply`) |

> Note: `package.json` still lists a `seed` script (`node src/utils/seed.js`), but the seed file no longer exists — the script fails. Database seeding was intentionally removed (commit `6429bda`).

---

## 6. Frontend Deep Dive

### Path Aliases

- `@/*` maps to `frontend/*` (configured in `jsconfig.json`)

### API Client (`frontend/lib/api.js`)

The single source of truth for all API communication. Every endpoint has a corresponding method.

```javascript
import { api } from "@/lib/api";

// Authentication
api.checkUsername(username)
api.signup({ username, email, password, fullName, dob, acceptTerms, guardianName?, guardianEmail?, analytics?, remember? })
api.policy() // Current DPDP policy/terms/privacy versions
api.verifyParentalConsent({ email, otp }) // Guardian approves a minor
api.requestParentalWithdrawal({ email }) / api.verifyParentalWithdrawal({ email, otp })
api.verifyEmail({ email, otp })
api.resendOtp({ email, type }) // type: "verify" | "reset" | "guardian"
api.login({ username, password, remember? })
api.logout()
api.me()
api.refresh()
api.forgotPassword({ email })
api.verifyResetOtp({ email, otp }) // Check reset code without consuming it
api.resetPassword({ email, otp, newPassword })
api.listSessions() / api.revokeSession(id) / api.revokeOtherSessions()

// Users
api.getUser(username)
api.listUsers(params)
api.updateMe(patchData) // fullName, bio, college/course/academicYear, accent, profileTheme/handleStyle (Pro-gated), customLinks (max 3), socials, pinned, isPrivate...
api.updatePrivacy({ isPrivate, showSensitive, replyPolicy, mentionPolicy, profileVisibility })
api.setDobOnce({ dob, guardianName?, guardianEmail? }) // Set date of birth once (13+ gate)
api.recordConsent({ acceptTerms, analytics? }) / api.withdrawConsent({ core? })
api.resendGuardianConsent({ guardianName?, guardianEmail? })
api.getMyAchievements() // Badge ladder + streak + progress to next tier
api.getIncomingRequests(params) / getOutgoingRequests(params)
api.acceptFollowRequest(id) / declineFollowRequest(id)
api.exportData() / deactivateAccount() / reactivateAccount() / deleteAccount(confirm)
api.getUserPosts(username, params)
api.getUserReplies(username, params)
api.getUserLikes(username, params)
api.getUserReposts(username, params)
api.getUserMedia(username, params)
api.uploadAvatar(file)
api.uploadCover(file)
api.followUser(id)
api.unfollowUser(id)
api.getFollowers(id, params)
api.getFollowing(id, params)
api.blockUser(id)
api.unblockUser(id)
api.getBlocks()
api.getSuggestions(params)
api.pinPost(postId)
api.unpinPost()
api.getBookmarks(params)
api.bookmarkPost(id)
api.unbookmarkPost(id)

// Posts
api.createPost(text, media, poll, extra) // media: File|File[] (image/gif/video) + extra {posters, meta, interestTags, isSensitive}; poll {options, expiresAt}
api.createAnonymousPost(text, media, extra) // Anonymous hub: text + images only
api.getAnonymousFeed(params) // Anonymous hub feed
api.createArticle({title, description, body}, media, extra) // Long-form article
api.updateArticle(id, payload) // Update own article
api.getArticle(username, slug) // Get article by author + slug
api.getArticles(params) // List articles
api.lookupArticles(refs) // Batch lookup articles by {username, slug} refs
api.getUserArticles(username, params) // User's articles (kind=article filter)
api.votePoll(id, optionIndex)
api.getPost(id)
api.updatePost(id, text)
api.deletePost(id)
api.getFeed({ cursor, limit }) // Following feed (cursor; legacy {page} honored)
api.getPublicFeed(params) // Discovery feed (per-session randomized)
api.getRankedFeed(params) // "For you" ranked feed (engagement + recency, diversity cap)
api.getHubFeed({ tag, cursor, limit }) // Interest Hub topic feed
api.recordPostView(id) // Record deduped impression
api.getAnalyticsOverview(range) // Author insights (24h/7d)
api.likePost(id)
api.unlikePost(id)
api.repostPost(id)
api.unrepostPost(id)
api.createReply(id, text)
api.getReplies(id, params)

// Search
api.search(params) // q, type: "all" | "users" | "posts" | "colleges"

// Hashtags
api.getTrendingHashtags(params)
api.getPostsByHashtag(tag, params)

// Notifications
api.getNotifications(params)
api.markNotificationRead(id)
api.markAllNotificationsRead()
api.deleteNotification(id)
api.clearReadNotifications()
api.getUnreadCount()

// Direct messages (1:1)
api.listConversations(params)
api.searchChatParticipants({ q, limit })
api.createConversation(participantId)
api.getConversationMessages(conversationId, params)
api.sendMessage(conversationId, text)
api.markConversationRead(conversationId)
api.setConversationTyping(conversationId, isTyping)
api.deleteMessage(messageId)

// Web Push (VAPID)
api.getPushPublicKey()
api.subscribePush(payload)
api.unsubscribePush(endpoint)
api.getPushSubscriptions()

// Reports + Appeals
api.fileReport(payload)
api.getMyReports(params)
api.appealReport(reportId, payload)
api.fileAppeal(payload)
api.getMyAppeals(params)

// Colleges
api.getCollege(slug)
api.listColleges(params)
api.getCollegeMembers(slug, params)
api.getCollegePosts(slug, params)
api.claimCollege(slug) / api.unclaimCollege(slug) // Join / leave my college
api.requestCollege({ name, city?, note? }) // Ask for a college that isn't listed
api.getCollegeMyCaps(slug)
api.getCollegeActiveNow(slug)
api.getCollegeAdmins(slug) / addCollegeAdmin(slug, username) / updateCollegeAdminCaps(slug, userId, caps) / removeCollegeAdmin(slug, userId)
api.kickCollegeMember(slug, userId) / banCollegeMember(slug, userId) / unbanCollegeMember(slug, userId)
api.deleteCollegePost(slug, postId)

// Admin (adminToken cookie, no user-refresh)
api.adminLogin(payload) / adminLogout() / adminMe() / adminStats()
api.adminUsers(params) / adminUser(id)
api.adminRestrictUser(id, durationMinutes, reason) / adminUnrestrictUser(id)
api.adminBanUser(id, reason) / adminUnbanUser(id)
api.adminSetAccountStatus(id, status, reason)
api.adminBroadcasts(params) / adminSendBroadcast(payload)
api.adminReports(params) / adminResolveReport(id, status)
api.adminAppeals(params) / adminReviewAppeal(id, payload)
api.adminVerifications(params) / adminReviewVerification(id, payload) / adminSetVerified(id, isVerified) / adminSetPro(id, isPro)
api.adminHiddenPosts(params) / adminRestorePost(id)
api.adminDeletePost(id)
api.adminSuspendUser(id, reason) / adminUnsuspendUser(id)
api.adminCollegeRequests(params) / adminReviewCollegeRequest(id, { status })

// Verification (blue tick)
api.getVerificationStatus() / api.requestVerification(payload)
```

**Key behaviors**:
- All requests include `credentials: "include"` for cookie-based auth
- Automatic token refresh on 401 — calls `api.refresh()` then retries original request (single-flight; `/api/auth/*` allowlist + `/api/admin/*` never auto-retry user refresh)
- Network failures throw with `.status=0`, `.offline=true`
- Errors thrown with `.status`, `.data`, `.details` properties
- Response format: `{ success, data?, message?, code?, details? }`

### Route Groups & Pages

#### `(auth)` Route Group — Unauthenticated

| Route | Component | Description |
|-------|-----------|-------------|
| `/login` | `login/page.jsx` | Username/password login form |
| `/signup` | `signup/page.jsx` | Signup with DOB + DPDP consent (13+ gate) |
| `/forgot-password` | `forgot-password/page.jsx` | Request password reset OTP |
| `/reset-password` | `reset-password/page.jsx` | Reset password with OTP |
| `/verify-email` | `verify-email/page.jsx` | Email verification (6-digit OTP) |
| `/parental-consent` | `parental-consent/page.jsx` | Guardian approves a minor's account (no child session needed) |

#### `app/` Route Group — Authenticated (Auth Guard)

| Route | Component | Description |
|-------|-----------|-------------|
| `/app` | `app/page.jsx` | Home feed — tabs: Following / For you / Discovery + More: Articles, Anonymous, Hub |
| `/app/anonymous` | `app/anonymous/page.jsx` | Anonymous hub feed (hub-only posts) |
| `/app/analytics` | `app/analytics/page.jsx` | Author post insights (impressions, likes, replies, reposts, bookmarks, top posts) |
| `/app/create` | `create/page.jsx` | Create new post (500 chars + media[] + poll, or article/anonymous variants) |
| `/app/edit/[id]` | `app/edit/[id]/page.jsx` | Edit own post or article |
| `/app/a/[username]/[slug]` | `app/a/[username]/[slug]/page.jsx` | Article view by author + slug |
| `/app/messages` | `app/messages/page.jsx` | Direct messages (1:1, realtime via SSE) |
| `/app/hub` | `app/hub/page.jsx` | Interest Hub topic feed |
| `/app/consent` | `app/consent/page.jsx` | DPDP consent record page (age gate + guardian for minors) |
| `/app/notifications` | `notifications/page.jsx` | Notifications list with mark-read (SSE live) |
| `/app/search` | `search/page.jsx` | Search users + posts + colleges |
| `/app/bookmarks` | `bookmarks/page.jsx` | Saved posts |
| `/app/tag/[tag]` | `app/tag/[tag]/page.jsx` | Posts by hashtag (route `/app/tag/[tag]`) |
| `/app/menu` | `menu/page.jsx` | Settings index (+ `menu/[section]/` sub-pages: account, appearance, notifications, content, privacy, people, safety, security, data) |
| `/app/profile` | `profile/page.jsx` | Own profile page |
| `/app/profile/[username]` | `profile/[username]/page.jsx` | Own profile by username |
| `/app/p/[id]` | `app/p/[id]/page.jsx` | Single post view with replies (share-image OG route alongside) |
| `/app/verified` | `app/verified/page.jsx` | Verification status + request blue tick |

#### `admin/` — Admin (env-gated)

| Route | Description |
|-------|-------------|
| `/admin` | Moderation console (robots noindex): overview, users (search/filter/restrict/ban/status), reports, appeals, verifications (incl. Pro grant + hidden-post restore), broadcasts — sectioned in `components/admin/` |

#### `c/` Route Group — Colleges

| Route | Description |
|-------|-------------|
| `/c` | Colleges directory (searchable) |
| `/c/[slug]` | College page (info, members, posts) — self-service join/leave, "Active now" presence strip, delegated moderation tools for college admins (owner manages caps) |

#### `u/` Route Group — Public (Guest Access)

| Route | Component | Description |
|-------|-----------|-------------|
| `/u` | `u/page.jsx` | Students directory (guest blur after 20) |
| `/u/[username]` | `u/[username]/page.jsx` | Public profile page |

#### Static Pages

| Route | Description |
|-------|-------------|
| `/` | Landing/marketing page |
| `/docs` | Developer docs viewer (`app/docs/page.jsx` + `DocsRedirect.jsx`) |
| `/author` | Author/founder page (server component, JSON-LD) |
| `/privacy` | Privacy notice (DPDP-aligned) |
| `/terms` | Terms of service |

### Key Components

#### Layout Components

| Component | Purpose |
|-----------|---------|
| `LeftNav.jsx` | Left sidebar navigation (desktop) |
| `BottomNav.jsx` | Bottom navigation bar (mobile) |
| `RightMinimal.jsx` | Right sidebar — minimal (trends/CTA) |

#### Feature Components

| Component | Purpose |
|-----------|---------|
| `PostCard.jsx` | Renders a single post with all interactions |
| `PostComposer.jsx` | Text + media[] + poll composer (with MentionAutocomplete) |
| `PostMedia.jsx` / `VideoPlayer.jsx` / `CzImage.jsx` / `ImageLightbox.jsx` | Media rendering + lightbox |
| `PollBlock.jsx` | Poll voting UI |
| `ReplyComposer.jsx` | Reply input (with MentionAutocomplete) |
| `RichText.jsx` + `Markdown.jsx` + `MentionAutocomplete.jsx` | Hashtag/mention rendering + markdown body + autocomplete |
| `ProfileHeader.jsx` | Profile banner with avatar, badges (owner/pro/verified), stats, edit button |
| `BadgesTab.jsx` + `ui/achievement-badge.jsx` + `ui/streak-flame.jsx` | Achievement ladder, streaks, badge assets |
| `ProfileMedia.jsx` / `ProfileTabsContent.jsx` / `PinnedSection.jsx` / `ProfileStyle.jsx` | Profile tabs + pinned + cosmetic themes/handles |
| `PrivateProfile.jsx` | Private-account placeholder + request button |
| `EditProfileModal.jsx` | Modal for editing profile fields (incl. custom links) |
| `FollowModal.jsx` / `FollowRequests.jsx` | Follow confirm + incoming/outgoing requests |
| `PrivacySettings.jsx` / `AccountData.jsx` / `AccountDetails.jsx` / `ContentSettings.jsx` / `DevicesSettings.jsx` | Privacy, sensitive/18+ content, account standing, export/deactivate/delete, per-device sessions |
| `AccountSuspended.jsx` / `AccountBanned.jsx` | Suspension/ban explanation screens (auth shell gates) |
| `ReportDialog.jsx` / `SafetyReports.jsx` | Report + my reports/appeals |
| `ShareDialog.jsx` | Share post/profile/article (text + OG) |
| `ArticleComposer.jsx` / `ArticleEditor.jsx` / `ArticleMentionCard.jsx` | Long-form article composer/editor/mentions |
| `AnonymousComposer.jsx` | Anonymous hub composer (text + images) |
| `InterestTagChips.jsx` / `InterestTagPickerModal.jsx` | Interest Hub tags (pick + render) |
| `PushRegistrar.jsx` / `PushSettings.jsx` / `PushEnableBanner.jsx` | Web Push registration + settings |
| `BlockedProfile.jsx` | Blocked user placeholder |
| `UserCard.jsx` | Compact user card for lists |
| `EmptyState.jsx` | Reusable empty state with icon + action |
| `VerifyBanner.jsx` / `OfflineBanner.jsx` | Email verification / offline banners |
| `AnimatedNumber.jsx` | Number with pop-in animation |

#### Auth Components

| Component | Purpose |
|-----------|---------|
| `AuthShell.jsx` | Shared auth page wrapper |
| `GuestGuard.jsx` | Guest vs auth gating |
| `OtpInput.jsx` | 6-digit OTP input with auto-advance |
| `PasswordStrength.jsx` | Password strength indicator |

### State Management Approach

No Redux-style global store. Two layers:

1. **TanStack Query** (`lib/hooks/queries.js`, provider in `components/providers/query-provider.jsx`) owns server state: current user, feeds (infinite queries with the cursor protocol), notifications, right-rail suggestions/trending. Optimistic patches live in `lib/optimistic.js` (`patchPostEverywhere`, `patchUserEverywhere`) and are applied through `queryClient.setQueryData`.
2. **Local React state** for ephemeral UI (modals, composer text, tabs).

```javascript
// Feed pattern: shared cursor fetcher used by queries.js and the BottomNav prefetcher
export const feedPage = (tab = "discovery") => ({ pageParam }) => {
  const params = pageParam?.cursor != null ? { cursor: pageParam.cursor }
    : pageParam?.page != null ? { page: pageParam.page } : {};
  return tab === "following" ? api.getFeed(params) : api.getPublicFeed(params);
};
```

Cross-page communication uses browser events:
```javascript
// Signal notification read to other components
window.dispatchEvent(new Event("cz:notif-read"));
// Presence snapshot for the college "Active now" strip (fed by SSE `presence`)
window.dispatchEvent(new CustomEvent("cz:presence", { detail: data }));
```

---

## 7. Backend Deep Dive

### Entry Point (`server.js`)

1. Loads environment variables (`config/env.js`)
2. Connects to MongoDB (`config/db.js`)
3. Initializes Express app (`app.js`)
4. Starts HTTP server on `PORT` (default 4000)
5. Registers graceful shutdown handlers (SIGINT/SIGTERM)

### Express App Setup (`app.js`)

The app is configured with these middleware layers (in order):

```
1. trust proxy 1        — Secure cookies behind nginx/Vercel
2. helmet()             — Security headers (strict JSON-only CSP; API never renders documents)
3. cors()               — CORS (origin: FRONTEND_URL, credentials, 1-day preflight cache)
4. hpp()                — HTTP parameter pollution prevention
5. compression()        — Gzip (skips text/event-stream so SSE isn't buffered)
6. express.json()       — 1mb on /api/posts/articles, otherwise 10kb
7. express.urlencoded() — 10kb
8. cookieParser()       — Cookie parsing
9. mongoSanitize()      — NoSQL injection prevention
10. /health, /api/health — Fast health checks (no DB hit)
11. Routes              — /api/auth … /api/conversations (/api/admin behind requireTrustedOrigin)
12. notFound handler    — 404 JSON response
13. errorHandler        — Central error handler
```

### Middleware Stack

#### Auth Middleware (`middleware/auth.js`)

| Export | Description |
|--------|-------------|
| `protect` | Requires valid JWT access token — returns 401 if missing/invalid (suspended/banned accounts rejected except where noted) |
| `optionalAuth` | Attaches user if token valid, continues regardless |
| `protectAllowSuspended` | Like `protect`, but suspended accounts may still read their own record (app shell needs it to explain the suspension; all writes stay behind `protect`) |
| `protectSSE` | SSE auth via cookie / `?token=` / Bearer (with `Last-Event-ID` replay) |

Admin: `middleware/adminAuth.js` `requireAdmin` (env `ADMIN_EMAIL` + `ADMIN_PASSKEY`, `adminToken` cookie).
Admin writes also pass `middleware/originGuard.js` `requireTrustedOrigin` — the cookie-authenticated admin API rejects cross-origin browser requests (CSRF defense for cookie auth).
College moderation: `middleware/collegeAuth.js` — `requireOwner` (platform owner only, e.g. grant/revoke college admin roles) and `requireCollegeCap(cap)` (owner or a delegated `CollegeAdmin` with `kick` / `ban` / `moderatePosts` for that college; re-checked from the DB on every request).

#### Validation Middleware (`middleware/validate.js`)

Uses Zod schemas to validate request body/query/params:

```javascript
const validate = (schema, source = "body") => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) return next(new AppError("Validation failed", 400, "VALIDATION_ERROR", result.error.issues));
  req[source] = result.data;
  next();
};
```

#### Rate Limiting (`middleware/rateLimiter.js`)

Different limits per route group (all return `{ success:false, code:"RATE_LIMITED" }`):

| Endpoint Group | Limit |
|---------------|-------|
| Signup | 5/hour |
| Login | 10/minute |
| Verify / reset OTP | 10/minute |
| Forgot/Reset password | 5/hour |
| Resend OTP | 3/10 minutes |
| Sessions list/revoke | 60/minute |
| Feed | 60/minute |
| Post create | 30/hour |
| Interactions (like/reply/vote/view/bookmark) | 60/minute |
| Follow / unfollow | 30/minute |
| Block / unblock | 20/minute |
| Avatar/cover upload | 20/hour |
| DOB set | 10/hour |
| Chat (DMs) | 120/minute |
| College reads / moderation | 60 / 30 per minute |
| Reports | 20/hour |
| Admin login | 10/15 minutes |
| General `/users/me/*` | 60/minute |

#### Upload Middleware (`middleware/upload.js`)

Multer (memory → Appwrite), with `requireDeclaredUploadSize` pre-checks (rejects oversized declared uploads before parsing):
- Avatar/cover: 5MB, JPEG/PNG/WebP (`avatarUpload`, `MAX_AVATAR_UPLOAD_BYTES`)
- Post media: `postMediaFields` — images, GIFs, short video + `posters[]` + `mediaMeta[]` (width/height/duration) (`MAX_POST_UPLOAD_BYTES`)

### Services Layer

Services contain all business logic. Controllers are thin wrappers.

#### Auth Service (`services/authService.js`)

| Method | Description |
|--------|-------------|
| `signup(data)` | Create user (DOB + DPDP consent; 13–17 requires guardian email, under-13 rejected), send OTP email. If email fails, delete user (fail-closed) |
| `login(username, password)` | Verify credentials, set HTTP-only cookies, open a per-device `Session` |
| `logout(userId)` | Destroy the current session, clear cookies |
| `refresh(tokens)` | Rotate the refresh token **of that session only** (sid claim); reuse of a rotated token = theft → session invalidated |
| `verifyEmail(email, otp)` | Verify OTP, mark email as verified, issue session |
| `resendOtp(email, type)` | Throttle 30s, one active code per email+purpose, send new OTP (`verify` / `reset` / `guardian`) |
| `forgotPassword(email)` | Generate OTP, send reset email |
| `verifyResetOtp(email, otp)` | Check reset OTP without consuming it |
| `resetPassword(email, otp, newPassword)` | Verify OTP, update password, revoke ALL sessions |
| `checkUsername(username)` | Check availability |
| `sessions` (sessionService) | Per-device list / revoke one / revoke others; TTL-indexed; `sid` in the refresh-token JWT |

#### Post Service (`services/postService.js`)

| Method | Description |
|--------|-------------|
| `createPost(userId, content)` | Create post: 500 chars + `media[]` (image/gif/video, poll mutually exclusive with media) or `poll {options 2-4, expiresAt}`; 1–3 `interestTags` route it to the Hub |
| `feed(userId, {page, limit})` / `feedCursor(userId, {cursor, seed, limit, latest})` | Following feed (cursor pagination; legacy offset kept for mobile) |
| `publicFeed(...)` / `publicFeedCursor(...)` | "For you"-style randomized discovery, per browsing session (seeded cursor) |
| `rankedFeed(...)` / `rankedFeedCursor(...)` | Ranked "For you" feed — engagement + recency score, diversity cap |
| `hubFeed(tag, {cursor, limit})` | Interest Hub topic feed (chronological, keyset cursor) |
| `getPost(postId, userId)` | Single post with like/reply status |
| `updatePost(userId, postId, content)` | Edit own post (text only) |
| `deletePost(userId, postId)` | Delete own post |
| `toggleLike(userId, postId)` | Like/unlike (idempotent POST/DELETE — partial unique index) |
| `toggleRepost(userId, postId)` | Repost/unrepost (idempotent) |
| `createReply(userId, postId, content)` | Reply to a post |
| `getReplies(postId, cursor, limit)` | Paginated replies for a post |
| `votePoll` / `buildPoll` | Single-choice, changeable vote; counts denormalized on `Post.poll` |

#### Articles (`kind: "article"`)

Long-form posts (up to 50k char body) with `title`, `description`, `body`, `slug`, optional media. Endpoints: `POST /api/posts/articles`, `GET /api/posts/articles`, `POST /api/posts/articles/lookup`, `GET /api/posts/articles/:username/:slug`, `PATCH /api/posts/articles/:id`. Slug is unique per author. Articles appear in the articles list and article-by-slug pages, not in the regular feed.

#### Anonymous posts (`isAnonymous`)

Hub-only posts (text + images only, no polls, no video) visible only in the anonymous feed (`GET /api/posts/anonymous/feed`). Real author is stored for moderation but masked in API output (`anonAlias`). Never appear in profiles, feeds, or search.

#### Post views (`POST /api/posts/:id/view`)

Auth-only deduped impression tracking. One `PostView` document per viewer per post per UTC day (unique index prevents double-counting). `viewCount` on `Post` is the denormalized all-time total. Drives the analytics overview and post view counters.

#### Verification (blue tick)

Merit-based verification: users with 50+ posts or 100+ followers can request verification via `POST /api/verifications/request`. Admin reviews from `/admin/verifications` (`approved`/`rejected`). Approved users get `isVerified = true` on their `User` record. 7-day cooldown after rejection before re-appeal.

#### Ranked feed ("For you", `GET /api/posts/ranked`)

Engagement + recency scoring with a diversity cap, cursor-paginated. The random "session" ordering for the plain discovery feed is seeded per browsing session (`utils/feedOrder.js` — FNV-1a rank shuffles, opaque `{seed, start, lastId}` cursors, memoized ~10 min); ranked ordering uses a score over likes/replies/reposts/views vs. post age. Both degrade to legacy `?page=` offset pagination for the mobile app.

#### Direct messages (`/api/conversations/*`)

1:1 conversations only (exactly two participants, `participantKey` unique pair index). Realtime fan-out over SSE (`chat:message`, `chat:typing`, `chat:read`) — no WebSocket infrastructure. Messages are soft-deletable (`deletedAt`), read state per-recipient (`readAt` + `unreadCounts` map on Conversation). Blocking either side prevents new messages. Typing indicators are ephemeral (client re-emits every few seconds while composing).

#### College presence ("Active now")

`services/presenceService.js` derives who is online in a college from open SSE streams (own college members only) with a 45s grace window after the last tab closes — no heartbeat or extra infra. The college page renders the strip from `GET /api/colleges/:slug/active-now` and refreshes it from SSE `presence` events. Private accounts count toward the total but never appear as avatar bubbles.

#### Achievements & streaks

`achievementService` computes a 9-tier ladder (bronze/silver/gold × I/II/III) from posts, likes, follower quality and profile completeness; `User.achievementTier` stores the highest unlocked tier denormalized so feeds can render badges without recomputing. Daily streaks count consecutive UTC days with ≥1 post/article (`streakCount`, `longestStreak`, `lastStreakDate`). Unlocks fire a `badge_unlock` notification. Anti-gaming: only followers active in the last 30 days count toward tier thresholds.

#### DPDP consent & age gate

Signup requires `dob` (13+; under-13 rejected; 13–17 additionally requires `guardianName` + `guardianEmail` and a guardian-approved consent before the account can be used) and `acceptTerms: true`. `User.consent` holds the current consent state (terms/privacy versions, analytics opt-in, ip/userAgent); `ConsentRecord` is the append-only history. DOB can be set exactly once via `POST /api/users/me/dob` (18+ unlocks `showSensitive`). Policy versions are centralized in `config/policy.js`; bumping them re-prompts users. Guardians approve/withdraw at `/(auth)/parental-consent` (`/api/auth/parental-consent/*`).

#### Admin operations

`/api/admin/*` (env `ADMIN_EMAIL` + `ADMIN_PASSKEY`, `adminToken` cookie, `requireTrustedOrigin`): platform stats, user search/filter (`status=good|restricted|suspended|banned|verified|deactivated`, sortable), per-user detail, **restrict** (timed read-only, `restrictedUntil` auto-lifts — see `utils/accountState.js`), **ban/unban**, **account standing** (`ACCOUNT_STATUSES`), **broadcasts** (all or up to 500 selected users; in-app `admin_broadcast` notifications + optional Web Push; audit trail in `AdminBroadcast`), **hidden posts** (auto-quarantine review + restore), suspend/unsuspend, blue-tick grant/revoke, **Pro grant/revoke** (cosmetic perks only).

#### College moderation

College pages have their own moderation layer separate from `/admin`: the platform owner grants scoped caps (`kick`, `ban`, `moderatePosts`) to joined users via `CollegeAdmin` docs (DB re-checked per request — no caps in the JWT). Colleges also self-manage membership: `POST/DELETE /api/colleges/:slug/claim` (join/leave).

Membership is **canonical**: a college is only ever set from a `College` slug picked in the directory (`CollegePicker`), never from typed free text. `PATCH /api/users/me` takes `collegeSlug` and copies the display name from the doc (a bare `college` write returns `COLLEGE_PICKER_REQUIRED`; an unknown slug returns `COLLEGE_NOT_FOUND`), and signup requires a valid `collegeSlug`. `collegeService.resolveCollege(slug)` follows `College.aliases`, so legacy URLs and old stored slugs still resolve after a merge, and `/c/<alias>` redirects to the canonical page. The only way a new `College` doc is created is an admin approving a `POST /api/colleges/requests` entry; `ensureCollege` is otherwise confined to backfill/migration. Duplicate cleanup: `bun run college:report` (read-only) then `bun run college:merge` (`--exact` for identical names, `--map=alias:canonical` for owner-approved pairs, `--apply` to write).

#### Other Services

| Service | Responsibility |
|---------|---------------|
| `userService.js` + `privacyService.js` | Profile CRUD, avatar/cover upload, stats, bookmarks, pinning, suggestions, privacy, export/deactivate/delete |
| `followService.js` | Follow/unfollow + private-account follow requests, follower/following lists, count updates |
| `blockService.js` | Block/unblock, mutual hide, auto-unfollow |
| `notificationService.js` + `pushService.js` | In-app notifications + Web Push (VAPID subscribe/unsubscribe/send) |
| `chatService.js` | 1:1 DMs — conversations, messages, read receipts, typing indicators, unread counts (SSE fan-out via `pushChatMessage`/`pushChatRead`/`pushChatTyping`) |
| `presenceService.js` | College "Active now" snapshot derived from live SSE connections (45s grace window) |
| `sessionService.js` | Per-device sessions — issue/rotate/revoke, theft detection, `Session` model |
| `otpService.js` | Shared OTP create/send/persist (one active code per email+purpose, rollback on delivery failure) |
| `achievementService.js` | Achievement-ladder + streak computation (anti-gaming: only followers active in 30d count) |
| `collegeService.js` + `collegeAdminService.js` | College CRUD, membership (join/leave), members/posts, moderation caps (kick/ban/moderatePosts), active-now |
| `reportService.js` | Report users/posts + appeals queue + auto-quarantine past report threshold |
| `searchService.js` | Full-text search across users, posts, colleges |
| `adminService.js` | Admin console: stats, user search/detail, restrict/ban/status, broadcasts, hidden-posts queue |
| `analyticsService.js` | Author-only post insights: impressions (PostView), likes, replies, reposts, bookmarks over 24h/7d + top posts |
| `verificationService.js` | Blue-tick verification: eligibility (50+ posts or 100+ followers), request submission, status, cooldown |
| `hashtags` (utils + hashtagController) | Hashtag extraction, trending, posts by hashtag — no `hashtagService` module exists |

### Utility Modules

| Module | Purpose |
|--------|---------|
| `AppError.js` | Custom error class with `statusCode`, `code`, `details`, `isOperational` |
| `asyncHandler.js` | Wraps async route handlers to catch errors |
| `cookies.js` | Set/clear auth cookies with proper flags |
| `email.js` | Nodemailer transport, send OTP/welcome/reset emails |
| `jwt.js` | Sign/verify access and refresh tokens |
| `otp.js` | Generate crypto-secure OTP, hash/verify with bcrypt |

### Error Handling

**Format**: Consistent JSON error responses

```json
{
  "success": false,
  "message": "Human-readable error",
  "code": "ERROR_CODE",
  "details": [{ "path": "field", "message": "error detail" }]
}
```

**Error sources handled**:
- Mongoose validation errors → 400
- Mongoose duplicate key → 409
- JWT expired/invalid → 401
- Multer file errors → 400/413
- Zod validation → 400
- Custom AppError → varies
- Unknown errors → 500

---

## 8. API Reference

### Base URL

```
http://localhost:4000/api
```

### Response Format

**Success**:
```json
{ "success": true, "data": { ... } }
```

**Error**:
```json
{ "success": false, "message": "...", "code": "...", "details": [...] }
```

### Auth Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/auth/check-username` | No | Check username availability |
| `GET` | `/auth/policy` | No | Current DPDP policy/terms/privacy versions |
| `POST` | `/auth/signup` | No | Create account (dob + consent; 13–17 requires guardian), send OTP |
| `POST` | `/auth/parental-consent/verify` | No | Guardian approves a minor's account |
| `POST` | `/auth/parental-consent/withdraw/request` | No | Request guardian-consent withdrawal |
| `POST` | `/auth/parental-consent/withdraw/verify` | No | Confirm guardian-consent withdrawal |
| `POST` | `/auth/verify-email` | No | Verify email with OTP |
| `POST` | `/auth/resend-otp` | No | Resend OTP (`verify`/`reset`/`guardian`; 30s throttle) |
| `POST` | `/auth/login` | No | Login, set cookies |
| `POST` | `/auth/logout` | Yes | Logout, clear cookies |
| `GET` | `/auth/me` | Yes* | Get current user (* suspended accounts can read their own record) |
| `POST` | `/auth/refresh` | Cookie | Rotate tokens (per-device session) |
| `GET` | `/auth/sessions` | Yes | List signed-in devices |
| `DELETE` | `/auth/sessions/:id` | Yes | Revoke one device |
| `DELETE` | `/auth/sessions` | Yes | Revoke all other devices |
| `POST` | `/auth/forgot-password` | No | Request password reset |
| `POST` | `/auth/verify-reset-otp` | No | Check reset OTP without consuming it |
| `POST` | `/auth/reset-password` | No | Reset password with OTP (revokes all sessions) |

### User Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/users/` | Optional | List users (directory, guest blur) |
| `GET` | `/users/:username` | Optional | Get user profile |
| `PATCH` | `/users/me` | Yes | Update own profile (partial; also `PUT` alias) — incl. `customLinks` (max 3 HTTPS), `profileTheme`/`handleStyle` (Pro values gated server-side), socials |
| `POST` | `/users/me/dob` | Yes | Set date of birth once (13+ gate; 18+ unlocks sensitive content; never editable) |
| `POST` | `/users/me/consent` | Yes | Record DPDP consent (`acceptTerms`, optional `analytics`) |
| `POST` | `/users/me/consent/withdraw` | Yes | Withdraw consent (append-only ledger entry) |
| `POST` | `/users/me/guardian-consent/resend` | Yes | Resend guardian-consent email |
| `GET` | `/users/me/achievements` | Yes | My achievement ladder + streak + progress |
| `PATCH` | `/users/me/privacy` | Yes | Privacy settings (private account, reply/mention policy, per-field visibility, showSensitive) |
| `GET` | `/users/me/follow-requests/incoming\|outgoing` | Yes | Follow requests |
| `POST` | `/users/me/follow-requests/:id/accept\|decline` | Yes | Accept / decline |
| `GET` | `/users/me/export` | Yes | Data export |
| `POST` | `/users/me/deactivate\|reactivate` | Yes | Deactivate / reactivate |
| `DELETE` | `/users/me` | Yes | Delete account |
| `POST` | `/users/:id/follow` | Yes | Follow user (or request if private) |
| `DELETE` | `/users/:id/follow` | Yes | Unfollow user |
| `GET` | `/users/:id/followers` | Optional | List followers |
| `GET` | `/users/:id/following` | Optional | List following |
| `POST` | `/users/:id/block` | Yes | Block user |
| `DELETE` | `/users/:id/block` | Yes | Unblock user |
| `GET` | `/users/me/blocks` | Yes | List blocked users |
| `POST` | `/users/me/avatar` | Yes | Upload avatar (multipart, 5MB, jpg/png/webp) |
| `POST` | `/users/me/cover` | Yes | Upload cover image (multipart) |
| `POST` | `/users/me/pin` | Yes | Pin a post to profile |
| `DELETE` | `/users/me/pin` | Yes | Unpin pinned post |
| `GET` | `/users/me/suggestions` | Yes | Get suggested users to follow |
| `GET` | `/users/me/bookmarks` | Yes | Get bookmarked posts |
| `GET` | `/users/:username/posts` | Optional | User's posts |
| `GET` | `/users/:username/replies` | Optional | User's replies |
| `GET` | `/users/:username/likes` | Optional | User's liked posts |
| `GET` | `/users/:username/reposts` | Optional | User's reposts |
| `GET` | `/users/:username/media` | Optional | User's media posts |

### Post Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/posts/` | Yes | Create post (text + `media[]` image/gif/video or `poll {options, expiresAt}` + optional 1-3 `interestTags`; untagged posts stay out of the hub) |
| `POST` | `/posts/anonymous` | Yes | Create anonymous hub post (text + images only, never in profiles/feeds/search) |
| `GET` | `/posts/anonymous/feed` | Yes | Anonymous hub feed (cursor-paginated) |
| `POST` | `/posts/articles` | Yes | Create article (long-form: title/description/body up to 50k chars, optional media) |
| `GET` | `/posts/articles` | Optional | List articles (paginated) |
| `POST` | `/posts/articles/lookup` | Optional | Batch lookup articles by `{username, slug}` refs (max 10) |
| `GET` | `/posts/articles/:username/:slug` | Optional | Get single article by author slug |
| `PATCH` | `/posts/articles/:id` | Yes | Update own article |
| `GET` | `/posts/?author=&likedBy=&repostedBy=&kind=` | Optional | List posts by filter (`kind=post\|article`) |
| `GET` | `/posts/feed` | Yes | Following feed — `?cursor=` for cursor paging, `?latest=1` for the new-posts peek (legacy `?page=` still honored for mobile) |
| `GET` | `/posts/ranked` | Optional | "For you" ranked feed — engagement + recency score, diversity cap (`?cursor=`, `?latest=1`; legacy `?page=` still honored) |
| `GET` | `/posts/public` | No | Discovery feed — per-user randomized per session via seeded cursor (`?cursor=`, `?latest=1`; legacy `?page=` still honored) |
| `GET` | `/posts/hub?tag=` | No | Interest Hub topic feed (coding/design/cybersecurity/devops/drawing/business) — keyset `?cursor=`, chronological |
| `GET` | `/posts/analytics/overview?range=` | Yes | Author-only insights: impressions/likes/replies/reposts/bookmarks over 24h/7d + top posts |
| `GET` | `/posts/:id` | Optional | Get single post |
| `PATCH` | `/posts/:id` | Yes | Edit own post |
| `DELETE` | `/posts/:id` | Yes | Delete own post |
| `POST` | `/posts/:id/like` | Yes | Like post |
| `DELETE` | `/posts/:id/like` | Yes | Unlike post |
| `POST` | `/posts/:id/repost` | Yes | Repost |
| `DELETE` | `/posts/:id/repost` | Yes | Remove repost |
| `POST` | `/posts/:id/bookmark` | Yes | Bookmark post |
| `DELETE` | `/posts/:id/bookmark` | Yes | Remove bookmark |
| `POST` | `/posts/:id/view` | Yes | Record deduped impression (one per viewer per UTC day) |
| `POST` | `/posts/:id/vote` | Yes | Vote in poll (`{ optionIndex }`) |
| `POST` | `/posts/:id/replies` | Yes | Create reply |
| `GET` | `/posts/:id/replies` | Optional | Get replies |

### Search Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/search/?q=&type=` | Optional | Search (`type=all\|users\|posts\|colleges`) |

### Conversation Endpoints (Direct Messages)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/conversations/participants?q=` | Yes | Search users to start a DM with (min 2 chars) |
| `GET` | `/conversations/` | Yes | List my conversations (last message + unread counts) |
| `POST` | `/conversations/` | Yes | Create/open a 1:1 conversation (`{ participantId }`) |
| `GET` | `/conversations/:id/messages` | Yes | List messages (`?page=&limit=`, newest first) |
| `POST` | `/conversations/:id/messages` | Yes | Send message (`{ text }`, max 2000 chars) |
| `PATCH` | `/conversations/:id/read` | Yes | Mark conversation read |
| `POST` | `/conversations/:id/typing` | Yes | Typing indicator (`{ isTyping }`; ephemeral, broadcast via SSE) |
| `DELETE` | `/conversations/messages/:messageId` | Yes | Soft-delete a message (sender only) |

### Notification Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/notifications/` | Yes | List notifications (paginated) |
| `PATCH` | `/notifications/:id/read` | Yes | Mark single notification read |
| `PATCH` | `/notifications/read-all` | Yes | Mark all notifications read |
| `DELETE` | `/notifications/clear-read` | Yes | Clear read notifications |
| `DELETE` | `/notifications/:id` | Yes | Delete notification |
| `GET` | `/notifications/unread-count` | Yes | Get unread count |

### Push Endpoints (Web Push / VAPID)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/push/public-key` | No | VAPID public key |
| `POST` | `/push/subscribe` | Yes | Subscribe device |
| `DELETE` | `/push/unsubscribe` | Yes | Unsubscribe device (body: `{ endpoint }`; also `DELETE /push/subscriptions` with `?endpoint=`) |
| `GET` | `/push/subscriptions` | Yes | List subscriptions |

### Report Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/reports/` | Yes | Report a user or post |
| `GET` | `/reports/me` | Yes | My reports |
| `POST` | `/reports/:id/appeal` | Yes | Appeal a report |
| `POST` | `/reports/appeals` | Yes | File appeal |
| `GET` | `/reports/appeals/me` | Yes | My appeals |

### Verification Endpoints (blue tick)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/verifications/me` | Yes | My verification status + eligibility (50+ posts or 100+ followers) |
| `POST` | `/verifications/request` | Yes | Submit a verification request (message optional, max 500 chars) |

### Admin Endpoints (env-gated `ADMIN_EMAIL` + `ADMIN_PASSKEY`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/admin/login` | No | Admin login (sets `adminToken`; 10 per 15 min) |
| `POST` | `/admin/logout` | Admin | Admin logout |
| `GET` | `/admin/me` | Admin | Current admin |
| `GET` | `/admin/stats` | Admin | Platform stats |
| `GET` | `/admin/users?q=&status=&sort=` | Admin | Search/filter users (`good`/`restricted`/`suspended`/`banned`/`verified`/`unverified`/`deactivated`) |
| `GET` | `/admin/users/:id` | Admin | User detail |
| `POST` | `/admin/users/:id/restrict` | Admin | Timed read-only restriction (`{ durationMinutes, reason? }`) |
| `POST` | `/admin/users/:id/unrestrict` | Admin | Lift restriction |
| `POST` | `/admin/users/:id/ban` | Admin | Permanent ban (`{ reason? }`) |
| `POST` | `/admin/users/:id/unban` | Admin | Unban |
| `PATCH` | `/admin/users/:id/status` | Admin | Set account standing (`good`/`limited`/`restricted`/`suspended`/`banned`) + `reason` |
| `GET` | `/admin/broadcasts` | Admin | List broadcast history |
| `POST` | `/admin/broadcasts` | Admin | Send broadcast (`{ title, body, audience: "all"\|"selected", userIds? }`) — in-app + Web Push |
| `GET` | `/admin/reports?status=` | Admin | Reports queue |
| `PATCH` | `/admin/reports/:id` | Admin | Resolve (`dismissed\|actioned`) |
| `GET` | `/admin/appeals` | Admin | Appeals queue |
| `PATCH` | `/admin/appeals/:id` | Admin | Review (`upheld\|rejected`) |
| `DELETE` | `/admin/posts/:id` | Admin | Delete post |
| `GET` | `/admin/hidden` | Admin | Auto-hidden (quarantine) posts queue |
| `POST` | `/admin/posts/:id/restore` | Admin | Restore a quarantined post |
| `PATCH` | `/admin/users/:id/suspend\|unsuspend` | Admin | Suspend / unsuspend |
| `PATCH` | `/admin/users/:id/verified` | Admin | Set/revoke blue tick |
| `PATCH` | `/admin/users/:id/pro` | Admin | Set/revoke Pro (cosmetic perks) |
| `GET` | `/admin/verifications?status=` | Admin | Verification requests queue |
| `PATCH` | `/admin/verifications/:id` | Admin | Review verification (`approved\|rejected`) |

Admin routes are also guarded by `requireTrustedOrigin` (see Middleware) since the `adminToken` cookie carries no CSRF token.

### College Request Endpoints (admin)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/admin/college-requests?status=` | Admin | Missing-college queue (`pending`/`approved`/`rejected`/`all`) |
| `PATCH` | `/admin/college-requests/:id` | Admin | Approve (creates the college) or reject (`{ status, note? }`) |

### Hashtag Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/hashtags/trending` | Yes | Get trending hashtags |
| `GET` | `/hashtags/:tag/posts` | Optional | Get posts by hashtag |

### College Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/colleges/` | Optional | List/search colleges |
| `GET` | `/colleges/:slug` | Optional | Get college info |
| `GET` | `/colleges/:slug/members` | Optional | Get college members |
| `GET` | `/colleges/:slug/posts` | Optional | Get college posts |
| `GET` | `/colleges/:slug/active-now` | Optional | Live "online now" presence snapshot |
| `GET` | `/colleges/:slug/my-caps` | Optional | Viewer's moderation caps for this college |
| `POST` | `/colleges/:slug/claim` | Yes | Join my college |
| `DELETE` | `/colleges/:slug/claim` | Yes | Leave my college |
| `POST` | `/colleges/requests` | Yes | Request a college that isn't listed (admin-reviewed; never creates one directly) |
| `GET` | `/colleges/:slug/admins` | Owner | List college admins |
| `POST` | `/colleges/:slug/admins` | Owner | Grant college admin (`{ username }`) |
| `PATCH` | `/colleges/:slug/admins/:userId` | Owner | Set caps (`{ kick?, ban?, moderatePosts? }`) |
| `DELETE` | `/colleges/:slug/admins/:userId` | Owner | Revoke college admin |
| `DELETE` | `/colleges/:slug/members/:userId` | Cap `kick` | Remove member from college |
| `POST` | `/colleges/:slug/members/:userId/ban` | Cap `ban` | Ban member from college |
| `DELETE` | `/colleges/:slug/members/:userId/ban` | Cap `ban` | Unban member from college |
| `DELETE` | `/colleges/:slug/posts/:postId` | Cap `moderatePosts` | Delete a post by a college member |

### Realtime (SSE)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/events` (+ alias `/events/events`) | Yes (cookie/`?token`/Bearer) | SSE (`connected`, `notification`, `unread-count`, `post:update`, `follow:update`, `presence`, `chat:message` / `chat:typing` / `chat:read`, heartbeat 25s, replay 100/user) |

### Health Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Basic health check |
| `GET` | `/api/health` | API health check |

---

## 9. Authentication & Security

### Auth Flow

```
+----------+   +-----------+   +----------+   +----------+
|  Signup  |-->|  OTP      |-->|  Login   |-->|  Access  |
| (+DOB +  |   |  Email    |   |          |   |  App     |
| consent; |   | (guardian |   |          |   |          |
| 13-17    |   | approves  |   +----------+   +----------+
| needs    |   | first if  |        |
| guardian)|   | minor)    |        v
+----------+   +-----------+   +----------------+
                               | Access Token   | 15 min
                               | Refresh Token  | 1d / 7d
                               | (HTTP-only     |
                               |  cookies,      |
                               |  per-device    |
                               |  session)      |
                               +----------------+
```

### Token Strategy

| Token | Expiry | Storage | Purpose |
|-------|--------|---------|---------|
| Access Token | 15 minutes | HTTP-only cookie (`accessToken`; Bearer header also accepted) | Authenticate API requests |
| Refresh Token | 1 day (default) / 7 days (remember me) | HTTP-only cookie (`refreshToken`) + SHA-256 hash in a per-device `Session` document (`sid` claim in the JWT; TTL index on `expiresAt`) | Obtain new access tokens |

Refresh tokens rotate on **every** refresh, per session. A presented token matching neither the session's current nor previous hash (30s reuse grace) marks the session compromised and invalidates it. Signing one in on a new device no longer logs out the old one.

### Security Measures

| Measure | Implementation |
|---------|---------------|
| Password hashing | bcryptjs, 10 rounds |
| OTP hashing | bcrypt, 10 rounds |
| OTP expiry | 10 minutes |
| OTP max attempts | 5 |
| OTP resend throttle | 30 seconds |
| Refresh token storage | SHA-256 hash in a per-device `Session` doc (raw token never stored) |
| Token rotation | New refresh token on every refresh per session (30s reuse grace); replay → session revoked |
| Session theft detection | `sid` claim + per-device hash comparison (see `sessionService.rotate`) |
| Restricted accounts | Timed read-only mode enforced centrally in `middleware/auth.js` (browsing only; auto-lifts at `restrictedUntil`) |
| DPDP consent gate | Writes are rejected until consent is current (`acceptTerms`, up-to-date PRIVACY_VERSION) — consent capture/lifecycle always allowed |
| Admin CSRF | `requireTrustedOrigin` guards cookie-authenticated `/api/admin/*` writes |
| API CSP | API responses carry `default-src 'none'` helmet CSP — API never renders documents |
| Upload caps | `requireDeclaredUploadSize` rejects oversized uploads before parsing (avatar 5MB, post media cap) |
| Report quarantine | Reports past the threshold auto-hide a post (`Post.isHidden`) pending admin review |
| Cookie flags | `httpOnly`, `sameSite: "lax"`, `secure` in production |
| Rate limiting | Per-route limits on auth endpoints |
| Input sanitization | `express-mongo-sanitize`, `hpp`, Zod validation |
| Security headers | `helmet` |
| CORS | Restricted to `FRONTEND_URL` |
| Email restriction | Only `gmail.com` and `proton.me` domains |
| Trust proxy | Enabled for secure cookies behind nginx/Vercel |

### Password Reset Flow

1. User requests password reset → OTP sent to email
2. (Optional) The reset form checks the code via `/auth/verify-reset-otp` before submitting
3. User submits OTP + new password
4. OTP verified → password updated → all sessions revoked (every per-device `Session` is dropped; a fresh login is required everywhere)

---

## 10. Database Schema

### Models Overview

| Model | Collection | Purpose |
|-------|-----------|---------|
| `User` | `users` | Accounts, profiles (avatar/cover, pinned, college/course/year, socials, **customLinks**, **accent/profileTheme/handleStyle** perks, **badges** `isOwner`/`isPro`/`isVerified`, **achievementTier + streaks**, privacy, suspend/restrict/ban/account-standing), stats, verification, sensitive pref (`showSensitive`), DOB, reply/mention policy, per-field visibility, DPDP (`dob`, `consent`, `isMinor`/`guardian`) |
| `Post` | `posts` | Posts (text 500 + legacy `imageUrl` + `media[]` image/gif/video + hashtags/mentions + poll) + articles (`kind`, `title`, `description`, `body`, `slug`) + anonymous (`isAnonymous`, `anonAlias`) + views (`viewCount`) + sensitive flag (`isSensitive`) + interest tags (`interestTags`) + moderation quarantine (`isHidden`) |
| `Comment` | `comments` | Replies on posts |
| `Like` | `likes` | Post likes |
| `Follow` | `follows` | Follow relationships |
| `FollowRequest` | `followrequests` | Private-account follow requests (incoming/outgoing, accept/decline) |
| `Repost` | `reposts` | Reposts |
| `Bookmark` | `bookmarks` | Saved posts |
| `PollVote` | `pollvotes` | Per-user poll votes (counts denormalized on Post) |
| `Notification` | `notifications` | Follows, likes, replies, reposts, mentions, follow-requests, badge unlocks, report/appeal updates, admin broadcasts/notices, college kick/ban |
| `Block` | `blocks` | Block relationships (mutual hide) |
| `Report` | `reports` | User/post reports (open queue) |
| `Appeal` | `appeals` | Report appeals (upheld/rejected) |
| `PushSubscription` | `pushsubscriptions` | Web Push VAPID subscriptions |
| `Otp` | `otps` | One-time passwords (TTL index; types: verify / reset / guardian) |
| `College` | `colleges` | Colleges (canonical slug, `aliases` from merged duplicates, `shortName`, members, posts) |
| `CollegeAdmin` | `collegeadmins` | Delegated in-college moderation roles (`kick`/`ban`/`moderatePosts` caps) |
| `CollegeRequest` | `collegerequests` | Student requests for a missing college (`pending`/`approved`/`rejected`, reviewer + `collegeSlug`) |
| `Conversation` | `conversations` | 1:1 DM threads (exactly 2 participants, `participantKey` unique, `unreadCounts`) |
| `Message` | `messages` | DM messages (`readAt`, soft-delete `deletedAt`) |
| `Session` | `sessions` | Per-device signed-in sessions (`sid` JWT claim, rotation, theft detection; TTL on `expiresAt`) |
| `AdminBroadcast` | `adminbroadcasts` | Audit trail for `/admin` broadcast announcements |
| `ConsentRecord` | `consentrecords` | DPDP consent ledger (append-only; granted/withdrawn, self/guardian) |
| `PostView` | `postviews` | Deduped per-user-per-day post impressions (auth-only; drives `viewCount`) |
| `VerificationRequest` | `verificationrequests` | Blue-tick appeal requests (open/approved/rejected, 50+ posts or 100+ followers threshold, 7-day re-appeal cooldown) |

### Key Indexes

| Model | Index | Type |
|-------|-------|-------|
| User | `username` | Unique |
| User | `email` | Unique |
| User | `username, fullName, bio, college, course` | Text (weighted: 10/5/2/2/2) |
| User | `collegeSlug` | Single (college members) |
| User | `isPrivate`, `isDeactivated`, `isSuspended`, `isBanned`, `accountStatus`, `restrictedUntil`, `isMinor`, `guardian.consentStatus`, `isOwner`, `isVerified`, `achievementTier` | Single (filter/gate) |
| Post | `createdAt` | Descending |
| Post | `author + createdAt` | Compound |
| Post | `isAnonymous + createdAt` | Compound |
| Post | `kind + createdAt` | Compound |
| Post | `author + slug` | Partial unique (articles only) |
| Post | `createdAt + _id` | Compound (cursor pagination) |
| Post | `hashtags + createdAt` | Compound (tag feeds) |
| Post | `text` | Text |
| Post | `hashtags`, `mentions` | Single (filter) |
| Post | `interestTags + createdAt + _id` | Compound (Hub feeds) |
| Post | `isHidden + hiddenAt` | Compound (moderation queue) |
| Post | `isSensitive` | Single |
| Notification | `recipient + createdAt` | Compound |
| Notification | `recipient + read` | Compound |
| Notification | `recipient + read + createdAt` | Compound |
| Otp | `expiresAt` | TTL (auto-delete) |
| Like | `user + post` | Compound unique (partial) |
| Follow | `follower + following` | Compound unique (partial) |
| Repost | `user + post` | Compound unique (partial) |
| PostView | `post + viewer + dayKey` | Compound unique (dedup) |
| PostView | `post + createdAt` | Compound |
| PostView | `viewer + createdAt` | Compound |
| Session | `user + lastUsedAt` | Compound |
| Session | `expiresAt` | TTL (auto-delete) |
| Session | `tokenHash` | Unique |
| Conversation | `participantKey` | Unique |
| Conversation | `participants + lastMessageAt` | Compound |
| Message | `conversation + createdAt` | Compound |
| CollegeAdmin | `collegeSlug + user` | Unique |
| College | `aliases` | Multikey (legacy slugs resolve to the canonical doc) |
| CollegeRequest | `slug + status` | Compound (dedupe pending requests) |
| CollegeRequest | `status + createdAt` | Compound (review queue) |
| CollegeRequest | `requestedBy + status` | Compound (per-user pending cap) |
| VerificationRequest | `user + status + createdAt` | Compound |
| VerificationRequest | `status + createdAt` | Compound |

### Denormalized Counters (on User)

| Field | Description |
|-------|-------------|
| `followersCount` | Number of followers |
| `followingCount` | Number of users followed |
| `postCount` | Number of posts |
| `achievementTier` | Highest unlocked badge tier (0–9) |
| `streakCount` / `longestStreak` / `lastStreakDate` | Consecutive UTC-day posting streak |
| `lastPostAt` / `lastLoginAt` | Activity signals (feed quality, badge anti-gaming) |

`Post.viewCount` is the denormalized all-time impression total (incremented only on a viewer's first view per UTC day). `Post.likeCount` / `replyCount` / `repostCount` are denormalized similarly.

### Safe Serialization

All models include `toSafeObject()` which strips sensitive fields:
- `passwordHash`
- `refreshTokenHash`
- `__v`

---

## 11. Design System

### Source of truth

`DESIGN.md` + `frontend/app/globals.css`. X-style monochrome with one
chromatic accent, hairline borders (never shadows for cards), two radii
(16px cards / 9999px interactive), Inter with `ss01`.

### Design Tokens (light `:root` / dark `.dark`)

All visual properties are CSS custom properties in `globals.css`.
The root layout reads the `cz-theme` cookie and stamps `.dark` on
`<html>` server-side, so first paint is already correct.

#### Colors

| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `--cz-bg` | `#ffffff` | `#000000` | Page background |
| `--cz-surface` / `--cz-elevated` | `#ffffff` | `#000000` / `#162327` | Cards, modals, menus |
| `--cz-surface-strong` | `#eff3f4` | `#16181c` | Hover, secondary fills |
| `--cz-text-primary` | `#0f1419` | `#e7e9ea` | Primary text |
| `--cz-text-secondary` | `#536471` | `#71767b` | Secondary text |
| `--cz-text-tertiary` | `#829aab` | `#536471` | Tertiary/disabled |
| `--cz-border` | `#eff3f4` | `#2f3336` | Hairline dividers |
| `--cz-border-strong` | `#cfd9de` | `#536471` | Control strokes |
| `--cz-accent` | `#1d9bf0` | `#1d9bf0` | The one chromatic colour — interactive only |
| `--cz-error` | `#f4212e` | `#f4212e` | Error states |
| `--cz-like` | `#f91880` | `#f91880` | Like active |
| `--cz-repost` / `--cz-success` | `#00ba7c` | `#00ba7c` | Repost / success |

Engagement colours are semantic, not decoration. See `DESIGN.md`
for the full token list (type scale, spacing, radii, shadows, motion).

#### Typography

| Property | Value |
|----------|-------|
| Font family | Inter (TwitterChirp substitute), `ss01` + `cv11` |
| Monospace | System mono stack (`--font-jetbrains`) for ids/slugs/OTPs only |
| Base size | 15px / 20px body, 20px/23px headings |
| Weights | 400 / 500 / 700 / 800 |

#### Component Classes

| Class | Purpose |
|-------|---------|
| `.cz-card` | Card container with surface bg + border |
| `.cz-input` | Form input styling (with hover/focus states) |

#### Animation Classes

| Class | Purpose |
|-------|---------|
| `.t-input` / `.is-error` / `.is-shaking` | Input states with shake animation |
| `.t-icon-swap` | Icon swap (eye/eye-off) |
| `.t-check` | Custom checkbox with draw animation |
| `.t-stagger-line` | Text reveal with stagger animation |
| `.t-success-check` | Success checkmark animation |
| `.t-modal` / `.is-open` / `.is-closing` | Modal animations |
| `.t-digit-group` / `.t-digit` | Number pop-in animation |
| `.t-panel-slide` | Panel slide-in animation |
| `.t-like` / `.t-like-heart` / `.t-like-particles` | Like button with particle burst |

### Animations

CSS keyframe animations for micro-interactions:

| Animation | Purpose |
|-----------|---------|
| `shake` | Form validation error |
| `icon-swap` | Password visibility toggle |
| `stagger-reveal` | List item entrance |
| `like-pop` | Like button interaction |
| `panel-slide` | Modal/drawer entrance |
| `digit-pop-in` | Animated number counter |
| `success-check` | Success state checkmark |

All animations respect `prefers-reduced-motion: reduce`.

### Motion Tokens

| Token | Value | Purpose |
|-------|-------|----------|
| `--duration-micro` | 80ms | Quick transitions |
| `--duration-quick` | 150ms | Standard transitions |
| `--duration-fast` | 250ms | Modal open/close |
| `--duration-medium` | 350ms | Panel reveals |
| `--duration-slow` | 400ms | Page transitions |
| `--duration-very-slow` | 500ms | Stagger reveals |
| `--like-pop` | 350ms | Like button pop |
| `--like-particle-dur` | 600ms | Like particle burst |

### Accessibility

- WCAG 2.2 AA target
- Keyboard-first interactions
- Visible focus rings via `*:focus-visible`
- Semantic HTML throughout

---

## 12. Conventions & Patterns

### Naming Conventions

| Element | Convention | Examples |
|---------|-----------|----------|
| Frontend components | PascalCase | `PostCard.jsx`, `LeftNav.jsx` |
| Frontend pages | lowercase | `page.jsx`, `layout.jsx` |
| Backend files | camelCase | `authController.js`, `authService.js` |
| CSS classes | kebab-case | `.cz-card`, `.t-input` |
| CSS variables | `--cz-*` prefix | `--cz-bg`, `--cz-text-primary` |
| API client methods | camelCase | `api.getUser()`, `api.createPost()` |
| DB models | PascalCase | `User`, `Post`, `Notification` |
| DB fields | camelCase | `fullName`, `isEmailVerified` |
| API routes | kebab-case | `/check-username`, `/forgot-password` |
| Error codes | UPPER_SNAKE_CASE | `USERNAME_TAKEN`, `VALIDATION_ERROR` |

### Frontend Patterns

| Pattern | Implementation |
|---------|---------------|
| Debounced search | 300-400ms `setTimeout`/`clearTimeout` + `AbortController` |
| Infinite scroll | `IntersectionObserver` with sentinel div |
| Optimistic UI | Post creation inserts at top immediately; follow updates counts instantly (`lib/optimistic.js` patches every cached query) |
| Input shake | CSS keyframe shake on validation error |
| Icon swap | CSS-only eye/eye-off toggle for password visibility |
| Loading skeletons | `animate-pulse` placeholder divs |
| Empty states | Reusable `EmptyState` component |
| Guest vs auth | `isGuest` flag controls UI (blur overlays, CTA banners) |
| TanStack Query | Server state lives in `lib/hooks/queries.js` (feeds, me, notifications); `setQueryData` with `patchPostEverywhere` for optimistic updates |
| URL params | Query params for pagination filters (built into api.js) |

### Backend Patterns

| Pattern | Implementation |
|---------|---------------|
| Service layer | All business logic in services; controllers are thin |
| asyncHandler | Wraps async route handlers to catch errors |
| AppError class | Custom error with `statusCode`, `code`, `details`, `isOperational` |
| Fail-closed email | If OTP delivery fails, the new user row and OTP are rolled back; no session is issued |
| Fail-closed OTP persistence | One active code per email+purpose (`deleteMany` before insert); delivery failure deletes the OTP so it can never be replayed |
| Token rotation | Refresh tokens rotate per session (`sid` claim); 30s reuse grace; replay drops the session |
| Consistent error format | `{ success: false, message, code?, details?, meta?, stack? (dev only) }` |
| Rate limiting per route | Named limiters in `middleware/rateLimiter.js` + route-level limiters |
| Zod validation | Reusable `validate(schema, source)` middleware; unknown keys stripped, coerced where declared |
| Partial unique indexes | For Like/Follow/Repost to prevent duplicates |
| Report quarantine | Reports past the threshold auto-set `Post.isHidden`; hidden content leaves all feeds/search/profiles until admin restores |
| SSE events | Server-Sent Events at `/api/events` — `notification`, `unread-count`, `post:update`, `follow:update`, `presence`, `chat:message`/`chat:typing`/`chat:read` |
| Seeded cursor feeds | Opaque `{seed, start, lastId}` cursors + FNV-1a shuffle (`utils/feedOrder.js`) — same session order without a DB sort |
| Consent gate | Central DPDP enforcement in `middleware/auth.js` — writes 403 (`DOB_REQUIRED` / `PARENTAL_CONSENT_REQUIRED` / `CONSENT_REQUIRED`) until age + consent are current; lifecycle routes stay open |
| Cache layer | In-memory caching via `utils/cache.js` for feed order, ranked feed, right rail |

---

## 13. Deployment

### Frontend (Vercel recommended)

```bash
cd frontend
bun run build
# Deploy .vercel/ directory or connect Git repo to Vercel
```

**Environment variables for production**:
- `NEXT_PUBLIC_API_URL` — Production backend URL
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` — Web Push public key (must match backend `VAPID_PUBLIC_KEY`)

### Backend (Any Node.js host)

```bash
cd backend
bun install --production
bun run start
```

**Environment variables for production**:
- `NODE_ENV=production`
- `PORT` — Server port
- `MONGO_URI` — Production MongoDB connection string
- `JWT_ACCESS_SECRET` — 32+ character random string (boot refuses weak values in prod)
- `JWT_REFRESH_SECRET` — 32+ character random string (boot refuses weak values in prod)
- `FRONTEND_URL` — Production frontend URL (for CORS)
- `COOKIE_SECURE=true` — Enable secure cookies (`COOKIE_SAMESITE=none` only when frontend + API are on different hosts; `none` + non-secure refuses to boot)
- `RESEND_API_KEY` + `EMAIL_FROM` — Resend API key and a sender on a domain verified in Resend (preferred OTP transport). Without this **or** `SMTP_USER` + `SMTP_PASS`, the backend refuses to boot
- `SMTP_*` — Optional fallback: Gmail SMTP credentials (`SMTP_HOST/PORT/USER/PASS`, `EMAIL_FROM`; `SMTP_FROM` overrides the fallback sender)
- `APPWRITE_*` — Appwrite storage credentials (`APPWRITE_ENDPOINT/PROJECT_ID/API_KEY/BUCKET_ID`, optional `APPWRITE_VIDEO_BUCKET_ID`)
- `ADMIN_EMAIL` + `ADMIN_PASSKEY` — Enable `/api/admin/*` + `/admin` (optional `ADMIN_TOKEN_EXPIRES`, default 2h)
- `VAPID_PUBLIC/PRIVATE_KEY/SUBJECT` — Web Push (public key also goes to frontend)
- `OWNER_EMAIL` — Owner badge sync (red badge, set on User pre-save; default `usersynax@gmail.com`)
- DPDP specifics need no extra env — policy versions live in `backend/src/config/policy.js` (bump `PRIVACY_VERSION` to re-prompt users)

### Production Checklist

- [ ] Set `COOKIE_SECURE=true`
- [ ] Set `FRONTEND_URL` to production domain
- [ ] Use strong JWT secrets (32+ chars)
- [ ] Configure MongoDB Atlas or production DB
- [ ] Set up Appwrite bucket for avatar storage
- [ ] Configure Resend (`RESEND_API_KEY` + verified-domain `EMAIL_FROM`) or Gmail SMTP app password
- [ ] Enable `trust proxy` (already set in code)
- [ ] Set up reverse proxy (nginx) if needed
- [ ] Test graceful shutdown

---

## 14. Testing

### Current Status

**No tests are currently implemented.** This is consistent with the MVP stage of the project.

### Recommended Testing Stack

| Layer | Recommended Tool |
|-------|-----------------|
| Backend unit tests | Vitest or Jest |
| Backend API tests | Supertest |
| Frontend unit tests | Vitest + React Testing Library |
| Frontend E2E | Playwright |

### Key Areas to Test

1. **Auth flow** — signup, OTP verification, login, token refresh, password reset
2. **Post CRUD** — create, read, update, delete with validation
3. **Follow/unfollow** — count updates, duplicate prevention
4. **Block/unblock** — mutual hide, auto-unfollow
5. **Search** — text index accuracy, pagination
6. **Rate limiting** — verify limits are enforced
7. **Error handling** — consistent error format across all endpoints

---

## 15. Useful Files Map

| I need to... | Go to... |
|-------------|----------|
| Understand product requirements | `PRD.md` |
| Understand design system | `DESIGN.md` |
| Find any API endpoint | `frontend/lib/api.js` |
| Change styling/design tokens | `frontend/app/globals.css` |
| Add a new page | `frontend/app/` (create route group or folder; admin lives in `app/admin/`) |
| Add a new component | `frontend/components/app/` |
| Modify auth logic | `backend/src/services/authService.js` |
| Modify per-device sessions | `backend/src/services/sessionService.js` + `backend/src/models/Session.js` + `frontend/components/app/DevicesSettings.jsx` |
| Modify DM chat | `backend/src/services/chatService.js` + `backend/src/routes/chatRoutes.js` + `frontend/app/app/messages/page.jsx` + `frontend/lib/hooks/useSSE.js` |
| Modify the ranked "For you" feed | `backend/src/services/postService.js` + `backend/src/utils/feedOrder.js` + `frontend/lib/hooks/queries.js` |
| Modify DPDP consent / DOB / guardian flow | `backend/src/config/policy.js` + `backend/src/middleware/auth.js` + `backend/src/models/ConsentRecord.js` + `frontend/app/app/consent/` |
| Modify achievement ladder / streaks | `backend/src/utils/achievements.js` + `backend/src/services/achievementService.js` + `frontend/components/app/BadgesTab.jsx` |
| Modify privacy / follow-requests / export / deactivate | `backend/src/services/privacyService.js` + `followService.js` |
| Modify push notifications | `backend/src/services/pushService.js` + `frontend/lib/push.js` |
| Modify post views / analytics | `backend/src/services/analyticsService.js` + `backend/src/models/PostView.js` |
| Modify verification (blue tick) | `backend/src/services/verificationService.js` + `backend/src/models/VerificationRequest.js` + `backend/src/routes/verificationRoutes.js` |
| Modify admin moderation | `backend/src/services/adminService.js` + `frontend/components/admin/` + `frontend/app/admin/` |
| Modify college pages / college admins | `backend/src/services/collegeService.js` + `collegeAdminService.js` + `backend/src/middleware/collegeAuth.js` + `frontend/app/c/` |
| Modify presence ("Active now") | `backend/src/services/presenceService.js` + `backend/src/routes/sseRoutes.js` |
| Modify articles / anonymous posts | `backend/src/services/postService.js` + `backend/src/controllers/postController.js` + `frontend/app/app/a/` + `frontend/app/app/anonymous/` |
| Modify interest hub tags | `backend/src/utils/interestTags.js` (MIRRORED in `frontend/lib/interestTags.js`) |
| Modify hashtags | `backend/src/utils/hashtags.js` + `backend/src/controllers/hashtagController.js` |
| Add a new DB model | `backend/src/models/` |
| Add a new API route | `backend/src/routes/` + `backend/src/app.js` |
| Change validation rules | `backend/src/middleware/validate.js` + route files |
| Modify email templates | `backend/src/utils/email.js` (email-only `#ffcead` on `#0c122c` theme) |
| Change rate limits | `backend/src/middleware/rateLimiter.js` + route-level limiters |
| Configure shadcn/ui | `frontend/components.json` |
| Configure linter/formatter | `frontend/biome.json` |
| Set up environment variables | `backend/.env.example` (+ `frontend/.env` for `NEXT_PUBLIC_*`) |
| Understand auth middleware | `backend/src/middleware/auth.js` (+ `adminAuth.js` for admin, `collegeAuth.js` for college caps) |
| Understand error handling | `backend/src/middleware/errorHandler.js` |
| Understand JWT strategy | `backend/src/utils/jwt.js` (+ `sessionService.js` for refresh handling) |
| Understand OTP strategy | `backend/src/utils/otp.js` (+ `otpService.js` for create/send) |

---

*Last updated: November 18, 2026*
