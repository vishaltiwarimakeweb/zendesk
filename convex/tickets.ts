import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getMembership } from "./lib/auth";

export const listTickets = query({
  args: {},
  handler: async (ctx) => {
    try {
      const { membership } = await getMembership(ctx);
      const tickets = await ctx.db
        .query("tickets")
        .withIndex("by_organizationId", (q) =>
          q.eq("organizationId", membership.organizationId),
        )
        .collect();

      return tickets.sort((a, b) => b.createdAt - a.createdAt);
    } catch {
      return [];
    }
  },
});

export const createTicket = mutation({
  args: {
    conversationId: v.id("conversations"),
    title: v.string(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const { membership } = await getMembership(ctx);
    const title = args.title.trim();
    const description = args.description.trim();

    if (!title || !description) {
      throw new Error("Title and description are required");
    }

    const conversation = await ctx.db.get("conversations", args.conversationId);
    if (
      !conversation ||
      conversation.organizationId !== membership.organizationId
    ) {
      throw new Error("Conversation not found");
    }

    const now = Date.now();
    const ticketId = await ctx.db.insert("tickets", {
      organizationId: membership.organizationId,
      conversationId: args.conversationId,
      title,
      description,
      status: "pending",
      // Keep ticket ownership aligned with the conversation handoff.
      assignedTo: conversation.assignedAgentId,
      createdAt: now,
      updatedAt: now,
    });

    return await ctx.db.get("tickets", ticketId);
  },
});

export const updateTicketStatus = mutation({
  args: {
    ticketId: v.id("tickets"),
    status: v.union(v.literal("pending"), v.literal("resolved")),
  },
  handler: async (ctx, args) => {
    const { membership } = await getMembership(ctx);
    const ticket = await ctx.db.get("tickets", args.ticketId);

    if (!ticket || ticket.organizationId !== membership.organizationId) {
      throw new Error("Ticket not found");
    }

    if (
      membership.role !== "manager" &&
      ticket.assignedTo !== membership._id
    ) {
      throw new Error("Only the assigned agent can update this ticket");
    }

    await ctx.db.patch(args.ticketId, {
      status: args.status,
      updatedAt: Date.now(),
    });

    return await ctx.db.get("tickets", args.ticketId);
  },
});
