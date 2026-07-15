import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { getMembership, requireManager } from "./lib/auth";

async function getOrganizationBySlug(ctx: { db: any }, slug: string) {
  const normalized = slug.trim().toLowerCase();
  return await ctx.db
    .query("organizations")
    .withIndex("by_slug", (q: any) => q.eq("slug", normalized))
    .unique();
}

export const getOrCreateConversation = mutation({
  args: {
    slug: v.string(),
    visitorSessionId: v.string(),
  },
  handler: async (ctx, args) => {
    const organization = await getOrganizationBySlug(ctx, args.slug);
    if (!organization) {
      throw new Error("Organization not found");
    }

    const existing = await ctx.db
      .query("conversations")
      .withIndex("by_visitorSessionId", (q) =>
        q.eq("visitorSessionId", args.visitorSessionId),
      )
      .collect();

    const orgConversation = existing.find(
      (c) => c.organizationId === organization._id,
    );

    if (orgConversation) {
      return orgConversation;
    }

    const now = Date.now();
    const conversationId = await ctx.db.insert("conversations", {
      organizationId: organization._id,
      visitorSessionId: args.visitorSessionId,
      status: "ai",
      createdAt: now,
      updatedAt: now,
    });

    return await ctx.db.get("conversations", conversationId);
  },
});

export const sendVisitorMessage = mutation({
  args: {
    slug: v.string(),
    conversationId: v.id("conversations"),
    visitorSessionId: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const organization = await getOrganizationBySlug(ctx, args.slug);
    if (!organization) {
      throw new Error("Organization not found");
    }

    const conversation = await ctx.db.get("conversations", args.conversationId);
    if (
      !conversation ||
      conversation.organizationId !== organization._id ||
      conversation.visitorSessionId !== args.visitorSessionId
    ) {
      throw new Error("Conversation not found");
    }

    const body = args.body.trim();
    if (!body) {
      throw new Error("Message cannot be empty");
    }

    const now = Date.now();
    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      sender: "visitor",
      body,
      createdAt: now,
    });

    await ctx.db.patch(args.conversationId, { updatedAt: now });

    await ctx.scheduler.runAfter(0, internal.ai.generateAssistantReply, {
      conversationId: args.conversationId,
      organizationId: organization._id,
      question: body,
    });

    return { ok: true };
  },
});

export const listConversations = query({
  args: {},
  handler: async (ctx) => {
    try {
      const { membership } = await getMembership(ctx);
      const conversations = await ctx.db
        .query("conversations")
        .withIndex("by_organizationId", (q) =>
          q.eq("organizationId", membership.organizationId),
        )
        .collect();

      return conversations.sort((a, b) => b.updatedAt - a.updatedAt);
    } catch {
      return [];
    }
  },
});

export const assignConversation = mutation({
  args: {
    conversationId: v.id("conversations"),
    assignedAgentId: v.optional(v.id("organizationMembers")),
  },
  handler: async (ctx, args) => {
    const { membership } = await requireManager(ctx);
    const conversation = await ctx.db.get("conversations", args.conversationId);

    if (
      !conversation ||
      conversation.organizationId !== membership.organizationId
    ) {
      throw new Error("Conversation not found");
    }

    await ctx.db.patch(args.conversationId, {
      assignedAgentId: args.assignedAgentId,
      status: args.assignedAgentId ? "assigned" : conversation.status,
      updatedAt: Date.now(),
    });

    return await ctx.db.get("conversations", args.conversationId);
  },
});
