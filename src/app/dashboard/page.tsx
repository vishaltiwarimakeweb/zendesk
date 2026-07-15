"use client";

import { useMutation, useQuery } from "convex/react";
import { SignOutButton, useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

type ConversationItem = {
  _id: string;
  status: string;
  updatedAt: number;
  visitorSessionId: string;
  assignedAgentId?: string;
};

type TicketItem = {
  _id: Id<"tickets">;
  title: string;
  description: string;
  status: "pending" | "resolved";
  assignedTo?: Id<"organizationMembers">;
};

type LeadStatus =
  "to_be_contacted" | "contacted" | "negotiating" | "converted" | "failed";

type LeadItem = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  status: LeadStatus;
};

export default function DashboardPage() {
  const { user, isLoaded } = useUser();
  const organization = useQuery(api.organizations.getMyOrganization, {});
  const members = useQuery(api.organizations.listMembers, {});
  const articlesResult = useQuery(
    api.knowledgeBase.listKnowledgeBaseArticles,
    {},
  );
  const leadsResult = useQuery(api.leads.listLeads, {});
  const conversations = useQuery(api.conversations.listConversations, {});
  const tickets = useQuery(api.tickets.listTickets, {});
  const createArticle = useMutation(
    api.knowledgeBase.createKnowledgeBaseArticle,
  );
  const createTicket = useMutation(api.tickets.createTicket);
  const updateTicket = useMutation(api.tickets.updateTicketStatus);
  const sendAgentReply = useMutation(api.messages.sendAgentReply);
  const assignConversation = useMutation(api.conversations.assignConversation);
  const updateLeadStatus = useMutation(api.leads.updateLeadStatus);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [ticketTitle, setTicketTitle] = useState("");
  const [ticketDescription, setTicketDescription] = useState("");
  const [agentEmail, setAgentEmail] = useState("");
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);
  const [isInviting, setIsInviting] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const conversationMessages = useQuery(
    api.messages.listMessages,
    selectedConversationId
      ? { conversationId: selectedConversationId as any }
      : ("skip" as any),
  );

  useEffect(() => {
    const conversationList = conversations ?? [];
    if (!selectedConversationId && conversationList.length > 0) {
      setSelectedConversationId(conversationList[0]._id);
    }
  }, [conversations, selectedConversationId]);

  const selectedConversation = (conversations ?? []).find(
    (conversation) => conversation._id === selectedConversationId,
  );

  if (!isLoaded) {
    return <div className="p-8">Loading...</div>;
  }

  if (!user) {
    return <div className="p-8">Please sign in.</div>;
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(15,23,42,0.95),_rgba(2,8,23,1))] px-6 py-8 text-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <div className="flex flex-col gap-4 rounded-[28px] border border-white/10 bg-white/10 p-6 shadow-2xl shadow-slate-950/40 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.35em] text-slate-300">
              Workspace dashboard
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-white">
              {organization?.name ?? "Your workspace"}
            </h1>
            <p className="mt-2 text-sm leading-7 text-slate-300">
              Manage your knowledge base, leads, and the first support workflow
              from one place.
            </p>
          </div>
          <SignOutButton>
            <button className="rounded-full border border-white/20 bg-slate-950/50 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-900">
              Sign out
            </button>
          </SignOutButton>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-6 shadow-lg shadow-slate-950/40">
            <h2 className="text-xl font-semibold text-white">Create article</h2>
            <div className="mt-4 space-y-3">
              <input
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none"
                placeholder="Article title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
              <textarea
                className="min-h-32 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none"
                placeholder="Article content"
                value={content}
                onChange={(event) => setContent(event.target.value)}
              />
              <button
                className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
                onClick={() => {
                  createArticle({ title, content }).then(() => {
                    setTitle("");
                    setContent("");
                  });
                }}
              >
                Save article
              </button>
            </div>
          </div>

          <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-6 shadow-lg shadow-slate-950/40">
            <h2 className="text-xl font-semibold text-white">Knowledge base</h2>
            <div className="mt-4 space-y-3">
              {(articlesResult?.articles ?? []).map((article: any) => (
                <div
                  key={article._id}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"
                >
                  <p className="font-medium text-white">{article.title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-300">
                    {article.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-6 shadow-lg shadow-slate-950/40">
            <h2 className="text-xl font-semibold text-white">Conversations</h2>
            <div className="mt-4 space-y-3">
              {(conversations ?? []).map((conversation: ConversationItem) => (
                <button
                  key={conversation._id}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    selectedConversationId === conversation._id
                      ? "border-sky-400/60 bg-sky-500/10"
                      : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                  }`}
                  onClick={() => setSelectedConversationId(conversation._id)}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-white">
                      Session {conversation.visitorSessionId.slice(0, 8)}
                    </p>
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-200">
                      {conversation.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-400">
                    Updated {new Date(conversation.updatedAt).toLocaleString()}
                  </p>
                </button>
              ))}
            </div>

            {selectedConversationId ? (
              <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-white">
                    Conversation thread
                  </p>
                  <span className="text-xs uppercase tracking-[0.2em] text-slate-400">
                    Live reply
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                      Assign owner
                    </p>
                    <p className="mt-1 text-sm text-slate-300">
                      {selectedConversation?.assignedAgentId
                        ? `Assigned to ${
                            (members ?? []).find(
                              (member: any) =>
                                member._id ===
                                selectedConversation.assignedAgentId,
                            )?.name ?? "an agent"
                          }`
                        : "No agent assigned yet"}
                    </p>
                  </div>
                  <select
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none"
                    value={selectedConversation?.assignedAgentId ?? ""}
                    onChange={(event) => {
                      if (!selectedConversationId) return;
                      assignConversation({
                        conversationId: selectedConversationId as any,
                        assignedAgentId: (event.target.value ||
                          undefined) as any,
                      });
                    }}
                  >
                    <option value="">Unassigned</option>
                    {(members ?? []).map((member: any) => (
                      <option key={member._id} value={member._id}>
                        {member.name ?? "Support member"}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mt-4 space-y-2">
                  {(conversationMessages ?? []).map((message: any) => (
                    <div
                      key={message._id}
                      className={`rounded-xl border px-3 py-2 ${
                        message.sender === "visitor"
                          ? "border-slate-700 bg-slate-800/80"
                          : "border-sky-500/30 bg-sky-500/10"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-white">
                          {message.sender === "visitor"
                            ? "Visitor"
                            : message.sender === "agent"
                              ? "Agent"
                              : message.sender === "assistant"
                                ? "Assistant"
                                : "System"}
                        </p>
                        <p className="text-xs text-slate-400">
                          {new Date(message.createdAt).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-slate-300">
                        {message.body}
                      </p>
                    </div>
                  ))}
                </div>
                <textarea
                  className="mt-4 min-h-24 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-3 text-sm text-white outline-none"
                  placeholder="Write an agent reply"
                  value={replyBody}
                  onChange={(event) => setReplyBody(event.target.value)}
                />
                <button
                  className="mt-3 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
                  onClick={() => {
                    if (!selectedConversationId || !replyBody.trim()) return;
                    sendAgentReply({
                      conversationId: selectedConversationId as any,
                      body: replyBody,
                    }).then(() => setReplyBody(""));
                  }}
                >
                  Send reply
                </button>
              </div>
            ) : null}
          </div>

          <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-6 shadow-lg shadow-slate-950/40">
            <h2 className="text-xl font-semibold text-white">Create ticket</h2>
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm text-slate-300">
                {selectedConversationId
                  ? `Creating a ticket from conversation ${selectedConversationId.slice(0, 8)}`
                  : "Select a conversation to connect a ticket"}
              </div>
              <input
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none"
                placeholder="Ticket title"
                value={ticketTitle}
                onChange={(event) => setTicketTitle(event.target.value)}
              />
              <textarea
                className="min-h-24 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none"
                placeholder="Briefly describe the issue"
                value={ticketDescription}
                onChange={(event) => setTicketDescription(event.target.value)}
              />
              <button
                className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
                onClick={() => {
                  if (!selectedConversationId) return;
                  const title = ticketTitle.trim() || "Support follow-up";
                  createTicket({
                    conversationId: selectedConversationId as any,
                    title,
                    description: ticketDescription,
                  }).then(() => {
                    setTicketTitle("");
                    setTicketDescription("");
                  });
                }}
              >
                Save ticket
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-6 shadow-lg shadow-slate-950/40">
          <h2 className="text-xl font-semibold text-white">
            Workspace members
          </h2>
          {(members ?? []).find((member) => member.clerkUserId === user.id)
            ?.role === "manager" ? (
            <form
              className="mt-4 flex flex-col gap-3 rounded-2xl border border-sky-400/20 bg-sky-500/5 p-4 sm:flex-row"
              onSubmit={async (event) => {
                event.preventDefault();
                setInviteMessage(null);
                setIsInviting(true);
                try {
                  const response = await fetch("/api/organizations/invitations", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: agentEmail }),
                  });
                  const result = (await response.json()) as {
                    error?: string;
                  };
                  if (!response.ok) throw new Error(result.error);
                  setAgentEmail("");
                  setInviteMessage("Invitation sent. The seat is reserved until it is accepted.");
                } catch (error) {
                  setInviteMessage(
                    error instanceof Error
                      ? error.message
                      : "Unable to send invitation",
                  );
                } finally {
                  setIsInviting(false);
                }
              }}
            >
              <input
                className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-3 text-sm text-white outline-none"
                type="email"
                placeholder="agent@company.com"
                value={agentEmail}
                onChange={(event) => setAgentEmail(event.target.value)}
                required
              />
              <button
                className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-70"
                disabled={isInviting}
              >
                {isInviting ? "Sending..." : "Invite agent"}
              </button>
              {inviteMessage ? (
                <p className="basis-full text-sm text-slate-300">{inviteMessage}</p>
              ) : null}
            </form>
          ) : null}
          <div className="mt-4 space-y-3">
            {(members ?? []).map((member: any) => (
              <div
                key={member._id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-3"
              >
                <div>
                  <p className="font-medium text-white">
                    {member.name ?? "Support member"}
                  </p>
                  <p className="text-sm text-slate-400">
                    {member.email ?? "No email on file"}
                  </p>
                </div>
                <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-200">
                  {member.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-6 shadow-lg shadow-slate-950/40">
          <h2 className="text-xl font-semibold text-white">Leads</h2>
          <div className="mt-4 space-y-3">
            {(leadsResult?.leads ?? []).map((lead: LeadItem) => (
              <div
                key={lead._id}
                className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-white">{lead.name}</p>
                  <p className="text-sm text-slate-400">{lead.email}</p>
                  {lead.phone ? (
                    <p className="text-sm text-slate-500">{lead.phone}</p>
                  ) : null}
                </div>
                <select
                  className="rounded-full border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none"
                  value={lead.status}
                  onChange={(event) =>
                    updateLeadStatus({
                      leadId: lead._id as any,
                      status: event.target.value as LeadStatus,
                    })
                  }
                >
                  <option value="to_be_contacted">To be contacted</option>
                  <option value="contacted">Contacted</option>
                  <option value="negotiating">Negotiating</option>
                  <option value="converted">Converted</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-6 shadow-lg shadow-slate-950/40">
          <h2 className="text-xl font-semibold text-white">Tickets</h2>
          <div className="mt-4 space-y-3">
            {(tickets ?? []).map((ticket: TicketItem) => (
              <div
                key={ticket._id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 p-3"
              >
                <div>
                  <p className="font-medium text-white">{ticket.title}</p>
                  <p className="mt-1 text-sm text-slate-400">
                    {ticket.description}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Owner: {ticket.assignedTo
                      ? (members ?? []).find(
                          (member) => member._id === ticket.assignedTo,
                        )?.name ?? "Assigned agent"
                      : "Unassigned"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-200">
                    {ticket.status}
                  </span>
                  <button
                    className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-200 transition hover:bg-slate-800"
                    onClick={() =>
                      updateTicket({
                        ticketId: ticket._id,
                        status:
                          ticket.status === "pending" ? "resolved" : "pending",
                      })
                    }
                  >
                    {ticket.status === "pending" ? "Resolve" : "Re-open"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
