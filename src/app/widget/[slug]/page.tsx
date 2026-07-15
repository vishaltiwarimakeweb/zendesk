"use client";

import { useMutation, useQuery } from "convex/react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";

export default function WidgetPage() {
  const params = useParams<{ slug: string }>();
  const organization = useQuery(api.organizations.getPublicOrganizationBySlug, {
    slug: params.slug ?? "",
  });
  const createConversation = useMutation(
    api.conversations.getOrCreateConversation,
  );
  const sendVisitorMessage = useMutation(api.conversations.sendVisitorMessage);
  const createLeadMutation = useMutation(api.leads.createLead);
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isLeadVisible, setIsLeadVisible] = useState(Boolean(organization));

  if (!organization) {
    return <div className="p-6">Organization not found.</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-slate-500">
            Widget preview
          </p>
          <h1 className="text-2xl font-semibold text-slate-900">
            {organization.widgetTitle}
          </h1>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <textarea
            className="min-h-24 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            placeholder="Ask a question about this organization"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
          <button
            className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
            onClick={() => {
              const nextQuestion = question.trim();
              if (!nextQuestion) return;

              const startConversation = async () => {
                const conversation = await createConversation({
                  slug: params.slug ?? "",
                  visitorSessionId: crypto.randomUUID(),
                });
                if (!conversation) {
                  setResponse("We could not start a conversation right now.");
                  return;
                }
                await sendVisitorMessage({
                  slug: params.slug ?? "",
                  conversationId: conversation._id,
                  visitorSessionId: conversation.visitorSessionId,
                  body: nextQuestion,
                });
                setResponse("Our assistant is drafting a reply...");
                setQuestion("");
              };

              startConversation();
            }}
          >
            Ask assistant
          </button>
          {response ? (
            <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">
              {response}
            </p>
          ) : null}
        </div>

        {isLeadVisible ? (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Capture a lead
            </h2>
            <div className="mt-3 space-y-3">
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Your name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <input
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Your phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
              <button
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
                onClick={() => {
                  createLeadMutation({
                    slug: params.slug ?? "",
                    name,
                    email,
                    phone,
                    visitorSessionId: crypto.randomUUID(),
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
