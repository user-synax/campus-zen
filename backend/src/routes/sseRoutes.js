import { Router } from "express";
import { verifyAccessToken } from "../utils/jwt.js";
import { User } from "../models/User.js";
import { Conversation } from "../models/Conversation.js";

const router = Router();

// Multi-tab safe: userId -> Set<res>
const sseClients = new Map();

// Replay buffer: userId -> [{ id, event, data }] (last 100, in-memory)
const replayBuffers = new Map();
let eventSeq = 0;
const REPLAY_LIMIT = 100;

function bufferEvent(userId, event, data) {
  const id = String(++eventSeq);
  const key = String(userId);
  const arr = replayBuffers.get(key) || [];
  arr.push({ id, event, data });
  if (arr.length > REPLAY_LIMIT) arr.splice(0, arr.length - REPLAY_LIMIT);
  replayBuffers.set(key, arr);
  return id;
}

function writeEvent(res, id, event, data) {
  res.write(`id: ${id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function broadcast(userId, event, data) {
  const key = String(userId);
  const id = bufferEvent(key, event, data);
  const clients = sseClients.get(key);
  if (!clients || clients.size === 0) return;
  for (const res of [...clients]) {
    try {
      writeEvent(res, id, event, data);
    } catch {
      clients.delete(res);
    }
  }
  if (clients.size === 0) sseClients.delete(key);
}

// DM presence: on the 0->1 / 1->0 connection transitions, tell everyone
// this user has ever conversed with so their chat list dot flips instantly
// instead of waiting for a poll.
async function notifyChatPresence(userId, online) {
  try {
    const conversations = await Conversation.find({ participants: userId })
      .select("participants")
      .lean();
    const others = new Set();
    for (const conversation of conversations) {
      for (const id of conversation.participants) {
        if (String(id) !== String(userId)) others.add(String(id));
      }
    }
    for (const otherId of others) {
      broadcast(otherId, "chat:presence", { userId, online });
    }
  } catch {}
}

// Auth for EventSource: cookies (same-origin) OR ?token= / Authorization Bearer
// (cross-origin EventSource can't set custom headers and may not send cookies).
async function protectSSE(req, res, next) {
  try {
    const fromCookie = req.cookies?.accessToken;
    const fromQuery = typeof req.query?.token === "string" ? req.query.token : null;
    const fromHeader = (req.headers.authorization || "").startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : null;
    const token = fromCookie || fromQuery || fromHeader;
    if (!token) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: false, message: "Not authenticated" }));
      return;
    }
    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: false, message: "Invalid session" }));
      return;
    }
    const user = await User.findById(decoded.id).select("_id isEmailVerified isBanned collegeSlug");
    if (!user) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: false, message: "User no longer exists" }));
      return;
    }
    if (!user.isEmailVerified) {
      res.writeHead(403, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: false, code: "EMAIL_NOT_VERIFIED", message: "Verify your email to continue" }));
      return;
    }
    if (user.isBanned) {
      res.writeHead(403, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: false, code: "ACCOUNT_BANNED", message: "This account has been permanently banned" }));
      return;
    }
    req.user = user;
    // Presence (active-now strip) keys off the member's own college.
    req.collegeSlug = user.collegeSlug || null;
    next();
  } catch {
    res.writeHead(401, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ success: false, message: "Not authenticated" }));
  }
}

/**
 * SSE endpoint for real-time updates.
 * Client connects with: new EventSource(`/api/events?token=${accessToken}`, { withCredentials: true })
 * Server pushes events: notification, unread-count, post:update, follow:update,
 * chat:message, chat:read, chat:typing
 * Supports Last-Event-ID replay for reconnects (in-memory, last 100/user).
 */
async function handleSSE(req, res) {
  const userId = req.user._id.toString();

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  // Replay missed events on reconnect
  const lastId = req.headers["last-event-id"];
  if (lastId) {
    const buf = replayBuffers.get(userId) || [];
    const idx = buf.findIndex((e) => e.id === String(lastId));
    const missed = idx >= 0 ? buf.slice(idx + 1) : buf;
    for (const e of missed) writeEvent(res, e.id, e.event, e.data);
  }

  const connectedId = bufferEvent(userId, "connected", { userId, timestamp: Date.now() });
  res.write(`id: ${connectedId}\nevent: connected\ndata: ${JSON.stringify({ userId, timestamp: Date.now() })}\n\n`);

  let set = sseClients.get(userId);
  if (!set) {
    set = new Set();
    sseClients.set(userId, set);
  }
  set.add(res);
  if (set.size === 1) notifyChatPresence(userId, true).catch(() => {});

  // College presence: this tab counts the user "online" on their college
  // page's active-now strip, and receives updates for it until it closes.
  const slug = req.collegeSlug;
  const presenceService = slug
    ? (await import("../services/presenceService.js")).presenceService
    : null;
  if (presenceService) {
    presenceService.addListener(res, slug);
    presenceService.join(userId, slug).catch(() => {});
  }

  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat\n\n`);
    } catch {
      cleanup();
    }
  }, 25_000);

  // One shared teardown for stream close + dead heartbeats.
  let closed = false;
  function cleanup() {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    set.delete(res);
    if (set.size === 0) {
      sseClients.delete(userId);
      notifyChatPresence(userId, false).catch(() => {});
    }
    if (presenceService) {
      presenceService.removeListener(res, slug);
      presenceService.leave(userId, slug).catch(() => {});
    }
  }

  req.on("close", cleanup);
}

// Primary route: /api/events  (mounted at /api/events)
// Alias: /api/events/events (legacy frontend path — kept for compat)
router.get("/", protectSSE, handleSSE);
router.get("/events", protectSSE, handleSSE);

/**
 * Push a notification event to a specific user (all tabs).
 */
export function pushNotification(userId, data) {
  broadcast(userId, "notification", data);
}

/**
 * Push updated unread count to a specific user (all tabs).
 */
export function pushUnreadCount(userId, count) {
  broadcast(userId, "unread-count", { count });
}

/**
 * Push live post count update to post author + interested viewers.
 * Frontend patches feed/post caches without refetch.
 */
export function pushPostUpdate(userId, data) {
  broadcast(userId, "post:update", data);
}

/**
 * Push live follow count update.
 */
export function pushFollowUpdate(userId, data) {
  broadcast(userId, "follow:update", data);
}

export function pushChatMessage(userId, data) {
  broadcast(userId, "chat:message", data);
}

export function pushChatRead(userId, data) {
  broadcast(userId, "chat:read", data);
}

export function pushChatTyping(userId, data) {
  broadcast(userId, "chat:typing", data);
}

/**
 * Get stats about active SSE connections (for monitoring).
 */
export function getSseStats() {
  let connections = 0;
  for (const s of sseClients.values()) connections += s.size;
  return { activeUsers: sseClients.size, activeConnections: connections };
}

export function isUserOnline(userId) {
  const clients = sseClients.get(String(userId));
  return Boolean(clients && clients.size > 0);
}

export default router;
