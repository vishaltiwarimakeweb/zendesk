<!-- To keep track of what mistakes did the AI coding assistant made throughout the project and what prompts I provided everytime -->

# First Prompt :

- Read AGENTS.md and PRE_BUILD_PLAN.md before doing anything else. We are building this application incrementally. Do not generate the entire application.1. Read and understand the project requirements.2. Review the architecture described in PRE_BUILD_PLAN.md. 3. Point out any inconsistencies, missing requirements, or architectural concerns. 4. Suggest improvements, but do not implement anything yet. 5. Once the architecture is finalized, propose a development roadmap divided into small phases, where each phase is independently testable and deployable. Do not write code in this step. Use Clerk as auth layer including everything, auth, token etc. Yes, don't build everything at once, start with a MVP foundation, don't create MCP tools in the first build, only make the AI answer from the knowledge base, create a recommended schema with timestamps, treat widget and the dashboard as separate surfaces, the lead capture form must appear wherethe widget is visible i.e, at the organization's webpage. Proceed with recommended & suggested setup.

# Base Prompt :

- Before making any changes:

1. Read AGENTS.md.
2. Read docs/PRE_BUILD_PLAN.md.
3. Follow those documents throughout this session unless I explicitly tell you otherwise.

Acknowledge once you've finished reading them, check PROGRESS.md and continue building.

# Latest implementation note :

- Added the next MVP support workflow module around conversations, messages, and tickets.
- Wired the public widget and dashboard surfaces to use the new Convex-backed conversation flow.
- Verified the production build with npm run build after aligning the frontend and Convex types.

# Ticket authorization correction :

- Prompt: Continue building from the documented project roadmap.
- Resolved: Ticket status updates were manager-only, which conflicted with the Phase 7 requirement that an assigned agent can resolve their ticket. New tickets now inherit the selected conversation's assignee, and Convex permits status changes by a manager or that exact assigned agent.

# Organization invitation synchronization :

- Prompt: Continue building from the documented roadmap.
- Resolved: A client-only invitation flow could not securely synchronize an accepted Clerk Organization membership into Convex or enforce pending seats. Invitations now use a Clerk-authorized server route, and only verified Clerk membership webhooks can synchronize Convex membership records.
