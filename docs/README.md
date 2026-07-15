<!-- For Github visitors -->

# Zendesk-style support MVP

This project is an incremental MVP for an AI-powered support workspace built with Next.js, Clerk, and Convex.

## What is implemented

- Clerk-based authentication and protected dashboard routes.
- Workspace onboarding with plan selection and widget configuration.
- Public widget experience with a knowledge-base assistant and lead capture flow.
- Dashboard for knowledge-base management, leads, conversations, and tickets.
- Clerk Organization agent invitations with Free (2), Pro (20), and Enterprise (unlimited) agent limits.
- Convex-backed multi-tenant schema with timestamps.

## Local development

1. Install dependencies with npm install.
2. Copy .env.example to .env.local and fill in the required Clerk, Convex, and LLM values.
3. Run npm run dev.
4. Visit /landing for the public entry point and /dashboard after signing in.

## Verification

The current app builds successfully with npm run build.
