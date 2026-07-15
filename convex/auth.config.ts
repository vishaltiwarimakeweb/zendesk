// Clerk JWT issuer — set CLERK_JWT_ISSUER_DOMAIN in Convex dashboard (Frontend API URL).
const clerkDomain = process.env.CLERK_JWT_ISSUER_DOMAIN;

export default {
  providers: clerkDomain
    ? [
        {
          domain: clerkDomain,
          applicationID: "convex",
        },
      ]
    : [],
};
