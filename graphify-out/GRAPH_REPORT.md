# Graph Report - campus-zen  (2026-12-18)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1738 nodes · 5060 edges · 106 communities (69 shown, 37 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 65
- Community 66
- Community 67
- Community 68
- Community 69
- Community 70
- Community 72
- Community 73
- Community 74
- Community 75
- Community 76
- Community 77
- Community 78
- Community 79
- Community 81
- Community 83
- Community 84
- Community 85
- Community 86
- Community 87
- Community 88
- Community 89
- Community 95
- Community 96
- Community 97
- Community 98
- Community 99
- Community 100
- Community 101
- Community 102
- Community 103
- Community 104
- Community 105

## God Nodes (most connected - your core abstractions)
1. `react` - 98 edges
2. `Button()` - 96 edges
3. `lucide-react` - 95 edges
4. `next` - 66 edges
5. `api` - 63 edges
6. `CzImage()` - 56 edges
7. `PostCard()` - 54 edges
8. `AppError` - 48 edges
9. `EmptyState()` - 48 edges
10. `UserBadge()` - 35 edges

## Surprising Connections (you probably didn't know these)
- `authorize()` --calls--> `AppError`  [EXTRACTED]
  backend/src/middleware/auth.js → backend/src/utils/AppError.js
- `assertAllowedEmail()` --calls--> `AppError`  [EXTRACTED]
  backend/src/services/authService.js → backend/src/utils/AppError.js
- `LeftBrand()` --calls--> `BrandMark()`  [EXTRACTED]
  frontend/components/app/LeftNav.jsx → frontend/components/BrandLogo.jsx
- `BottomNav()` --indirect_call--> `forYouFeedPage()`  [INFERRED]
  frontend/components/app/BottomNav.jsx → frontend/lib/hooks/queries.js
- `requireAdmin()` --calls--> `AppError`  [EXTRACTED]
  backend/src/middleware/adminAuth.js → backend/src/utils/AppError.js

## Import Cycles
- None detected.

## Communities (106 total, 37 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (83): OwnProfilePage(), UserProfilePage(), PublicProfilePage(), BadgesTab(), BlockedProfile(), CollegePicker(), cleanLinks(), EditProfileModal() (+75 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (56): DocsRedirect(), Bullets(), DocsPage(), metadata, Section(), Strong(), TocLink(), Home() (+48 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (61): generateMetadata(), buildImageData(), CARD, dynamic, fallbackData(), fetchImageData(), FONT_BOLD, FONT_REGULAR (+53 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (46): afterResponse(), ALLOWED_MEDIA_MIMES, attachBookmarked(), attachPollVotes(), cursorPageResult(), getRankedOrderList(), getShuffledOrderList(), hydrateFeedPosts() (+38 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (30): AdminBroadcast, adminBroadcastSchema, Appeal, APPEAL_STATUSES, appealSchema, Comment, commentSchema, PollVote (+22 more)

### Community 5 - "Community 5"
Cohesion: 0.16
Nodes (44): APPEAL_TABS, AppealsSection(), errorMessage(), STATUS_TONE, BroadcastSection(), errorMessage(), CollegeRequestsSection(), FILTERS (+36 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (22): Explore(), ExplorePosts(), PersonSkeleton(), SectionHeader(), TrendingTopics(), WhoToFollow(), feedPage(), forYouFeedPage() (+14 more)

### Community 7 - "Community 7"
Cohesion: 0.13
Nodes (19): Avatar(), MessagesPage(), CollegesDirectoryPage(), metadata, UsersDirectoryPage(), items, REASONS, Input (+11 more)

### Community 8 - "Community 8"
Cohesion: 0.16
Nodes (27): AnalyticsPage(), CARDS, fmt(), timeAgo(), AnonymousHubPage(), BookmarksPage(), EditArticlePage(), Loading() (+19 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (37): dependencies, appwrite@^28.0.0, bcryptjs@^2.4.3, compression@^1.8.0, cookie-parser@^1.4.7, cors@^2.8.5, express-mongo-sanitize@^2.2.0, helmet@^8.0.0 (+29 more)

### Community 10 - "Community 10"
Cohesion: 0.09
Nodes (15): create_user(), delete_user(), ErrorDetail, ErrorResponse, get_user(), http_exception_handler(), list_users(), PaginatedResponse (+7 more)

### Community 11 - "Community 11"
Cohesion: 0.08
Nodes (28): express@^4.21.2, zod@^3.24.1, notificationController, reportController, reportLimiter, validate(), APPEAL_TYPES, limiter (+20 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (20): Bookmark, bookmarkSchema, College, collegeSchema, CollegeRequest, collegeRequestSchema, Like, likeSchema (+12 more)

### Community 13 - "Community 13"
Cohesion: 0.10
Nodes (24): Conversation, conversationSchema, Message, messageSchema, Notification, notificationSchema, broadcast(), bufferEvent() (+16 more)

### Community 14 - "Community 14"
Cohesion: 0.16
Nodes (24): AdminPage(), ageFromDob(), ConsentPage(), ForgotPasswordPage(), metadata, ParentalConsentPage(), ParentalConsentForm(), ResetPasswordInner() (+16 more)

### Community 15 - "Community 15"
Cohesion: 0.07
Nodes (29): followController, avatarLimiter, blockLimiter, consentSchema, customLinkSchema, deleteMeQuery, deleteMeSchema, dobLimiter (+21 more)

### Community 16 - "Community 16"
Cohesion: 0.11
Nodes (23): assertCanUsePerk(), HANDLE_STYLES, isPro(), PERK_LABELS, PRO_ONLY, PROFILE_ACCENTS, PROFILE_THEMES, requireCollegeCap() (+15 more)

### Community 17 - "Community 17"
Cohesion: 0.10
Nodes (27): collegeController, accessTokenFrom(), allowedWhileConsentMissing(), allowedWhileRestricted(), authenticate(), authorize(), bearerToken(), CONSENT_WRITE_ALLOW (+19 more)

### Community 18 - "Community 18"
Cohesion: 0.08
Nodes (25): avatarUpload, MAX_AVATAR_UPLOAD_BYTES, MAX_POST_UPLOAD_BYTES, POST_MEDIA_MIMES, postImageUpload, postMediaFields, postMediaUpload, requireDeclaredUploadSize() (+17 more)

### Community 19 - "Community 19"
Cohesion: 0.17
Nodes (23): initialsFor(), MentionSuggest(), queryBeforeCaret(), useMentionAutocomplete(), PollBlock(), timeLeft(), Avatar(), BarChartIcon() (+15 more)

### Community 20 - "Community 20"
Cohesion: 0.23
Nodes (19): CreatePage(), AppHome(), AnonymousComposer(), validateAnonImage(), ArticleComposer(), PostComposer(), VideoPlayer(), slugifyArticleClient() (+11 more)

### Community 21 - "Community 21"
Cohesion: 0.17
Nodes (20): LoginPage(), ageFromDob(), EMAIL_ALLOW, isValidEmail(), SignupPage(), usernameFormatStatus(), VerifyEmailInner(), VerifyEmailPage() (+12 more)

### Community 22 - "Community 22"
Cohesion: 0.07
Nodes (26): source, assist, actions, css, parser, next, react, files (+18 more)

### Community 23 - "Community 23"
Cohesion: 0.11
Nodes (21): ADULT_AGE, CONSENT_PURPOSES, GRIEVANCE_EMAIL, GRIEVANCE_RESPONSE_DAYS, MIN_AGE, TERMS_VERSION, ConsentRecord, consentRecordSchema (+13 more)

### Community 24 - "Community 24"
Cohesion: 0.12
Nodes (17): Block, blockSchema, Follow, followSchema, FOLLOW_REQUEST_STATUSES, FollowRequest, followRequestSchema, ACCOUNT_STATUSES (+9 more)

### Community 25 - "Community 25"
Cohesion: 0.11
Nodes (22): authController, adminLoginLimiter, checkUsernameLimiter, forgotLimiter, loginLimiter, refreshLimiter, resendLimiter, sessionsLimiter (+14 more)

### Community 26 - "Community 26"
Cohesion: 0.10
Nodes (16): Post, postSchema, main(), main(), extractHashtags(), HASHTAG_MAX_LENGTH, HASHTAG_MAX_PER_POST, normalizeHashtag() (+8 more)

### Community 27 - "Community 27"
Cohesion: 0.08
Nodes (23): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+15 more)

### Community 28 - "Community 28"
Cohesion: 0.09
Nodes (22): REPORT_STATUSES, accountStatusSchema, appealQuerySchema, banSchema, broadcastQuerySchema, broadcastSchema, collegeRequestsQuerySchema, hiddenPostsQuerySchema (+14 more)

### Community 29 - "Community 29"
Cohesion: 0.14
Nodes (21): AutoRead(), GROUPABLE, groupNotifications(), NOTIF_ICON, NotificationsPage(), TYPE_TABS, badgeLabelFor(), badgeToneFor() (+13 more)

### Community 30 - "Community 30"
Cohesion: 0.15
Nodes (17): dotenv@^16.6.0, APPLY, args, EXACT, exactPairs(), here, main(), mergePair() (+9 more)

### Community 31 - "Community 31"
Cohesion: 0.19
Nodes (15): app, connectDB(), disconnectDB(), env, isProd, errorHandler(), notFound(), allowedOrigins() (+7 more)

### Community 32 - "Community 32"
Cohesion: 0.19
Nodes (16): CAP_LABEL, CAP_ORDER, CollegePage(), ManagePanel(), MiniAvatar(), AnimatedNumber(), CzImage(), Avatar() (+8 more)

### Community 33 - "Community 33"
Cohesion: 0.17
Nodes (17): AccountSection(), LEGAL, PeopleSection(), QUICK_LINKS, SectionBody(), AccountData(), DevicesSettings(), timeAgo() (+9 more)

### Community 34 - "Community 34"
Cohesion: 0.19
Nodes (15): POLICY_VERSION, PRIVACY_VERSION, userController, authService, baseCookieOpts(), clearAnalyticsCookie(), clearAuthCookies(), setAdminCookie() (+7 more)

### Community 35 - "Community 35"
Cohesion: 0.22
Nodes (15): HubPage(), CardInterestTags(), ChipInner(), HubTagStrip(), InterestTagPick(), InterestTagPicker(), InterestTagPickerModal(), useHubFeed() (+7 more)

### Community 36 - "Community 36"
Cohesion: 0.18
Nodes (14): ArticleMentionCard(), extractArticleMentions(), isUrlLike(), normalizeUrl(), RichText(), splitTrailingPunct(), ARTICLE_BODY_MAX, ARTICLE_DESC_MAX (+6 more)

### Community 37 - "Community 37"
Cohesion: 0.22
Nodes (17): AdminDialog(), AdminDrawer(), Field(), formatDateTime(), formatUntil(), useOverlay(), BanDialog(), errorMessage() (+9 more)

### Community 38 - "Community 38"
Cohesion: 0.11
Nodes (18): dependencies, @base-ui/react@^1.8.0, class-variance-authority@^0.7.1, clsx@^2.1.1, cn@^0.4.0, date-fns@^4.4.0, lucide-react@0.511.0, motion@^13.4.4 (+10 more)

### Community 39 - "Community 39"
Cohesion: 0.17
Nodes (8): blockController, hashtagController, postController, analyticsService, chatService, postService, reportService, asyncHandler()

### Community 40 - "Community 40"
Cohesion: 0.20
Nodes (13): AppLayout(), metadata, CLayout(), metadata, metadata, ULayout(), AppShell(), BottomNav() (+5 more)

### Community 41 - "Community 41"
Cohesion: 0.28
Nodes (14): clamp(), ImageLightbox(), ClearMedia(), GifBadge(), PostMedia(), RedFlash(), SensitiveBadge(), SensitiveGate() (+6 more)

### Community 42 - "Community 42"
Cohesion: 0.21
Nodes (11): inter, metadata, orgJsonLd, RootLayout(), viewport, PushRegistrar(), checkConsent(), ConsentAwareAnalytics() (+3 more)

### Community 43 - "Community 43"
Cohesion: 0.25
Nodes (10): ArticleReaderPage(), readingMinutes(), timeAgo(), useReadingProgress(), Markdown(), renderMarkdownToHtml(), sanitizeHtml(), useReplies() (+2 more)

### Community 44 - "Community 44"
Cohesion: 0.30
Nodes (10): AppearanceSection(), GlobalNotFound(), inter, metadata, ThemeToggle(), applyTheme(), normalizeTheme(), persistTheme() (+2 more)

### Community 45 - "Community 45"
Cohesion: 0.34
Nodes (10): isDismissed(), PushEnableBanner(), PushSettings(), usePush(), ensureSubscribed(), ensureUnsubscribed(), getPublicKey(), getPushStatus() (+2 more)

### Community 46 - "Community 46"
Cohesion: 0.18
Nodes (13): devDependencies, @biomejs/biome@2.4.2, tailwindcss@^4, @tailwindcss/postcss@^4, ignoreScripts, name, packageManager, private (+5 more)

### Community 47 - "Community 47"
Cohesion: 0.18
Nodes (8): pushController, limiter, router, subscribeSchema, unsubscribeQuery, unsubscribeSchema, pushService, TYPE_COPY

### Community 48 - "Community 48"
Cohesion: 0.31
Nodes (10): AccountDetails(), Row(), TONE, AccountSuspended(), ACCOUNT_STATUS, accountStatusMeta(), effectiveAccountStatus(), formatAccountDate() (+2 more)

### Community 49 - "Community 49"
Cohesion: 0.29
Nodes (9): achievementService, setMembership(), notificationService, ACHIEVEMENT_TIERS, computeAchievementTier(), isProfileComplete(), progressToNext(), tierFile() (+1 more)

### Community 50 - "Community 50"
Cohesion: 0.26
Nodes (7): MenuPage(), MenuSection(), dynamicParams, SettingsSectionPage(), EXPLORE, matches(), SECTIONS

### Community 51 - "Community 51"
Cohesion: 0.27
Nodes (9): adminController, isAdminConfigured(), requireAdmin(), safeEqual(), signAdminToken(), verifyAdminCredentials(), verifyAdminToken(), adminService (+1 more)

### Community 52 - "Community 52"
Cohesion: 0.18
Nodes (10): chatController, createSchema, idParam, limiter, messageParam, messageSchema, pagination, participantSearchQuery (+2 more)

### Community 53 - "Community 53"
Cohesion: 0.25
Nodes (3): cacheClearHandler(), cacheStatsHandler(), InMemoryCache

### Community 54 - "Community 54"
Cohesion: 0.29
Nodes (7): getTransporter(), maskEmail(), sendMail(), sendOtpEmail(), sendViaResend(), sendWelcomeEmail(), TEMPLATES

### Community 55 - "Community 55"
Cohesion: 0.38
Nodes (7): Otp, otpSchema, createAndSendOtp(), persistOtp(), generateOtp(), hashOtp(), otpExpiresAt()

### Community 56 - "Community 56"
Cohesion: 0.33
Nodes (4): Cloudscape(), hexToRgbNormalized(), normalizeHexColor(), buttonVariants

### Community 57 - "Community 57"
Cohesion: 0.25
Nodes (7): express-rate-limit@^7.5.0, searchController, limiter, querySchema, router, searchService, express-rate-limit

### Community 58 - "Community 58"
Cohesion: 0.22
Nodes (6): apiOrigin, connectSrc, cspDirectives, cspHeader, nextConfig, scriptSrc

### Community 59 - "Community 59"
Cohesion: 0.36
Nodes (6): Session, sessionSchema, expiresIn(), signDeviceRefresh(), ttlFor(), signRefreshToken()

### Community 60 - "Community 60"
Cohesion: 0.50
Nodes (7): alreadyCounted(), dayKey(), markCounted(), observePostView(), recordPostViewOnce(), seenThisLoad, storageKey()

### Community 61 - "Community 61"
Cohesion: 0.43
Nodes (4): deleteFromAppwrite(), getStorage(), resolveBucket(), uploadToAppwrite()

### Community 62 - "Community 62"
Cohesion: 0.33
Nodes (6): scripts, college:merge, college:report, dev, seed, start

### Community 63 - "Community 63"
Cohesion: 0.40
Nodes (5): FIELD_OPTIONS, MENTION_OPTIONS, PrivacySettings(), REPLY_OPTIONS, Segmented()

### Community 64 - "Community 64"
Cohesion: 0.67
Nodes (5): firstVisual(), MediaLightbox(), MediaTile(), ProfileMediaGrid(), normalizePostMedia()

### Community 65 - "Community 65"
Cohesion: 0.33
Nodes (6): scripts, build, dev, format, lint, start

### Community 66 - "Community 66"
Cohesion: 0.70
Nodes (4): ageYears(), ContentSettings(), formatDob(), todayIso()

### Community 67 - "Community 67"
Cohesion: 0.90
Nodes (4): isMediaFresh(), pruneMediaCache(), serveMedia(), tsKeyFor()

### Community 69 - "Community 69"
Cohesion: 0.67
Nodes (3): fetchSlugs(), sitemap(), STATIC_ROUTES

## Knowledge Gaps
- **37 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `Community 7` to `Community 0`, `Community 1`, `Community 2`, `Community 5`, `Community 6`, `Community 8`, `Community 14`, `Community 19`, `Community 20`, `Community 21`, `Community 29`, `Community 32`, `Community 33`, `Community 35`, `Community 36`, `Community 37`, `Community 38`, `Community 40`, `Community 41`, `Community 42`, `Community 43`, `Community 44`, `Community 46`, `Community 48`, `Community 50`?**
  _High betweenness centrality (0.382) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06 - nodes in this community are weakly interconnected._
- **Why does `User` connect `Community 24` to `Community 3`, `Community 4`, `Community 12`, `Community 13`, `Community 16`, `Community 17`, `Community 49`, `Community 23`, `Community 30`?**
  _High betweenness centrality (0.103) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05555555555555555 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Community 7` to `Community 0`, `Community 1`, `Community 2`, `Community 5`, `Community 8`, `Community 14`, `Community 19`, `Community 20`, `Community 21`, `Community 29`, `Community 32`, `Community 33`, `Community 35`, `Community 36`, `Community 37`, `Community 38`, `Community 40`, `Community 41`, `Community 42`, `Community 43`, `Community 44`, `Community 45`, `Community 46`, `Community 48`, `Community 50`, `Community 56`, `Community 63`, `Community 64`, `Community 66`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06317907444668008 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.056866303690260134 - nodes in this community are weakly interconnected._