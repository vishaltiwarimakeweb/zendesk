import { query, mutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { getMembership, requireManager } from "./lib/auth";
import { PAGE_SIZE } from "./organizations";

export const listKnowledgeBaseArticles = query({
  args: { page: v.optional(v.number()) },
  handler: async (ctx, args) => {
    try {
      const { membership } = await getMembership(ctx);
      const page = Math.max(0, args.page ?? 0);

      const articles = await ctx.db
        .query("knowledgeBaseArticles")
        .withIndex("by_organizationId", (q) =>
          q.eq("organizationId", membership.organizationId),
        )
        .collect();

      const sorted = articles.sort((a, b) => b.createdAt - a.createdAt);
      const start = page * PAGE_SIZE;

      return {
        articles: sorted.slice(start, start + PAGE_SIZE),
        total: sorted.length,
        page,
        totalPages: Math.max(1, Math.ceil(sorted.length / PAGE_SIZE)),
      };
    } catch {
      return { articles: [], total: 0, page: 0, totalPages: 1 };
    }
  },
});

export const createKnowledgeBaseArticle = mutation({
  args: {
    title: v.string(),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const { identity, membership } = await requireManager(ctx);
    const title = args.title.trim();
    const content = args.content.trim();

    if (!title || !content) {
      throw new Error("Title and content are required");
    }

    const now = Date.now();
    const articleId = await ctx.db.insert("knowledgeBaseArticles", {
      organizationId: membership.organizationId,
      title,
      content,
      createdByClerkId: identity.subject,
      createdAt: now,
      updatedAt: now,
    });

    return await ctx.db.get("knowledgeBaseArticles", articleId);
  },
});

export const updateKnowledgeBaseArticle = mutation({
  args: {
    articleId: v.id("knowledgeBaseArticles"),
    title: v.string(),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const { membership } = await requireManager(ctx);
    const article = await ctx.db.get("knowledgeBaseArticles", args.articleId);

    if (!article || article.organizationId !== membership.organizationId) {
      throw new Error("Article not found");
    }

    const title = args.title.trim();
    const content = args.content.trim();
    if (!title || !content) {
      throw new Error("Title and content are required");
    }

    await ctx.db.patch(args.articleId, {
      title,
      content,
      updatedAt: Date.now(),
    });

    return await ctx.db.get("knowledgeBaseArticles", args.articleId);
  },
});

export const deleteKnowledgeBaseArticle = mutation({
  args: { articleId: v.id("knowledgeBaseArticles") },
  handler: async (ctx, args) => {
    const { membership } = await requireManager(ctx);
    const article = await ctx.db.get("knowledgeBaseArticles", args.articleId);

    if (!article || article.organizationId !== membership.organizationId) {
      throw new Error("Article not found");
    }

    await ctx.db.delete(args.articleId);
  },
});

export const getArticlesForOrganization = internalQuery({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("knowledgeBaseArticles")
      .withIndex("by_organizationId", (q) =>
        q.eq("organizationId", args.organizationId),
      )
      .collect();
  },
});
