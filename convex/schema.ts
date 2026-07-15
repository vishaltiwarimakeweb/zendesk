import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  organizations: defineTable({
    name: v.string(),
    slug: v.string(),
    clerkOrgId: v.string(),
    plan: v.union(v.literal("free"), v.literal("pro"), v.literal("enterprise")),
    managerClerkId: v.string(),
    widgetTitle: v.string(),
    widgetDelaySeconds: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_managerClerkId", ["managerClerkId"])
    .index("by_clerkOrgId", ["clerkOrgId"]),

  organizationMembers: defineTable({
    organizationId: v.id("organizations"),
    clerkUserId: v.string(),
    role: v.union(v.literal("manager"), v.literal("agent")),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organizationId", ["organizationId"])
    .index("by_clerkUserId", ["clerkUserId"]),

  pendingAgentInvitations: defineTable({
    organizationId: v.id("organizations"),
    email: v.string(),
    clerkInvitationId: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organizationId", ["organizationId"])
    .index("by_organizationId_email", ["organizationId", "email"]),

  knowledgeBaseArticles: defineTable({
    organizationId: v.id("organizations"),
    title: v.string(),
    content: v.string(),
    createdByClerkId: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_organizationId", ["organizationId"]),

  conversations: defineTable({
    organizationId: v.id("organizations"),
    visitorSessionId: v.string(),
    status: v.union(
      v.literal("open"),
      v.literal("ai"),
      v.literal("assigned"),
      v.literal("resolved"),
    ),
    assignedAgentId: v.optional(v.id("organizationMembers")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_organizationId", ["organizationId"])
    .index("by_visitorSessionId", ["visitorSessionId"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    sender: v.union(
      v.literal("visitor"),
      v.literal("assistant"),
      v.literal("agent"),
      v.literal("system"),
    ),
    senderName: v.optional(v.string()),
    body: v.string(),
    createdAt: v.number(),
  }).index("by_conversationId", ["conversationId"]),

  leads: defineTable({
    organizationId: v.id("organizations"),
    visitorSessionId: v.optional(v.string()),
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    status: v.union(
      v.literal("to_be_contacted"),
      v.literal("contacted"),
      v.literal("negotiating"),
      v.literal("converted"),
      v.literal("failed"),
    ),
    lastUpdatedByMemberId: v.optional(v.id("organizationMembers")),
    source: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_organizationId", ["organizationId"]),

  tickets: defineTable({
    organizationId: v.id("organizations"),
    conversationId: v.id("conversations"),
    title: v.string(),
    description: v.string(),
    status: v.union(v.literal("pending"), v.literal("resolved")),
    assignedTo: v.optional(v.id("organizationMembers")),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_organizationId", ["organizationId"]),
});
