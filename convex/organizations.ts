import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getIdentity, getMembership, requireManager } from "./lib/auth";

const PAGE_SIZE = 10;
const AGENT_LIMITS = {
  free: 2,
  pro: 20,
  enterprise: null,
} as const;

export const getMyOrganization = query({
  args: {},
  handler: async (ctx) => {
    try {
      const { membership } = await getMembership(ctx);
      return await ctx.db.get("organizations", membership.organizationId);
    } catch {
      return null;
    }
  },
});

export const getPublicOrganizationBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const slug = args.slug.trim().toLowerCase();
    if (!slug) {
      return null;
    }

    return await ctx.db
      .query("organizations")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
  },
});

export const getDashboardStats = query({
  args: {},
  handler: async (ctx) => {
    try {
      const { membership } = await getMembership(ctx);
      const orgId = membership.organizationId;

      const [leads, conversations, articles] = await Promise.all([
        ctx.db
          .query("leads")
          .withIndex("by_organizationId", (q) => q.eq("organizationId", orgId))
          .collect(),
        ctx.db
          .query("conversations")
          .withIndex("by_organizationId", (q) => q.eq("organizationId", orgId))
          .collect(),
        ctx.db
          .query("knowledgeBaseArticles")
          .withIndex("by_organizationId", (q) => q.eq("organizationId", orgId))
          .collect(),
      ]);

      const openConversations = conversations.filter(
        (c) => c.status === "open" || c.status === "ai",
      ).length;

      return {
        leadsCount: leads.length,
        conversationsCount: conversations.length,
        openConversationsCount: openConversations,
        articlesCount: articles.length,
      };
    } catch {
      return null;
    }
  },
});

export const createOrganization = mutation({
  args: {
    name: v.string(),
    slug: v.string(),
    clerkOrgId: v.string(),
    plan: v.union(v.literal("free"), v.literal("pro"), v.literal("enterprise")),
    widgetTitle: v.string(),
    widgetDelaySeconds: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await getIdentity(ctx);
    const name = args.name.trim();
    const slug = args.slug.trim().toLowerCase();

    if (name.length < 2) {
      throw new Error("Organization name must be at least 2 characters");
    }
    if (!/^[a-z0-9-]+$/.test(slug)) {
      throw new Error("Slug must be lowercase letters, numbers, and hyphens only");
    }

    const existingMember = await ctx.db
      .query("organizationMembers")
      .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", identity.subject))
      .unique();

    if (existingMember) {
      return await ctx.db.get("organizations", existingMember.organizationId);
    }

    const slugTaken = await ctx.db
      .query("organizations")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();

    if (slugTaken) {
      throw new Error("This workspace slug is already taken");
    }

    const now = Date.now();
    const organizationId = await ctx.db.insert("organizations", {
      name,
      slug,
      clerkOrgId: args.clerkOrgId,
      plan: args.plan,
      managerClerkId: identity.subject,
      widgetTitle: args.widgetTitle.trim() || "How can we help?",
      widgetDelaySeconds: Math.max(5, Math.min(args.widgetDelaySeconds, 40)),
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("organizationMembers", {
      organizationId,
      clerkUserId: identity.subject,
      role: "manager",
      name: identity.name ?? undefined,
      email: identity.email ?? undefined,
      createdAt: now,
      updatedAt: now,
    });

    return await ctx.db.get("organizations", organizationId);
  },
});

export const listMembers = query({
  args: {},
  handler: async (ctx) => {
    try {
      const { membership } = await getMembership(ctx);
      return await ctx.db
        .query("organizationMembers")
        .withIndex("by_organizationId", (q) =>
          q.eq("organizationId", membership.organizationId),
        )
        .collect();
    } catch {
      return [];
    }
  },
});

export const reserveAgentInvitation = mutation({
  args: {
    clerkOrgId: v.string(),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const { membership } = await requireManager(ctx);
    const organization = await ctx.db.get(
      "organizations",
      membership.organizationId,
    );
    const email = args.email.trim().toLowerCase();

    if (!organization || organization.clerkOrgId !== args.clerkOrgId) {
      throw new Error("Active organization does not match this workspace");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid agent email address");
    }

    const [members, invitations] = await Promise.all([
      ctx.db
        .query("organizationMembers")
        .withIndex("by_organizationId", (q) =>
          q.eq("organizationId", organization._id),
        )
        .collect(),
      ctx.db
        .query("pendingAgentInvitations")
        .withIndex("by_organizationId_email", (q) =>
          q.eq("organizationId", organization._id).eq("email", email),
        )
        .collect(),
    ]);

    if (members.some((member) => member.email?.toLowerCase() === email)) {
      throw new Error("This person is already a workspace member");
    }
    if (invitations.length > 0) {
      throw new Error("An invitation is already pending for this email");
    }

    const limit = AGENT_LIMITS[organization.plan];
    if (limit !== null) {
      const pendingInvitations = await ctx.db
        .query("pendingAgentInvitations")
        .withIndex("by_organizationId", (q) =>
          q.eq("organizationId", organization._id),
        )
        .collect();
      const agentCount = members.filter((member) => member.role === "agent").length;

      if (agentCount + pendingInvitations.length >= limit) {
        throw new Error(
          `${organization.plan === "free" ? "Free" : "Pro"} plans can invite up to ${limit} support agents`,
        );
      }
    }

    const now = Date.now();
    return await ctx.db.insert("pendingAgentInvitations", {
      organizationId: organization._id,
      email,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const confirmAgentInvitation = mutation({
  args: {
    reservationId: v.id("pendingAgentInvitations"),
    clerkInvitationId: v.string(),
  },
  handler: async (ctx, args) => {
    const { membership } = await requireManager(ctx);
    const reservation = await ctx.db.get(
      "pendingAgentInvitations",
      args.reservationId,
    );

    if (!reservation || reservation.organizationId !== membership.organizationId) {
      throw new Error("Invitation reservation not found");
    }

    await ctx.db.patch(args.reservationId, {
      clerkInvitationId: args.clerkInvitationId,
      updatedAt: Date.now(),
    });
  },
});

export const cancelAgentInvitationReservation = mutation({
  args: { reservationId: v.id("pendingAgentInvitations") },
  handler: async (ctx, args) => {
    const { membership } = await requireManager(ctx);
    const reservation = await ctx.db.get(
      "pendingAgentInvitations",
      args.reservationId,
    );

    if (reservation?.organizationId === membership.organizationId) {
      await ctx.db.delete(args.reservationId);
    }
  },
});

export const syncMembershipFromWebhook = mutation({
  args: {
    secret: v.string(),
    clerkOrgId: v.string(),
    clerkUserId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    role: v.union(v.literal("manager"), v.literal("agent")),
    event: v.union(v.literal("created"), v.literal("deleted")),
  },
  handler: async (ctx, args) => {
    if (
      !process.env.CONVEX_WEBHOOK_SYNC_SECRET ||
      args.secret !== process.env.CONVEX_WEBHOOK_SYNC_SECRET
    ) {
      throw new Error("Unauthorized webhook sync");
    }

    const organization = await ctx.db
      .query("organizations")
      .withIndex("by_clerkOrgId", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .unique();
    if (!organization) return;

    const member = await ctx.db
      .query("organizationMembers")
      .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", args.clerkUserId))
      .unique();

    if (args.event === "deleted") {
      if (member?.organizationId === organization._id) {
        await ctx.db.delete(member._id);
      }
      return;
    }

    const now = Date.now();
    if (member?.organizationId === organization._id) {
      await ctx.db.patch(member._id, {
        email: args.email,
        name: args.name,
        role: args.role,
        updatedAt: now,
      });
    } else if (!member) {
      await ctx.db.insert("organizationMembers", {
        organizationId: organization._id,
        clerkUserId: args.clerkUserId,
        email: args.email,
        name: args.name,
        role: args.role,
        createdAt: now,
        updatedAt: now,
      });
    }

    if (args.email) {
      const reservation = await ctx.db
        .query("pendingAgentInvitations")
        .withIndex("by_organizationId_email", (q) =>
          q
            .eq("organizationId", organization._id)
            .eq("email", args.email!.toLowerCase()),
        )
        .unique();
      if (reservation) await ctx.db.delete(reservation._id);
    }
  },
});

export { PAGE_SIZE };
