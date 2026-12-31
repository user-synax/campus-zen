const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

function toApiError(res, data) {
  const msg = data.message || `Request failed (${res.status})`;
  const err = new Error(msg);
  err.status = res.status;
  err.data = data;
  err.details = data.details;
  return err;
}

// Auth endpoints must never trigger a refresh — a 401 here means
// bad credentials / expired OTP, not an expired access token.
// NOTE: /api/auth/me is deliberately NOT in this set. The access cookie lives
// only 15m while the refresh cookie lives 7d/1d, so after ~15m idle the next
// /me returns 401 with a still-valid refresh token. Excluding /me from retry
// is what caused the "auto logout every 15 min" bug — the shell treats a /me
// 401 as signedOut and redirects to /login without ever trying rotation.
// Retrying /me once via refresh is loop-safe: the retry uses _retried=true and
// /refresh itself never retries.
const NO_AUTO_RETRY = new Set([
  "/api/auth/login",
  "/api/auth/signup",
  "/api/auth/refresh",
  "/api/auth/logout",
  "/api/auth/verify-email",
  "/api/auth/resend-otp",
  "/api/auth/forgot-password",
  "/api/auth/verify-reset-otp",
  "/api/auth/reset-password",
  "/api/auth/parental-consent/verify",
  "/api/auth/parental-consent/withdraw/request",
  "/api/auth/parental-consent/withdraw/verify",
  "/api/auth/check-username",
  "/api/admin/login",
  "/api/admin/logout",
]);

function shouldAutoRetry(path) {
  const clean = path.split("?")[0];
  // Admin uses its own adminToken cookie — user refresh must never run for it.
  if (clean.startsWith("/api/admin")) return false;
  return !NO_AUTO_RETRY.has(clean);
}

// Single-flight session refresh: concurrent 401s share one rotation.
let refreshPromise = null;
function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        await request("/api/auth/refresh", {
          method: "POST",
          _skipRetry: true,
        });
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

async function request(
  path,
  {
    method = "GET",
    body,
    form,
    credentials = "include",
    headers = {},
    _retried = false,
    _skipRetry = false,
  } = {},
) {
  const opts = {
    method,
    headers: { ...headers },
    credentials,
  };
  if (form !== undefined) {
    // multipart — browser sets Content-Type + boundary
    opts.body = form;
  } else if (body !== undefined) {
    // Only bodied requests carry the JSON header. Sending it on GET/HEAD makes
    // those non-simple CORS requests, which forces an extra preflight (OPTIONS)
    // round trip before nearly every read against a cross-origin API.
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${BASE}${path}`, opts);
  } catch (e) {
    // A network/CORS failure never gets a status, so it reads as a generic
    // error. Left untyped, callers cannot tell "server is down" from "no
    // session" and retry the wrong thing.
    const err = new Error(e?.message || "Network request failed");
    err.status = 0;
    err.offline = true;
    throw err;
  }
  if (res.status === 401 && !_retried && !_skipRetry && shouldAutoRetry(path)) {
    try {
      await refreshSession();
      return request(path, {
        method,
        body,
        form,
        credentials,
        headers,
        _retried: true,
      });
    } catch {
      // refresh failed — fall through and throw the original 401
    }
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw toApiError(res, data);
  return data;
}

export const api = {
  base: BASE,
  checkUsername: (username) =>
    request(
      `/api/auth/check-username?username=${encodeURIComponent(username)}`,
    ),
  signup: (payload) =>
    request("/api/auth/signup", { method: "POST", body: payload }),
  verifyEmail: (payload) =>
    request("/api/auth/verify-email", { method: "POST", body: payload }),
  resendOtp: (payload) =>
    request("/api/auth/resend-otp", { method: "POST", body: payload }),
  policy: () => request("/api/auth/policy", { method: "GET" }),
  verifyParentalConsent: (payload) =>
    request("/api/auth/parental-consent/verify", {
      method: "POST",
      body: payload,
    }),
  requestParentalWithdrawal: (payload) =>
    request("/api/auth/parental-consent/withdraw/request", {
      method: "POST",
      body: payload,
    }),
  verifyParentalWithdrawal: (payload) =>
    request("/api/auth/parental-consent/withdraw/verify", {
      method: "POST",
      body: payload,
    }),
  login: (payload) =>
    request("/api/auth/login", { method: "POST", body: payload }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  me: () => request("/api/auth/me", { method: "GET" }),
  refresh: () => request("/api/auth/refresh", { method: "POST" }),
  listSessions: () => request("/api/auth/sessions", { method: "GET" }),
  revokeSession: (id) =>
    request(`/api/auth/sessions/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  revokeOtherSessions: () =>
    request("/api/auth/sessions", { method: "DELETE" }),
  forgotPassword: (payload) =>
    request("/api/auth/forgot-password", { method: "POST", body: payload }),
  verifyResetOtp: (payload) =>
    request("/api/auth/verify-reset-otp", { method: "POST", body: payload }),
  resetPassword: (payload) =>
    request("/api/auth/reset-password", { method: "POST", body: payload }),
  getUser: (username) =>
    request(`/api/users/${encodeURIComponent(username)}`, { method: "GET" }),
  listConversations: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) qs.set(key, String(value));
    });
    const query = qs.toString();
    return request(`/api/conversations${query ? `?${query}` : ""}`);
  },
  searchChatParticipants: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) qs.set(key, String(value));
    });
    return request(`/api/conversations/participants?${qs.toString()}`);
  },
  createConversation: (participantId) =>
    request("/api/conversations", {
      method: "POST",
      body: { participantId },
    }),
  getConversationMessages: (conversationId, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) qs.set(key, String(value));
    });
    const query = qs.toString();
    return request(
      `/api/conversations/${encodeURIComponent(conversationId)}/messages${query ? `?${query}` : ""}`,
    );
  },
  sendMessage: (conversationId, text, replyToId) =>
    request(
      `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        method: "POST",
        body: replyToId ? { text, replyTo: replyToId } : { text },
      },
    ),
  markConversationRead: (conversationId) =>
    request(`/api/conversations/${encodeURIComponent(conversationId)}/read`, {
      method: "PATCH",
    }),
  setConversationTyping: (conversationId, isTyping) =>
    request(`/api/conversations/${encodeURIComponent(conversationId)}/typing`, {
      method: "POST",
      body: { isTyping },
    }),
  deleteMessage: (messageId) =>
    request(`/api/conversations/messages/${encodeURIComponent(messageId)}`, {
      method: "DELETE",
    }),
  listUsers: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/users${q ? `?${q}` : ""}`, { method: "GET" });
  },
  updateMe: (payload) =>
    request("/api/users/me", { method: "PATCH", body: payload }),
  getMyAchievements: () =>
    request("/api/users/me/achievements", { method: "GET" }),
  updatePrivacy: (payload) =>
    request("/api/users/me/privacy", { method: "PATCH", body: payload }),
  setDobOnce: (payload) =>
    request("/api/users/me/dob", {
      method: "POST",
      body: typeof payload === "string" ? { dob: payload } : payload,
    }),
  recordConsent: (payload) =>
    request("/api/users/me/consent", { method: "POST", body: payload }),
  withdrawConsent: (payload = {}) =>
    request("/api/users/me/consent/withdraw", {
      method: "POST",
      body: payload,
    }),
  resendGuardianConsent: (payload = {}) =>
    request("/api/users/me/guardian-consent/resend", {
      method: "POST",
      body: payload,
    }),
  getIncomingRequests: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/users/me/follow-requests/incoming${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  getOutgoingRequests: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/users/me/follow-requests/outgoing${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  acceptFollowRequest: (requestId) =>
    request(
      `/api/users/me/follow-requests/${encodeURIComponent(requestId)}/accept`,
      { method: "POST" },
    ),
  declineFollowRequest: (requestId) =>
    request(
      `/api/users/me/follow-requests/${encodeURIComponent(requestId)}/decline`,
      { method: "POST" },
    ),
  exportData: () => request("/api/users/me/export", { method: "GET" }),
  deactivateAccount: () =>
    request("/api/users/me/deactivate", { method: "POST" }),
  reactivateAccount: () =>
    request("/api/users/me/reactivate", { method: "POST" }),
  deleteAccount: (confirm) =>
    request("/api/users/me", {
      method: "DELETE",
      body: confirm ? { confirm } : {},
    }),
  getUserPosts: (username, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/users/${encodeURIComponent(username)}/posts${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  getUserReplies: (username, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/users/${encodeURIComponent(username)}/replies${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  getUserLikes: (username, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/users/${encodeURIComponent(username)}/likes${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  getUserReposts: (username, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/users/${encodeURIComponent(username)}/reposts${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  getUserMedia: (username, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/users/${encodeURIComponent(username)}/media${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  search: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/search${q ? `?${q}` : ""}`, { method: "GET" });
  },
  getNotifications: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/notifications${q ? `?${q}` : ""}`, { method: "GET" });
  },
  getUnreadCount: () =>
    request("/api/notifications/unread-count", { method: "GET" }),
  markNotificationRead: (id) =>
    request(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: "PATCH",
    }),
  // Grouped rows: one PATCH marks every member read.
  markNotificationsRead: (ids) =>
    request("/api/notifications/read-batch", {
      method: "PATCH",
      body: { ids },
    }),
  markAllNotificationsRead: () =>
    request("/api/notifications/read-all", { method: "PATCH" }),
  deleteNotification: (id) =>
    request(`/api/notifications/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  clearReadNotifications: () =>
    request("/api/notifications/clear-read", { method: "DELETE" }),
  getPushPublicKey: () => request("/api/push/public-key", { method: "GET" }),
  subscribePush: (payload) =>
    request("/api/push/subscribe", { method: "POST", body: payload }),
  unsubscribePush: (endpoint) =>
    request("/api/push/unsubscribe", { method: "DELETE", body: { endpoint } }),
  getPushSubscriptions: () =>
    request("/api/push/subscriptions", { method: "GET" }),
  followUser: (id) =>
    request(`/api/users/${encodeURIComponent(id)}/follow`, { method: "POST" }),
  unfollowUser: (id) =>
    request(`/api/users/${encodeURIComponent(id)}/follow`, {
      method: "DELETE",
    }),
  blockUser: (id) =>
    request(`/api/users/${encodeURIComponent(id)}/block`, { method: "POST" }),
  unblockUser: (id) =>
    request(`/api/users/${encodeURIComponent(id)}/block`, { method: "DELETE" }),
  getBlocks: () => request("/api/users/me/blocks", { method: "GET" }),
  getSuggestions: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/users/me/suggestions${q ? `?${q}` : ""}`, {
      method: "GET",
    });
  },
  fileReport: (payload) =>
    request("/api/reports", { method: "POST", body: payload }),
  getMyReports: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/reports/me${q ? `?${q}` : ""}`, { method: "GET" });
  },
  appealReport: (reportId, payload) =>
    request(`/api/reports/${encodeURIComponent(reportId)}/appeal`, {
      method: "POST",
      body: payload,
    }),
  fileAppeal: (payload) =>
    request("/api/reports/appeals", { method: "POST", body: payload }),
  getMyAppeals: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/reports/appeals/me${q ? `?${q}` : ""}`, {
      method: "GET",
    });
  },
  getFollowers: (id, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/users/${encodeURIComponent(id)}/followers${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  getFollowing: (id, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/users/${encodeURIComponent(id)}/following${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  createPost: (text, media, poll, extra = {}) => {
    // media: File | File[] | undefined (images, GIFs, videos).
    // extra: { posterBlob?, meta?, isSensitive?, interestTags?: string[] } —
    // meta aligned by file index; posters[0] is the single video's poster.
    // Old (text, imageFile, poll) calls keep working: a lone File sends as
    // one "media" part.
    const files = Array.isArray(media) ? media : media ? [media] : [];
    const posters = extra?.posters || [];
    const meta = extra?.meta;
    const isSensitive = Boolean(extra?.isSensitive);
    const tags = Array.isArray(extra?.interestTags) ? extra.interestTags : [];
    const quotedPostId = extra?.quotedPostId || undefined;
    if (files.length) {
      const form = new FormData();
      if (text) form.append("text", text);
      if (quotedPostId) form.append("quotedPostId", quotedPostId);
      files.forEach((f) => {
        form.append("media", f);
      });
      posters.forEach((p) => {
        if (p) form.append("posters", p, "poster.jpg");
      });
      if (meta) form.append("mediaMeta", JSON.stringify(meta));
      if (poll) form.append("poll", JSON.stringify(poll));
      if (tags.length) form.append("interestTags", JSON.stringify(tags));
      if (isSensitive) form.append("isSensitive", "true");
      return request("/api/posts", { method: "POST", form });
    }
    return request("/api/posts", {
      method: "POST",
      body: {
        text,
        poll,
        interestTags: tags.length ? tags : undefined,
        isSensitive: isSensitive || undefined,
        quotedPostId,
      },
    });
  },
  createAnonymousPost: (text, media, extra = {}) => {
    // Anonymous hub: text + images only. No polls, no video.
    const files = Array.isArray(media) ? media : media ? [media] : [];
    const meta = extra?.meta;
    const isSensitive = Boolean(extra?.isSensitive);
    if (files.length) {
      const form = new FormData();
      if (text) form.append("text", text);
      files.forEach((f) => {
        form.append("media", f);
      });
      if (meta) form.append("mediaMeta", JSON.stringify(meta));
      if (isSensitive) form.append("isSensitive", "true");
      return request("/api/posts/anonymous", { method: "POST", form });
    }
    return request("/api/posts/anonymous", {
      method: "POST",
      body: { text, isSensitive: isSensitive || undefined },
    });
  },
  getAnonymousFeed: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/posts/anonymous/feed${q ? `?${q}` : ""}`, {
      method: "GET",
    });
  },
  createArticle: ({ title, description, body }, media, extra = {}) => {
    const files = Array.isArray(media) ? media : media ? [media] : [];
    const posters = extra?.posters || [];
    const meta = extra?.meta;
    const isSensitive = Boolean(extra?.isSensitive);
    if (files.length) {
      const form = new FormData();
      form.append("title", title);
      if (description) form.append("description", description);
      form.append("body", body);
      files.forEach((f) => {
        form.append("media", f);
      });
      posters.forEach((p) => {
        if (p) form.append("posters", p, "poster.jpg");
      });
      if (meta) form.append("mediaMeta", JSON.stringify(meta));
      if (isSensitive) form.append("isSensitive", "true");
      return request("/api/posts/articles", { method: "POST", form });
    }
    return request("/api/posts/articles", {
      method: "POST",
      body: { title, description, body, isSensitive: isSensitive || undefined },
    });
  },
  updateArticle: (id, payload) =>
    request(`/api/posts/articles/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: payload,
    }),
  getArticle: (username, slug) =>
    request(
      `/api/posts/articles/${encodeURIComponent(username)}/${encodeURIComponent(slug)}`,
      { method: "GET" },
    ),
  getArticles: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/posts/articles${q ? `?${q}` : ""}`, { method: "GET" });
  },
  lookupArticles: (refs) =>
    request("/api/posts/articles/lookup", { method: "POST", body: { refs } }),
  getUserArticles: (username, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    qs.set("kind", "article");
    const q = qs.toString();
    return request(
      `/api/users/${encodeURIComponent(username)}/posts${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  votePoll: (id, optionIndex) =>
    request(`/api/posts/${encodeURIComponent(id)}/vote`, {
      method: "POST",
      body: { optionIndex },
    }),
  getPost: (id) =>
    request(`/api/posts/${encodeURIComponent(id)}`, { method: "GET" }),
  updatePost: (id, text) =>
    request(`/api/posts/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { text },
    }),
  deletePost: (id) =>
    request(`/api/posts/${encodeURIComponent(id)}`, { method: "DELETE" }),
  getFeed: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/posts/feed${q ? `?${q}` : ""}`, { method: "GET" });
  },
  getPublicFeed: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/posts/public${q ? `?${q}` : ""}`, { method: "GET" });
  },
  getRankedFeed: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/posts/ranked${q ? `?${q}` : ""}`, { method: "GET" });
  },
  getHubFeed: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/posts/hub${q ? `?${q}` : ""}`, { method: "GET" });
  },
  likePost: (id) =>
    request(`/api/posts/${encodeURIComponent(id)}/like`, { method: "POST" }),
  unlikePost: (id) =>
    request(`/api/posts/${encodeURIComponent(id)}/like`, { method: "DELETE" }),
  recordPostView: (id) =>
    request(`/api/posts/${encodeURIComponent(id)}/view`, { method: "POST" }),
  getAnalyticsOverview: (range = "24h") =>
    request(
      `/api/posts/analytics/overview?range=${encodeURIComponent(range)}`,
      { method: "GET" },
    ),
  repostPost: (id) =>
    request(`/api/posts/${encodeURIComponent(id)}/repost`, { method: "POST" }),
  unrepostPost: (id) =>
    request(`/api/posts/${encodeURIComponent(id)}/repost`, {
      method: "DELETE",
    }),
  bookmarkPost: (id) =>
    request(`/api/posts/${encodeURIComponent(id)}/bookmark`, {
      method: "POST",
    }),
  unbookmarkPost: (id) =>
    request(`/api/posts/${encodeURIComponent(id)}/bookmark`, {
      method: "DELETE",
    }),
  getBookmarks: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/users/me/bookmarks${q ? `?${q}` : ""}`, {
      method: "GET",
    });
  },
  getReplies: (id, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/posts/${encodeURIComponent(id)}/replies${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  createReply: (id, text) =>
    request(`/api/posts/${encodeURIComponent(id)}/replies`, {
      method: "POST",
      body: { text },
    }),
  getTrendingHashtags: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/hashtags/trending${q ? `?${q}` : ""}`, {
      method: "GET",
    });
  },
  getPostsByHashtag: (tag, params = {}) => {
    const clean = String(tag || "").replace(/^#+/, "");
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/hashtags/${encodeURIComponent(clean)}/posts${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  uploadAvatar: (file) => {
    const form = new FormData();
    form.append("avatar", file);
    return request("/api/users/me/avatar", { method: "POST", form });
  },
  uploadCover: (file) => {
    const form = new FormData();
    form.append("cover", file);
    return request("/api/users/me/cover", { method: "POST", form });
  },
  pinPost: (postId) =>
    request("/api/users/me/pin", { method: "POST", body: { postId } }),
  unpinPost: () => request("/api/users/me/pin", { method: "DELETE" }),
  getCollege: (slug) =>
    request(`/api/colleges/${encodeURIComponent(slug)}`, { method: "GET" }),
  claimCollege: (slug) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/claim`, { method: "POST" }),
  // Ask for a college that isn't listed yet (admin-reviewed).
  requestCollege: (payload) =>
    request("/api/colleges/requests", { method: "POST", body: payload }),
  unclaimCollege: (slug) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/claim`, { method: "DELETE" }),
  listColleges: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/colleges${q ? `?${q}` : ""}`, { method: "GET" });
  },
  getCollegeMembers: (slug, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/colleges/${encodeURIComponent(slug)}/members${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  getCollegePosts: (slug, params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(
      `/api/colleges/${encodeURIComponent(slug)}/posts${q ? `?${q}` : ""}`,
      { method: "GET" },
    );
  },
  // ── College moderation (owner + delegated college admins) ───────────────
  // The viewer's effective role + switches on this college — the page uses
  // it to decide which management tools to render.
  getCollegeMyCaps: (slug) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/my-caps`, {
      method: "GET",
    }),
  // live "online now" snapshot (SSE `presence` events keep it updated after)
  getCollegeActiveNow: (slug) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/active-now`, {
      method: "GET",
    }),
  // owner-only team management for this college
  getCollegeAdmins: (slug) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/admins`, {
      method: "GET",
    }),
  addCollegeAdmin: (slug, username) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/admins`, {
      method: "POST",
      body: { username },
    }),
  updateCollegeAdminCaps: (slug, userId, caps) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/admins/${userId}`, {
      method: "PATCH",
      body: caps,
    }),
  removeCollegeAdmin: (slug, userId) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/admins/${userId}`, {
      method: "DELETE",
    }),
  // member + post moderation
  kickCollegeMember: (slug, userId) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/members/${userId}`, {
      method: "DELETE",
    }),
  banCollegeMember: (slug, userId) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/members/${userId}/ban`, {
      method: "POST",
    }),
  unbanCollegeMember: (slug, userId) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/members/${userId}/ban`, {
      method: "DELETE",
    }),
  deleteCollegePost: (slug, postId) =>
    request(`/api/colleges/${encodeURIComponent(slug)}/posts/${postId}`, {
      method: "DELETE",
    }),
  // Admin dashboard (env-gated via ADMIN_EMAIL + ADMIN_PASSKEY on backend).
  // Uses its own adminToken cookie — no user refresh involved.
  adminLogin: (payload) =>
    request("/api/admin/login", { method: "POST", body: payload }),
  adminLogout: () => request("/api/admin/logout", { method: "POST" }),
  adminMe: () => request("/api/admin/me", { method: "GET" }),
  adminStats: () => request("/api/admin/stats", { method: "GET" }),
  adminUsers: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/admin/users${q ? `?${q}` : ""}`, { method: "GET" });
  },
  adminUser: (id) =>
    request(`/api/admin/users/${encodeURIComponent(id)}`, { method: "GET" }),
  adminRestrictUser: (id, durationMinutes, reason) =>
    request(`/api/admin/users/${encodeURIComponent(id)}/restrict`, {
      method: "POST",
      body: reason ? { durationMinutes, reason } : { durationMinutes },
    }),
  adminUnrestrictUser: (id) =>
    request(`/api/admin/users/${encodeURIComponent(id)}/unrestrict`, {
      method: "POST",
    }),
  adminBanUser: (id, reason) =>
    request(`/api/admin/users/${encodeURIComponent(id)}/ban`, {
      method: "POST",
      body: reason ? { reason } : {},
    }),
  adminUnbanUser: (id) =>
    request(`/api/admin/users/${encodeURIComponent(id)}/unban`, {
      method: "POST",
    }),
  adminBroadcasts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/admin/broadcasts${q ? `?${q}` : ""}`, {
      method: "GET",
    });
  },
  adminSendBroadcast: (payload) =>
    request("/api/admin/broadcasts", { method: "POST", body: payload }),
  adminReports: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/admin/reports${q ? `?${q}` : ""}`, { method: "GET" });
  },
  adminResolveReport: (id, status) =>
    request(`/api/admin/reports/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { status },
    }),
  adminDeletePost: (id) =>
    request(`/api/admin/posts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  adminHiddenPosts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/admin/hidden${q ? `?${q}` : ""}`, {
      method: "GET",
    });
  },
  adminRestorePost: (id) =>
    request(`/api/admin/posts/${encodeURIComponent(id)}/restore`, {
      method: "POST",
    }),
  adminSuspendUser: (id, reason) =>
    request(`/api/admin/users/${encodeURIComponent(id)}/suspend`, {
      method: "PATCH",
      body: reason ? { reason } : {},
    }),
  adminUnsuspendUser: (id) =>
    request(`/api/admin/users/${encodeURIComponent(id)}/unsuspend`, {
      method: "PATCH",
    }),
  adminSetAccountStatus: (id, status, reason) =>
    request(`/api/admin/users/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: reason ? { status, reason } : { status },
    }),
  adminAppeals: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/admin/appeals${q ? `?${q}` : ""}`, { method: "GET" });
  },
  adminReviewAppeal: (id, payload) =>
    request(`/api/admin/appeals/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: payload,
    }),
  getVerificationStatus: () =>
    request("/api/verifications/me", { method: "GET" }),
  requestVerification: (payload = {}) =>
    request("/api/verifications/request", { method: "POST", body: payload }),
  adminVerifications: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/admin/verifications${q ? `?${q}` : ""}`, {
      method: "GET",
    });
  },
  adminReviewVerification: (id, payload) =>
    request(`/api/admin/verifications/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: payload,
    }),
  adminCollegeRequests: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "")
        qs.set(k, String(v));
    });
    const q = qs.toString();
    return request(`/api/admin/college-requests${q ? `?${q}` : ""}`, {
      method: "GET",
    });
  },
  adminReviewCollegeRequest: (id, payload) =>
    request(`/api/admin/college-requests/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: payload,
    }),
  // One-click curated-India directory seed (upsert-only, safe to re-run).
  adminSeedIndiaColleges: () =>
    request("/api/admin/colleges/seed-india", { method: "POST" }),
  adminSetVerified: (id, isVerified) =>
    request(`/api/admin/users/${encodeURIComponent(id)}/verified`, {
      method: "PATCH",
      body: { isVerified },
    }),
  adminSetPro: (id, isPro) =>
    request(`/api/admin/users/${encodeURIComponent(id)}/pro`, {
      method: "PATCH",
      body: { isPro },
    }),
};
