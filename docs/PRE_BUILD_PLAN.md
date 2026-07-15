<!-- Architecture and Features of the app -->

# Project Overview

- Intercom/Zendesk-style AI-powered SaaS application.
- Multi-tenancy with isolated data per organization.
- Billing via Razorpay for plan selection: **Free**, **Pro**, or **Enterprise**.
- **Free** plan: INR 0, up to 2 human support agents.
- **Pro** plan: INR 299, up to 20 human support agents.
- **Enterprise** plan: INR 599, unlimited human support agents.
- Organizations invite human employees as support agents via **Clerk Organizations**.
- AI customer support agent answers visitor queries using the knowledge base (MVP) and MCP tools (post-MVP).
- Human handoff when AI cannot answer a query.
- Lead capture modal on the **customer's website** (where the widget iframe is embedded), after a configurable delay (15–40 seconds).
- **Clerk** handles all authentication, sessions, OAuth, and tokens.
- Stored data: organizations, members, knowledge base articles, conversations, messages, leads, tickets.
- Theme preference stored in **localStorage** (not in the database).

---

# Architecture Principles

## Two separate surfaces

| Surface | Audience | Auth | Purpose |
|---------|----------|------|---------|
| **Dashboard** | Manager & agents | Clerk session required | Org setup, KB, inbox, leads, tickets, widget config |
| **Widget (iframe embed)** | Website visitors | None (anonymous `visitorSessionId`) | Chat, KB-only AI (MVP), lead capture modal |

Visitors never access dashboard routes. Agents never embed auth into the widget.

## Request flows

**Dashboard (authenticated):**

```
Browser → Clerk (session/JWT) → Next.js → Convex (auth-checked queries/mutations) → Database
```

**Widget (public):**

```
Customer website → iframe (/embed/[slug]) → Convex (public queries + rate-limited mutations/actions) → Database → LLM (when needed)
```

**AI flow (MVP — knowledge base only, no MCP):**

```
Visitor message → Convex action → KB retrieval → LLM synthesis → Assistant message stored → Real-time UI update
```

**AI flow (post-MVP — with MCP):**

```
Visitor message → KB retrieval → MCP tool call (if needed) → LLM → Response OR human handoff
```

## Incremental build rule

Build in small phases. Each phase is independently testable and deployable. Do not implement the full application at once.

---

# Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js (App Router), Tailwind CSS |
| Authentication | **Clerk** (sign-up, sign-in, OAuth, forgot password, sessions, JWT for Convex, Organizations) |
| Backend & database | **Convex** (queries, mutations, actions, real-time subscriptions) |
| Widget delivery | **iframe** at `/embed/[slug]`, loaded via script snippet on customer sites |
| AI | Multi-LLM fallback chain (see below); KB retrieval first, RAG vectors in a later phase |
| Billing (post-MVP) | Razorpay |
| UI utilities | React Toastify, Lucide React |
| MCP tools | Post-MVP phase only |

**Removed from scope (handled by Clerk):** Redis OTP, Brevo email OTP, bcrypt passwords, custom JWT, manual OAuth.

---

# LLM Strategy

Groq is the **platform's primary AI provider** (main API key and default configuration). At runtime, use a **multi-model fallback chain** so a single provider outage does not break chat.

**Fallback order (first success wins):**

1. OpenAI
2. Gemini
3. **Groq** — invoked **last**, only when all preceding providers fail

Each attempt: retrieve relevant KB articles → pass context to the LLM → return synthesized answer. If every provider fails, return a safe fallback message and (in later phases) trigger human handoff.

**MVP:** KB retrieval + LLM synthesis only. No MCP tool calls. No vector RAG until a dedicated phase.

---

# Widget Embed (iframe)

Managers copy an embed snippet from the dashboard. Customers paste it into their website.

**Embed contract:**

```html
<!-- Paste before </body> on the customer's website -->
<script
  src="https://<APP_DOMAIN>/embed.js"
  data-slug="<organization-slug>"
  async
></script>
```

`embed.js` injects an iframe pointing to `/embed/[slug]`. The iframe hosts:

- Floating chat widget UI
- Real-time messaging via Convex
- KB-only AI replies (MVP)
- Lead capture modal after `widgetDelaySeconds` (15–40s, manager-configurable)

**Dashboard preview:** `/widget/[slug]` — same widget UI for manager testing, not used in production embed.

Lead capture modal appears **only inside the widget on the customer's website**, never on dashboard or auth pages.

---

# Authentication (Clerk)

All auth is delegated to **Clerk**. Convex validates Clerk JWTs via `auth.config.ts`.

## User roles

| Role | Clerk mapping | Capabilities |
|------|---------------|--------------|
| **Manager** | Org creator / `org:admin` | Full org control: KB CRUD, invite/remove agents, widget config, lead delete, theme |
| **Agent (employee)** | Org member / `org:member` | Shared inbox, self-assign conversations, update leads, manage own Clerk profile |

## Manager onboarding

1. Manager signs up via Clerk (email/password or OAuth: Google, GitHub, Microsoft).
2. Onboarding creates a **Clerk Organization** and a matching Convex `organizations` record.
3. Manager selects plan (Free default; paid plans via Razorpay in a later phase).
4. Manager is inserted as `organizationMembers` with role `manager`.

## Agent management

- Manager **invites** agents via Clerk Organization invitations (no custom password storage).
- Manager can **remove** agents from the org; agents cannot be edited by manager (Clerk handles profile).
- Agents can view/update/delete their own account through Clerk profile UI.
- Agent limits enforced by plan: Free = 2, Pro = 20, Enterprise = unlimited.

## Route protection

Use `proxy.ts` (Next.js middleware) for two-way route blocking:

- **Logged in:** cannot access `/sign-in`, `/sign-up`, and other auth routes.
- **Logged out:** cannot access `/dashboard`, `/onboarding`, knowledge base, leads, tickets, conversations.

## Validation (Clerk-enforced + app-level)

- Email format validated by Clerk.
- Password minimum 8 characters (Clerk password policy).
- Name minimum 2 characters on onboarding forms.
- Trimmed inputs on all Convex mutations.

---

# Database Schema (Convex)

All tables include `createdAt` and `updatedAt` as Unix timestamps (`Date.now()`).

## `organizations`

| Field | Type | Notes |
|-------|------|-------|
| `name` | string | Display name |
| `slug` | string | Unique, URL-safe; indexed |
| `clerkOrgId` | string | Clerk Organization ID |
| `plan` | `"free" \| "pro" \| "enterprise"` | Default `"free"` |
| `managerClerkId` | string | Clerk user ID of org creator |
| `widgetTitle` | string | Chat widget header text |
| `widgetDelaySeconds` | number | Lead modal delay, 5–40 |
| `createdAt` | number | |
| `updatedAt` | number | |

**Indexes:** `by_slug`, `by_managerClerkId`, `by_clerkOrgId`

## `organizationMembers`

| Field | Type | Notes |
|-------|------|-------|
| `organizationId` | Id | FK to organizations |
| `clerkUserId` | string | Clerk user ID; indexed |
| `role` | `"manager" \| "agent"` | |
| `name` | string? | Synced from Clerk |
| `email` | string? | Synced from Clerk |
| `createdAt` | number | |
| `updatedAt` | number | |

**Indexes:** `by_organizationId`, `by_clerkUserId`

## `pendingAgentInvitations`

| Field | Type | Notes |
|-------|------|-------|
| `organizationId` | Id | Tenant isolation |
| `email` | string | Normalized invited email |
| `clerkInvitationId` | string? | Clerk invitation once it is created |
| `createdAt` | number | |
| `updatedAt` | number | |

**Indexes:** `by_organizationId`, `by_organizationId_email`

## `knowledgeBaseArticles`

| Field | Type | Notes |
|-------|------|-------|
| `organizationId` | Id | Tenant isolation |
| `title` | string | Article heading |
| `content` | string | Article body |
| `createdByClerkId` | string | Manager who created it |
| `createdAt` | number | |
| `updatedAt` | number | |

**Indexes:** `by_organizationId`

## `conversations`

| Field | Type | Notes |
|-------|------|-------|
| `organizationId` | Id | |
| `visitorSessionId` | string | Anonymous browser session UUID |
| `status` | `"open" \| "ai" \| "assigned" \| "resolved"` | |
| `assignedAgentId` | Id? | FK to organizationMembers |
| `createdAt` | number | |
| `updatedAt` | number | |

**Indexes:** `by_organizationId`, `by_visitorSessionId`

## `messages`

| Field | Type | Notes |
|-------|------|-------|
| `conversationId` | Id | |
| `sender` | `"visitor" \| "assistant" \| "agent" \| "system"` | |
| `senderName` | string? | |
| `body` | string | |
| `createdAt` | number | |

**Indexes:** `by_conversationId`

## `leads`

| Field | Type | Notes |
|-------|------|-------|
| `organizationId` | Id | |
| `visitorSessionId` | string? | Links to widget session |
| `name` | string | Required |
| `email` | string | Required |
| `phone` | string? | Optional |
| `status` | `"to_be_contacted" \| "contacted" \| "negotiating" \| "converted" \| "failed"` | Default `to_be_contacted` |
| `lastUpdatedByMemberId` | Id? | Tracks who last changed status |
| `source` | string | Default `"widget"` |
| `createdAt` | number | |
| `updatedAt` | number | |

**Indexes:** `by_organizationId`

## `tickets`

| Field | Type | Notes |
|-------|------|-------|
| `organizationId` | Id | |
| `conversationId` | Id | Linked conversation |
| `title` | string | |
| `description` | string | |
| `status` | `"pending" \| "resolved"` | Default `pending` |
| `assignedTo` | Id? | FK to organizationMembers |
| `createdAt` | number | |
| `updatedAt` | number | |

**Indexes:** `by_organizationId`

---

# Features

## UI features

- Customizable chat widget and app theme via Tailwind CSS color wheel (manager only, localStorage).
- Loading states while data fetches.
- Button loading during actions (e.g. Log in → Logging in…, disabled until response).
- Optimistic UI updates where safe.
- Modern, eye-catching UI.
- Success/error toasters via React Toastify.

## Backend features

- Pagination with limit of 10 for tickets, conversations, leads, and similar list pages.
- All authenticated Convex functions verify org membership before returning data.
- Public widget endpoints validate slug ↔ organizationId and apply rate limiting.

## Pages

### Public

- Landing page — product overview
- Sign-in (`/sign-in`) — Clerk
- Sign-up (`/sign-up`) — Clerk
- Widget embed (`/embed/[slug]`) — iframe content for customer websites
- Widget preview (`/widget/[slug]`) — manager testing only

### Protected (Clerk session required)

- Onboarding — create Clerk org + Convex organization (first-time managers)
- Dashboard — stats: leads count, tickets count, unread conversations
- Navbar (post-login): Home, Profile, Knowledge Base, Conversations, Leads, Tickets
- Knowledge Base — article list and CRUD (manager write, agent read)
- Conversations — shared org inbox
- Conversation detail — real-time chat view
- Leads — list, status updates, CSV export (later phase)
- Tickets — list and status management
- Profile — via Clerk `<UserProfile />`

Forgot password and change password handled by Clerk components (no custom OTP flow).

---

# Feature Details

## Knowledge Base

- Articles stored as `title` + `content` per organization.
- Manager-only create, update, delete.
- AI searches KB first before any MCP call (post-MVP).
- MVP uses article retrieval + LLM synthesis; vector RAG added in a later phase.

## Chatting

- Shared org inbox — all agents see all conversations.
- Agents self-assign to conversations.
- Real-time messages via Convex subscriptions.
- System messages on handoff: *"You are now chatting with {Employee name}"* / *"You are now chatting with the bot"*.
- MVP: KB-only AI, no MCP, no auto handoff (fallback message only).
- Post-MVP: MCP tool calls, auto handoff when KB + tools fail.

## Lead Capture

- Modal inside widget iframe on the **customer's website**.
- Appears after `widgetDelaySeconds` (15–40, manager-configurable).
- Fields: name (required), email (required), phone (optional).
- User can dismiss modal; modal closes automatically on successful submit.
- Stored in `leads` table; visible in dashboard.
- Default status: **To be contacted** (`to_be_contacted`).
- Manager and agents can update status; only manager can delete.
- Status updates record `lastUpdatedByMemberId`.

## Tickets

- Created when a conversation requires human intervention (handoff phase).
- Default status: **Pending** (`pending`).
- Updatable/deletable by manager or assigned agent only.

## Billing (post-MVP)

- Razorpay integration for Pro (INR 299) and Enterprise (INR 599).
- Free plan remains INR 0.
- Plan change updates `organizations.plan` and enforces agent limits.

---

# Development Roadmap

Each phase = separate git branch, independently testable and deployable.

## Phase 0 — Foundation

- Next.js + Tailwind + Clerk + Convex wired
- Clerk middleware in `proxy.ts` (route protection)
- Landing, sign-in, sign-up pages
- `.env.example` with Clerk, Convex, and LLM keys
- Convex `auth.config.ts` with real Clerk domain

**Test:** Auth flow works; protected routes blocked when logged out.

## Phase 1 — Organization onboarding

- Onboarding creates Clerk Organization + Convex `organizations` + `organizationMembers`
- Slug uniqueness validation
- Dashboard shell with org info and empty states
- Post-login navbar skeleton

**Test:** Manager completes onboarding; repeat visit skips to dashboard.

## Phase 2 — Knowledge base (dashboard)

- KB list with pagination (10/page)
- Manager CRUD for articles; agents read-only
- Loading states and toasts

**Test:** Manager manages articles; agent cannot write.

## Phase 3 — Widget iframe + KB AI chat

- `/embed/[slug]` iframe UI + `embed.js` loader script
- `visitorSessionId` for anonymous sessions
- Real-time messaging via Convex
- Convex action: KB retrieval → multi-LLM fallback (OpenAI → Gemini → Groq last)
- Dashboard embed snippet copy + `/widget/[slug]` preview

**Test:** Embed on external HTML page; KB questions answered; messages persist on reload.

## Phase 4 — Lead capture

- Delayed lead modal inside widget iframe only
- `createLead` with validation
- Dashboard leads list; status updates with `lastUpdatedByMemberId`
- Manager-only delete

**Test:** Modal appears after delay on embed; lead visible in dashboard.

## Phase 5 — Agent invitations & plan limits

- Clerk Organization invitations for agents
- Sync membership to `organizationMembers`
- Enforce agent limits by plan (2 / 20 / unlimited)
- Configure Clerk to deliver `organizationMembership.created`, `organizationMembership.updated`, and `organizationMembership.deleted` events to `/api/webhooks/clerk`.

**Test:** Invite flow works; Free plan blocks excess agents.

## Phase 6 — Conversations inbox & human handoff

- Shared inbox with unread counts and pagination
- Agent self-assign; system handoff messages
- Auto-create ticket on handoff

**Test:** AI fallback → agent assigns → widget receives agent messages in real time.

## Phase 7 — Tickets dashboard

- Ticket list and detail linked to conversations
- Status management by manager or assigned agent

**Test:** Handoff creates ticket; assignee can resolve.

## Phase 8 — Billing (Razorpay)

- Checkout for Pro and Enterprise
- Webhook updates plan; re-enforces agent limits

**Test:** Upgrade/downgrade flows; limits update correctly.

## Phase 9 — Advanced AI

- Vector RAG (embeddings + Convex vector search)
- MCP tool integration
- Auto handoff on low confidence

**Test:** Semantic KB match; MCP calls when configured.

## Phase 10 — Polish

- Theme color wheel (localStorage)
- CSV export for leads
- Optimistic UI everywhere
- Update `HOW_IT_WORKS.md` and `README.md`

---

# MVP Scope (Phases 0–4)

Ship first with:

- Clerk auth + manager org onboarding (Clerk Organization)
- Knowledge base CRUD
- iframe widget with KB-only AI and multi-LLM fallback
- Delayed lead capture on customer websites
- Basic leads dashboard

Defer to later phases: MCP tools, Razorpay, human handoff, tickets, RAG vectors, theme color wheel, agent invitations.

---

# Environment Variables (.env.example)

```
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
CLERK_WEBHOOK_SIGNING_SECRET=whsec_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Convex
NEXT_PUBLIC_CONVEX_URL=https://....convex.cloud
CONVEX_DEPLOY_KEY=...
CONVEX_WEBHOOK_SYNC_SECRET=...

# LLM providers (fallback chain: OpenAI → Gemini → Groq)
OPENAI_API_KEY=sk-...
GEMINI_API_KEY=...
GROQ_API_KEY=gsk_...

# Razorpay (Phase 8)
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
```
