import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getMembership, requireManager } from "./lib/auth";
import { PAGE_SIZE } from "./organizations";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const listLeads = query({
  args: { page: v.optional(v.number()) },
  handler: async (ctx, args) => {
    try {
      const { membership } = await getMembership(ctx);
      const page = Math.max(0, args.page ?? 0);

      const leads = await ctx.db
        .query("leads")
        .withIndex("by_organizationId", (q) =>
          q.eq("organizationId", membership.organizationId),
        )
        .collect();

      const sorted = leads.sort((a, b) => b.createdAt - a.createdAt);
      const start = page * PAGE_SIZE;

      return {
        leads: sorted.slice(start, start + PAGE_SIZE),
        total: sorted.length,
        page,
        totalPages: Math.max(1, Math.ceil(sorted.length / PAGE_SIZE)),
      };
    } catch {
      return { leads: [], total: 0, page: 0, totalPages: 1 };
    }
  },
});

export const createLead = mutation({
  args: {
    slug: v.string(),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    visitorSessionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const slug = args.slug.trim().toLowerCase();
    const organization = await ctx.db
      .query("organizations")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();

    if (!organization) {
      throw new Error("Organization not found");
    }

    const name = args.name.trim();
    const email = args.email.trim();

    if (name.length < 2) {
      throw new Error("Name must be at least 2 characters");
    }
    if (!emailRegex.test(email)) {
      throw new Error("Please enter a valid email address");
    }

    const now = Date.now();
    const leadId = await ctx.db.insert("leads", {
      organizationId: organization._id,
      visitorSessionId: args.visitorSessionId,
      name,
      email,
      phone: args.phone?.trim() || undefined,
      status: "to_be_contacted",
      source: "widget",
      createdAt: now,
      updatedAt: now,
    });

    return await ctx.db.get("leads", leadId);
  },
});

export const updateLeadStatus = mutation({
  args: {
    leadId: v.id("leads"),
    status: v.union(
      v.literal("to_be_contacted"),
      v.literal("contacted"),
      v.literal("negotiating"),
      v.literal("converted"),
      v.literal("failed"),
    ),
  },
  handler: async (ctx, args) => {
    const { membership } = await getMembership(ctx);
    const lead = await ctx.db.get("leads", args.leadId);

    if (!lead || lead.organizationId !== membership.organizationId) {
      throw new Error("Lead not found");
    }

    await ctx.db.patch(args.leadId, {
      status: args.status,
      lastUpdatedByMemberId: membership._id,
      updatedAt: Date.now(),
    });

    return await ctx.db.get("leads", args.leadId);
  },
});

export const deleteLead = mutation({
  args: { leadId: v.id("leads") },
  handler: async (ctx, args) => {
    const { membership } = await requireManager(ctx);
    const lead = await ctx.db.get("leads", args.leadId);

    if (!lead || lead.organizationId !== membership.organizationId) {
      throw new Error("Lead not found");
    }

    await ctx.db.delete(args.leadId);
  },
});
