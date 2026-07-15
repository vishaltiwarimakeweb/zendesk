<!-- To keep track of the work already done -->

- Implemented the public embed route at /embed/[slug].
- Added workspace member visibility to the dashboard.
- Improved onboarding validation and error feedback for workspace creation.
- Added a conversation thread view and reply composer to the dashboard inbox flow.
- Added simple conversation assignment controls so agents can be linked to a support thread.
- Made ticket creation feel more connected to the active conversation by surfacing the selected thread context in the ticket panel.
- Added dashboard lead status controls so captured widget leads can move through the planned follow-up stages.
- Verified the app build after the new public route, member flow, onboarding, inbox, assignment, ticket-flow, and lead-status updates.
- Completed the remaining basic Phase 7 ticket ownership flow: tickets inherit the conversation assignee, show their owner, and can be updated by either a manager or the assigned agent.
- Verified the ticket ownership change with targeted Convex and TypeScript checks plus a successful production build.
- Implemented Phase 5 agent invitations: manager-only Clerk invitations, reserved plan seats, and verified webhook synchronization into Convex memberships.
- Verified the Phase 5 changes with targeted TypeScript and ESLint checks plus a successful production build. Full-project ESLint remains blocked by pre-existing errors outside the invitation flow.
- Next: configure the listed Clerk webhook events and matching `CONVEX_WEBHOOK_SYNC_SECRET` in both server environments, then connect automatic ticket creation to the full human-handoff flow.
