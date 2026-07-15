<!-- Constantly expanding after implementing every feature -->

# How the app works

## Current MVP foundation

The application now provides a polished Clerk-authenticated workspace with a public widget surface and a protected dashboard surface. Visitors can interact with a knowledge-base-powered assistant inside the widget experience, while managers can create knowledge-base articles, review leads, and create support tickets from the dashboard.

## Main flows

1. Manager onboarding creates a workspace and prepares the widget configuration.
2. The dashboard lets managers manage articles, review leads, update lead follow-up status, inspect conversations, create tickets, invite support agents, and view workspace members.
3. The onboarding flow validates workspace details before creating the initial organization and redirects managers into the dashboard.
4. The dashboard inbox shows a conversation thread, lets agents reply directly, and supports assigning conversations to team members. Tickets inherit that conversation owner; managers and the assigned agent can update the ticket status.
5. The widget surface starts a visitor conversation and sends the visitor message into the support workflow using Convex-backed conversations and messages.
6. The public embed route exposes the same widget experience at /embed/[slug] for website embedding.
7. The assistant replies from the knowledge base using an AI fallback chain that prefers OpenAI, Gemini, and Groq.
8. Managers invite agents through Clerk Organizations. Convex reserves a plan seat before the invitation is sent, and verified Clerk membership webhooks synchronize accepted and removed members.

## Key modules

- Authentication and route protection via Clerk and the Next.js proxy.
- Multi-tenant workspace data stored in Convex tables with timestamps.
- Public widget and dashboard surfaces kept separate as planned.
- Support workflows centered on conversations, messages, lead follow-up status, and tickets.
