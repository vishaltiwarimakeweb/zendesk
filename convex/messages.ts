import { query, internalMutation, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getMembership } from "./lib/auth";

export const listMessages = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversationId", (q) =>
        q.eq("conversationId", args.conversationId),
      )
      .collect();

    return messages.sort((a, b) => a.createdAt - b.createdAt);
  },
});

export const saveAssistantMessage = internalMutation({
  args: {
    conversationId: v.id("conversations"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      sender: "assistant",
      body: args.body,
      createdAt: now,
    });
    await ctx.db.patch(args.conversationId, { updatedAt: now });
  },
});

export const sendAgentReply = mutation({
  args: {
    conversationId: v.id("conversations"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const { membership } = await getMembership(ctx);
    const body = args.body.trim();

    if (!body) {
      throw new Error("Message cannot be empty");
    }

    const conversation = await ctx.db.get("conversations", args.conversationId);
    if (
      !conversation ||
      conversation.organizationId !== membership.organizationId
    ) {
      throw new Error("Conversation not found");
    }

    const now = Date.now();
    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      sender: "agent",
      senderName: membership.role === "manager" ? "Manager" : "Agent",
      body,
      createdAt: now,
    });

    await ctx.db.patch(args.conversationId, {
      status: "assigned",
      updatedAt: now,
    });

    return { ok: true };
  },
});
