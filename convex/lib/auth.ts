import type { MutationCtx, QueryCtx } from "../_generated/server";

type AuthCtx = QueryCtx | MutationCtx;

/** Returns the authenticated Clerk user identity or throws. */
export async function getIdentity(ctx: AuthCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Not authenticated");
  }
  return identity;
}

/** Returns org membership for the signed-in Clerk user. */
export async function getMembership(ctx: AuthCtx) {
  const identity = await getIdentity(ctx);
  const membership = await ctx.db
    .query("organizationMembers")
    .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", identity.subject))
    .unique();

  if (!membership) {
    throw new Error("No organization membership found");
  }

  return { identity, membership };
}

/** Ensures the signed-in user is a manager. */
export async function requireManager(ctx: AuthCtx) {
  const result = await getMembership(ctx);
  if (result.membership.role !== "manager") {
    throw new Error("Only managers can perform this action");
  }
  return result;
}
