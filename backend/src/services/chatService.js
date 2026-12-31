import { Conversation } from "../models/Conversation.js";
import { Message } from "../models/Message.js";
import { User } from "../models/User.js";
import { blockService } from "./blockService.js";
import { AppError } from "../utils/AppError.js";
import {
  isUserOnline,
  pushChatMessage,
  pushChatRead,
  pushChatTyping,
} from "../routes/sseRoutes.js";

function participantKey(a, b) {
  return [String(a), String(b)].sort().join(":");
}

function publicUser(user) {
  if (!user) return null;
  return {
    _id: user._id,
    fullName: user.fullName,
    username: user.username,
    avatarUrl: user.avatarUrl || null,
    createdAt: user.createdAt || null,
    followersCount: user.followersCount ?? 0,
    isVerified: Boolean(user.isVerified),
    isPro: Boolean(user.isPro),
    isOwner: Boolean(user.isOwner),
    isFoundersBestie: Boolean(user.isFoundersBestie),
  };
}

// Deleted accounts vanish from populate — never hand the client a
// half-empty participant (it rendered as "@undefined"). Deactivated/
// banned accounts stay visible but flagged unavailable.
function participantForViewer(otherUser) {
  if (!otherUser) {
    return {
      _id: null,
      fullName: "Deleted user",
      username: "deleted",
      avatarUrl: null,
      createdAt: null,
      followersCount: 0,
      online: false,
      deleted: true,
    };
  }
  return {
    ...publicUser(otherUser),
    online: isUserOnline(otherUser._id),
    unavailable: Boolean(otherUser.isDeactivated || otherUser.isBanned),
  };
}

function conversationForViewer(conversation, viewerId, otherUser, lastMessage) {
  const unreadValue = conversation.unreadCounts?.get?.(String(viewerId))
    ?? conversation.unreadCounts?.[String(viewerId)]
    ?? 0;
  const unread = Number(unreadValue);
  return {
    _id: conversation._id,
    participant: participantForViewer(otherUser),
    lastMessage: lastMessage
      ? {
          _id: lastMessage._id,
          text: lastMessage.deletedAt ? "Message deleted" : lastMessage.text,
          sender: lastMessage.sender,
          createdAt: lastMessage.createdAt,
        }
      : null,
    lastMessageAt: conversation.lastMessageAt,
    unreadCount: unread,
  };
}

export const chatService = {
  async searchParticipants(viewerId, query, limit = 8) {
    const text = String(query || "").trim();
    if (text.length < 2) return [];
    const blockedIds = await blockService.blockedIdsFor(viewerId);
    const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const users = await User.find({
      _id: { $nin: [viewerId, ...blockedIds] },
      isDeactivated: { $ne: true },
      isBanned: { $ne: true },
      $or: [
        { username: new RegExp(escaped, "i") },
        { fullName: new RegExp(escaped, "i") },
      ],
    })
      .select("fullName username avatarUrl")
      .sort({ fullName: 1 })
      .limit(Math.min(20, Math.max(1, Number(limit))))
      .lean();
    return users.map((user) => publicUser(user));
  },

  async listConversations(viewerId, { page = 1, limit = 30 } = {}) {
    const pg = Math.max(1, Number(page));
    const lim = Math.min(50, Math.max(1, Number(limit)));
    const query = { participants: viewerId, lastMessageAt: { $ne: null } };
    const [conversations, total] = await Promise.all([
      Conversation.find(query)
        .sort({ lastMessageAt: -1 })
        .skip((pg - 1) * lim)
        .limit(lim)
        .populate("participants", "fullName username avatarUrl isDeactivated isBanned createdAt followersCount isVerified isPro isOwner isFoundersBestie")
        .populate("lastMessage", "text sender createdAt deletedAt")
        .lean(),
      Conversation.countDocuments(query),
    ]);
    return {
      conversations: conversations.map((conversation) => {
        const other = conversation.participants.find(
          (user) => user && String(user._id) !== String(viewerId),
        );
        return conversationForViewer(conversation, viewerId, other, conversation.lastMessage);
      }),
      page: pg,
      limit: lim,
      total,
      hasMore: pg * lim < total,
    };
  },

  async getOrCreate(viewerId, participantId) {
    if (String(viewerId) === String(participantId)) {
      throw new AppError("You cannot message yourself.", 400, "SELF_MESSAGE");
    }
    const participant = await User.findById(participantId).select(
      "fullName username avatarUrl isBanned isDeactivated createdAt followersCount isVerified isPro isOwner isFoundersBestie",
    );
    if (!participant || participant.isBanned || participant.isDeactivated) {
      throw new AppError("This user is unavailable.", 404, "USER_NOT_FOUND");
    }
    await blockService.assertNoBlock(viewerId, participantId, "You can't message this account.");
    const key = participantKey(viewerId, participantId);
    let conversation = await Conversation.findOne({ participantKey: key });
    if (!conversation) {
      try {
        conversation = await Conversation.create({
          participants: [viewerId, participantId],
          participantKey: key,
        });
      } catch (error) {
        if (error?.code !== 11000) throw error;
        conversation = await Conversation.findOne({ participantKey: key });
      }
    }
    return {
      conversation,
      participant: { ...publicUser(participant), online: isUserOnline(participant._id) },
    };
  },

  async getMessages(viewerId, conversationId, { page = 1, limit = 50 } = {}) {
    const conversation = await Conversation.findOne({ _id: conversationId, participants: viewerId })
      .populate("participants", "fullName username avatarUrl isDeactivated isBanned createdAt followersCount isVerified isPro isOwner isFoundersBestie")
      .lean();
    if (!conversation) throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
    const pg = Math.max(1, Number(page));
    const lim = Math.min(50, Math.max(1, Number(limit)));
    const [messages, total] = await Promise.all([
      Message.find({ conversation: conversationId })
        .sort({ createdAt: -1 })
        .skip((pg - 1) * lim)
        .limit(lim)
        .populate("sender", "fullName username avatarUrl")
        .populate({
          path: "replyTo",
          select: "text sender deletedAt",
          populate: { path: "sender", select: "fullName username avatarUrl" },
        })
        .lean(),
      Message.countDocuments({ conversation: conversationId }),
    ]);
    const other = conversation.participants.find(
      (user) => user && String(user._id) !== String(viewerId),
    );
    return {
      conversation: {
        _id: conversation._id,
        participant: participantForViewer(other),
      },
      messages: messages.reverse().map((message) => ({
        ...message,
        text: message.deletedAt ? "Message deleted" : message.text,
        sender: publicUser(message.sender),
        isOwn: String(message.sender?._id || message.sender) === String(viewerId),
        replyTo: message.replyTo
          ? {
              _id: message.replyTo._id,
              text: message.replyTo.deletedAt ? "Message deleted" : message.replyTo.text,
              deletedAt: message.replyTo.deletedAt || null,
              sender: message.replyTo.sender
                ? publicUser(message.replyTo.sender)
                : { _id: message.replyTo.sender },
            }
          : null,
      })),
      page: pg,
      limit: lim,
      total,
      hasMore: pg * lim < total,
    };
  },

  async sendMessage(viewerId, conversationId, text, replyToId = null) {
    const conversation = await Conversation.findOne({ _id: conversationId, participants: viewerId });
    if (!conversation) throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
    const recipientId = conversation.participants.find((id) => String(id) !== String(viewerId));
    // Independent checks run together — every sequential round-trip here
    // is delivery latency for the recipient.
    const [, recipient, replyParent] = await Promise.all([
      blockService.assertNoBlock(viewerId, recipientId, "You can't message this account."),
      User.findById(recipientId).select("_id isBanned isDeactivated"),
      replyToId
        ? Message.findOne({ _id: replyToId, conversation: conversationId })
            .select("text sender deletedAt")
            .lean()
        : null,
    ]);
    if (!recipient || recipient.isBanned || recipient.isDeactivated) {
      throw new AppError("This user is unavailable.", 404, "USER_NOT_FOUND");
    }
    if (replyToId && !replyParent) {
      throw new AppError("Message to reply to not found.", 404, "REPLY_NOT_FOUND");
    }
    const message = await Message.create({
      conversation: conversationId,
      sender: viewerId,
      recipient: recipientId,
      text: String(text).trim(),
      replyTo: replyParent?._id || null,
    });
    const replyTo = replyParent
      ? {
          _id: replyParent._id,
          text: replyParent.deletedAt ? "Message deleted" : replyParent.text,
          deletedAt: replyParent.deletedAt || null,
          sender: { _id: replyParent.sender },
        }
      : null;
    const payload = {
      _id: message._id,
      conversationId: conversation._id,
      text: message.text,
      sender: { _id: viewerId },
      recipient: recipientId,
      replyTo,
      createdAt: message.createdAt,
    };
    // Push before the conversation bookkeeping save: the recipient sees
    // the message one round-trip earlier.
    pushChatMessage(recipientId, payload);
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = message.createdAt;
    const unreadKey = String(recipientId);
    conversation.unreadCounts.set(unreadKey, Number(conversation.unreadCounts.get(unreadKey) || 0) + 1);
    await conversation.save();
    return { ...payload, isOwn: true };
  },

  async markRead(viewerId, conversationId) {
    const conversation = await Conversation.findOne({ _id: conversationId, participants: viewerId });
    if (!conversation) throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
    const changed = await Message.updateMany(
      { conversation: conversationId, recipient: viewerId, readAt: null },
      { $set: { readAt: new Date() } },
    );
    conversation.unreadCounts.set(String(viewerId), 0);
    await conversation.save();
    if (changed.modifiedCount > 0) {
      const otherId = conversation.participants.find((id) => String(id) !== String(viewerId));
      pushChatRead(otherId, { conversationId, readerId: viewerId });
    }
    return { marked: changed.modifiedCount };
  },

  async deleteMessage(viewerId, messageId) {
    const message = await Message.findOne({ _id: messageId, sender: viewerId });
    if (!message) throw new AppError("Message not found.", 404, "MESSAGE_NOT_FOUND");
    if (!message.deletedAt) {
      message.deletedAt = new Date();
      message.text = "Message deleted";
      await message.save();
    }
    return { _id: message._id, conversationId: message.conversation, deletedAt: message.deletedAt };
  },

  async setTyping(viewerId, conversationId, isTyping) {
    const conversation = await Conversation.findOne({ _id: conversationId, participants: viewerId }).select("participants");
    if (!conversation) throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
    const recipientId = conversation.participants.find((id) => String(id) !== String(viewerId));
    pushChatTyping(recipientId, { conversationId, userId: viewerId, isTyping: Boolean(isTyping) });
    return { isTyping: Boolean(isTyping) };
  },
};
