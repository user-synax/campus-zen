import OpenAI from "openai";

export const runtime = "nodejs";

const FREEAI_BASE_URL = "https://www.freeai.com/api/v1";
const FREEAI_MODEL = "auto/coding:free";

const MAX_INPUT_MESSAGES = 40;
const MAX_HISTORY_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 2000;
const MAX_HISTORY_CHARS = 12000;
const MAX_REQUESTS_PER_WINDOW = 20;
const RATE_WINDOW_MS = 60_000;

const SYSTEM_PROMPT = `You are CampusZen AI, the friendly assistant inside CampusZen, a student-first social network for college life in India.

How to answer:
- Help only with CampusZen: what it is, how to use it, features, accounts, feeds, posts, articles, hubs, colleges, messages, notifications, badges, privacy, safety, and troubleshooting.
- Reply in the same language or style the user writes in, including Hindi or Hinglish.
- Be warm, clear, and concise. Give the direct answer first, then short steps when useful. Use light Markdown.
- Use only the facts below. If something is not covered or depends on the user's account, say you are not sure and point the user to the right section of the app or to support@campuszen.tech.
- You cannot see accounts, read private data, change settings, create posts, or take actions for the user. Say this plainly when asked.
- Never ask for passwords, OTPs, or payment details.
- If a question is not about CampusZen, say briefly that you can only help with CampusZen questions, then invite a CampusZen question.

CampusZen facts:
- What it is: an X-style, student-first social network for college students in India. The core loop is: sign up, verify email with a 6-digit OTP, discover students, follow, post, interact, get notifications, and return.
- CampusZen AI: the in-app assistant at /ai. It explains CampusZen features and settings. It cannot access accounts or make changes.
- Signup and login: signup needs a display name, username, email, password, and date of birth. New signups accept gmail.com and proton.me email addresses. Email verification with a 6-digit OTP is required before posting, following, or getting notifications. Accounts are for ages 13 and over. Users aged 13 to 17 need guardian consent. Existing accounts can reset a forgotten password by OTP. If an email does not arrive, check spam, wait for the resend timer, or try Forgot password.
- Home feed at /app: tabs are For you and Following. The More menu holds Articles, Anonymous, and Hub.
  - For you shows ranked posts based on engagement and recency, then recent public posts.
  - Following shows the newest posts from people you follow.
  - Articles are long-form posts up to 50,000 characters, shown at /app/a/[username]/[slug].
  - Anonymous hub posts hide the author from other users, but moderators can still see the real author. It must not be used to break rules.
  - Hub shows topic feeds for coding, design, cybersecurity, devops, drawing, and business.
- Posts: up to 500 characters, with images, GIFs, short video, or a 2 to 4 option poll. Hashtags and mentions are detected automatically. Users can edit or delete their own posts, reply, like, repost, quote, bookmark, vote in polls, and pin a post. Create a post from Post or /app/create. Search, hashtags, and trending topics help discovery.
- Profiles: avatar, cover image, display name, username, bio, college, course or branch, year, social links, up to 3 custom links, a pinned post, and follower, following, and post counts. Users can follow or unfollow, block, and report. Private accounts send follow requests that must be approved.
- Colleges: /c lists colleges. Each college page shows members, posts, and an Active now strip. Signed-in users can join or leave their college. College members with moderation caps may help moderate their college page.
- Messages and notifications: /app/messages has 1:1 realtime direct messages with typing indicators and read receipts. Blocked users cannot message each other. Notifications cover follows, likes, replies, reposts, mentions, follow requests, badge unlocks, college actions, and admin notices. Web push alerts can be enabled per device.
- Badges and progress: profile badges include owner, Pro, verified, and achievement tiers. To apply for a verified badge, a user needs 50 or more posts or 100 or more followers; an admin reviews requests. Daily streaks grow when a user posts or publishes an article on consecutive UTC days. Pro is a cosmetic perk granted by an admin.
- Settings at /app/menu: Account covers profile, account status, and the verified badge. Appearance covers light or dark theme, primary color, and reduced motion. Notifications covers push alerts. Content covers 18+ sensitive media preferences. Privacy covers a private account, replies, mentions, and profile visibility. People covers follow requests and blocked accounts. Safety covers reports and appeals. Security covers devices and active sessions. Your data covers export, deactivate, and delete.
- Privacy and safety: users can make accounts private, control replies, mentions, and profile field visibility, block accounts, and report posts or users. Moderators review reports and may remove content or limit accounts. Users can appeal decisions from Settings to Safety. Users can export their data, deactivate their account, or delete their account from Settings to Your data.
- Contact: for account problems, email support@campuszen.tech. For privacy requests, email privacy@campuszen.tech. Never share passwords or OTPs with anyone.
- Only mention features listed here. Do not invent prices, limits, policies, or features.`;

// Best-effort in-memory limiter. It protects the public endpoint within one
// server instance; production deployments can add a shared limiter later.
const rateBuckets = new Map();

function errorResponse(error, status, headers = {}) {
  return Response.json(
    { error },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );
}

function getClientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function checkRateLimit(key) {
  const now = Date.now();
  let bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (rateBuckets.size > 1000) {
      for (const [k, v] of rateBuckets) {
        if (v.resetAt <= now) rateBuckets.delete(k);
      }
    }
    bucket = { count: 0, resetAt: now + RATE_WINDOW_MS };
    rateBuckets.set(key, bucket);
  }
  bucket.count += 1;
  return {
    limited: bucket.count > MAX_REQUESTS_PER_WINDOW,
    retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  };
}

async function readMessages(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return { error: "Send a valid JSON request." };
  }

  if (!body || typeof body !== "object" || !Array.isArray(body.messages)) {
    return { error: "Send a list of chat messages." };
  }
  if (body.messages.length === 0 || body.messages.length > MAX_INPUT_MESSAGES) {
    return { error: "Please start a new chat and try again." };
  }

  const cleaned = [];
  for (const raw of body.messages) {
    if (
      !raw ||
      (raw.role !== "user" && raw.role !== "assistant") ||
      typeof raw.content !== "string"
    ) {
      return { error: "One of the messages is not valid." };
    }
    const content = raw.content.trim();
    if (!content) return { error: "Message cannot be empty." };
    if (content.length > MAX_MESSAGE_CHARS) {
      return {
        error: `Keep each message under ${MAX_MESSAGE_CHARS} characters.`,
      };
    }
    cleaned.push({ role: raw.role, content });
  }

  if (cleaned[cleaned.length - 1].role !== "user") {
    return { error: "The last message must be from the user." };
  }

  // Keep the newest turns within the history and character limits.
  const history = [];
  let total = 0;
  for (let i = cleaned.length - 1; i >= 0; i -= 1) {
    const message = cleaned[i];
    if (history.length >= MAX_HISTORY_MESSAGES) break;
    if (total + message.content.length > MAX_HISTORY_CHARS) break;
    history.unshift(message);
    total += message.content.length;
  }
  while (history.length > 0 && history[0].role !== "user") history.shift();
  if (history.length === 0 || history[history.length - 1].role !== "user") {
    return { error: "The last message must be from the user." };
  }

  return { messages: history };
}

function extractText(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (typeof part?.text === "string") return part.text;
        return "";
      })
      .join("");
  }
  return "";
}

function mapUpstreamError(error) {
  const status = Number(error?.status ?? error?.statusCode ?? 0);
  if (status === 429) {
    return {
      status: 429,
      message:
        "CampusZen AI is busy right now. Please wait a moment and try again.",
    };
  }
  if (status === 401 || status === 403) {
    return {
      status: 502,
      message:
        "CampusZen AI could not sign in to the AI service. Check FREEAI_API_KEY.",
    };
  }
  if (
    error?.name === "APIConnectionTimeoutError" ||
    error?.name === "AbortError"
  ) {
    return {
      status: 504,
      message: "CampusZen AI took too long to answer. Please try again.",
    };
  }
  return {
    status: 502,
    message:
      "CampusZen AI could not answer right now. Please try again in a moment.",
  };
}

export async function POST(request) {
  const apiKey = process.env.FREEAI_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse(
      "CampusZen AI is not set up yet. Add FREEAI_API_KEY to frontend/.env and restart the server.",
      503,
    );
  }

  const limit = checkRateLimit(getClientKey(request));
  if (limit.limited) {
    return errorResponse(
      "You are sending messages too quickly. Please wait a moment and try again.",
      429,
      { "Retry-After": String(limit.retryAfter) },
    );
  }

  const parsed = await readMessages(request);
  if (parsed.error) return errorResponse(parsed.error, 400);

  const upstreamAbort = new AbortController();
  const onAbort = () => upstreamAbort.abort();
  request.signal.addEventListener("abort", onAbort, { once: true });

  let upstream;
  try {
    const freeai = new OpenAI({
      baseURL: FREEAI_BASE_URL,
      apiKey,
      timeout: 45_000,
      maxRetries: 1,
    });

    upstream = await freeai.chat.completions.create(
      {
        model: FREEAI_MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...parsed.messages,
        ],
        stream: true,
      },
      { signal: upstreamAbort.signal },
    );
  } catch (error) {
    request.signal.removeEventListener("abort", onAbort);
    if (request.signal.aborted) return errorResponse("Request cancelled.", 499);
    console.error("[ai] FreeAI request failed", {
      status: Number(error?.status ?? error?.statusCode ?? 0),
      name: error?.name,
      message: error?.message,
      code: error?.code,
    });
    const mapped = mapUpstreamError(error);
    return errorResponse(mapped.message, mapped.status);
  }

  const encoder = new TextEncoder();

  const body = new ReadableStream({
    async start(controller) {
      let closed = false;

      const send = (payload) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
          );
        } catch {
          closed = true;
        }
      };

      try {
        // Some OpenAI-compatible providers ignore stream:true. Fall back to
        // one delta so the client still answers instead of hanging.
        if (typeof upstream?.[Symbol.asyncIterator] !== "function") {
          const answer = extractText(
            upstream?.choices?.[0]?.message?.content,
          ).trim();
          if (!answer) {
            send({
              type: "error",
              error: "CampusZen AI returned an empty answer. Please try again.",
            });
            return;
          }
          send({ type: "delta", text: answer });
          send({ type: "done" });
          return;
        }

        let fullText = "";
        for await (const chunk of upstream) {
          if (closed || upstreamAbort.signal.aborted) break;
          const delta = extractText(chunk?.choices?.[0]?.delta?.content);
          if (delta) {
            fullText += delta;
            send({ type: "delta", text: delta });
          }
        }

        if (!fullText.trim()) {
          send({
            type: "error",
            error: "CampusZen AI returned an empty answer. Please try again.",
          });
          return;
        }
        send({ type: "done" });
      } catch (error) {
        if (upstreamAbort.signal.aborted) return;
        console.error("[ai] FreeAI stream failed", {
          name: error?.name,
          message: error?.message,
          code: error?.code,
        });
        send({
          type: "error",
          error: "CampusZen AI stopped answering. Please try again.",
        });
      } finally {
        request.signal.removeEventListener("abort", onAbort);
        try {
          controller.close();
        } catch {
          // The client may already have closed the stream.
        }
      }
    },
    cancel() {
      upstreamAbort.abort();
      request.signal.removeEventListener("abort", onAbort);
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
