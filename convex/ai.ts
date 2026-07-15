"use node";

import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { buildKbContext } from "./lib/kbRetrieval";
import { generateKnowledgeBaseAnswer, FALLBACK_ANSWER } from "./lib/assistant";

export const generateAssistantReply = internalAction({
  args: {
    conversationId: v.id("conversations"),
    organizationId: v.id("organizations"),
    question: v.string(),
  },
  handler: async (ctx, args) => {
    const articles = await ctx.runQuery(
      internal.knowledgeBase.getArticlesForOrganization,
      {
        organizationId: args.organizationId,
      },
    );

    const context = buildKbContext(articles, args.question);
    let answer: string;

    if (!context) {
      answer = FALLBACK_ANSWER;
    } else {
      answer = await generateKnowledgeBaseAnswer(context, args.question);
    }

    await ctx.runMutation(internal.messages.saveAssistantMessage, {
      conversationId: args.conversationId,
      body: answer,
    });
  },
});
