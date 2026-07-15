"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";

type MessageItem = {
  _id: string;
  sender: string;
  body: string;
  createdAt: number;
};

export function OrganizationWidget({ slug }: { slug: string }) {
  const organization = useQuery(api.organizations.getPublicOrganizationBySlug, {
    slug,
  });
  const createConversation = useMutation(
    api.conversations.getOrCreateConversation,
  );
  const sendVisitorMessage = useMutation(api.conversations.sendVisitorMessage);
  const listMessages = useQuery(api.messages.listMessages, {
    conversationId: "" as any,
  });
  const createLeadMutation = useMutation(api.leads.createLead);
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [visitorSessionId] = useState(() => crypto.randomUUID());
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [isLeadVisible, setIsLeadVisible] = useState(Boolean(organization));

  if (!organization) {
    return <div className="p-6">Organization not found.</div>;
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(15,23,42,0.95),_rgba(2,8,23,1))] px-6 py-8 text-slate-50">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 rounded-[28px] border border-white/10 bg-white/10 p-6 shadow-2xl shadow-slate-950/40 backdrop-blur-xl sm:p-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.35em] text-slate-300">
            Widget preview
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-white">
            {organization.widgetTitle}
          </h1>
        </div>

        <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-4 shadow-lg shadow-slate-950/40">
          <textarea
            className="min-h-24 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none"
            placeholder="Ask a question about this organization"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
          <button
            className="mt-3 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
            onClick={() => {
              const nextQuestion = question.trim();
              if (!nextQuestion) return;

              const composeConversation = async () => {
                const conversation = await createConversation({
                  slug,
                  visitorSessionId,
                });
                if (!conversation) {
                  setResponse("We could not start a conversation right now.");
                  return;
                }
                setConversationId(conversation._id);
                await sendVisitorMessage({
                  slug,
                  conversationId: conversation._id,
                  visitorSessionId,
                  body: nextQuestion,
                });
                setMessages((prev) => [
                  ...prev,
                  {
                    _id: crypto.randomUUID(),
                    sender: "visitor",
                    body: nextQuestion,
                    createdAt: Date.now(),
                  },
                ]);
                setResponse("Our assistant is drafting a response...");
                setQuestion("");
              };

              composeConversation();
            }}
          >
            Ask assistant
          </button>
          <div className="mt-3 space-y-2">
            {messages.map((message) => (
              <div
                key={message._id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-3"
              >
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                  {message.sender}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                  {message.body}
                </p>
              </div>
            ))}
            {response ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                  assistant
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                  {response}
                </p>
              </div>
            ) : null}
          </div>
        </div>

        {isLeadVisible ? (
          <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-4 shadow-lg shadow-slate-950/40">
            <h2 className="text-lg font-semibold text-white">Capture a lead</h2>
            <div className="mt-3 space-y-3">
              <input
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none"
                placeholder="Your name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <input
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none"
                placeholder="Your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <input
                className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none"
                placeholder="Your phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
              <button
                className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
                onClick={() => {
                  createLeadMutation({
                    slug,
                    name,
                    email,
                    phone,
                    visitorSessionId,
                  }).then(() => {
                    setIsLeadVisible(false);
                    setName("");
                    setEmail("");
                    setPhone("");
                  });
                }}
              >
                Submit lead
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
