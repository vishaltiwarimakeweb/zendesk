"use client";

import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import { useOrganizationList } from "@clerk/nextjs";

export default function OnboardingPage() {
  const router = useRouter();
  const { createOrganization: createClerkOrg, isLoaded: clerkLoaded } = useOrganizationList();
  const organization = useQuery(api.organizations.getMyOrganization, {});
  const createOrganization = useMutation(api.organizations.createOrganization);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [plan, setPlan] = useState<"free" | "pro" | "enterprise">("free");
  const [widgetTitle, setWidgetTitle] = useState("How can we help?");
  const [widgetDelaySeconds, setWidgetDelaySeconds] = useState(15);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (organization) {
    router.replace("/dashboard");
    return null;
  }

  if (!clerkLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(15,23,42,0.95),_rgba(2,8,23,1))] px-6 py-10 text-slate-50">
      <div className="mx-auto flex max-w-4xl flex-col gap-6 rounded-[32px] border border-white/10 bg-white/10 p-8 shadow-2xl shadow-slate-950/40 backdrop-blur-xl sm:p-10">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.35em] text-slate-300">
            Setup your workspace
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
            Create your support workspace in a few steps.
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-300">
            Configure your organization profile, pick the plan that fits your
            team, and prepare the public widget experience.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4 rounded-[24px] border border-white/10 bg-slate-950/60 p-5 shadow-lg shadow-slate-950/40">
            <input
              className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none ring-0"
              placeholder="Organization name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <input
              className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none ring-0"
              placeholder="Workspace slug"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
            />
            <select
              className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none ring-0"
              value={plan}
              onChange={(event) =>
                setPlan(event.target.value as "free" | "pro" | "enterprise")
              }
            >
              <option value="free">Free</option>
              <option value="pro">Pro</option>
              <option value="enterprise">Enterprise</option>
            </select>
            <input
              className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none ring-0"
              placeholder="Widget title"
              value={widgetTitle}
              onChange={(event) => setWidgetTitle(event.target.value)}
            />
            <input
              className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-3 text-sm text-white outline-none ring-0"
              type="number"
              min="5"
              max="40"
              placeholder="Widget delay seconds"
              value={widgetDelaySeconds}
              onChange={(event) =>
                setWidgetDelaySeconds(Number(event.target.value))
              }
            />
            {error ? (
              <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                {error}
              </p>
            ) : null}
            <button
              className="w-full rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={isSubmitting}
              onClick={async () => {
                const trimmedName = name.trim();
                const trimmedSlug = slug.trim().toLowerCase();

                if (trimmedName.length < 2) {
                  setError(
                    "Please enter a workspace name with at least 2 characters.",
                  );
                  return;
                }

                if (!/^[a-z0-9-]+$/.test(trimmedSlug)) {
                  setError(
                    "Slug can only contain lowercase letters, numbers, and hyphens.",
                  );
                  return;
                }

                setError(null);
                setIsSubmitting(true);

                try {
                  if (!createClerkOrg) {
                    throw new Error("Clerk Organization creation is not available. Please enable it in your Clerk dashboard.");
                  }

                  const clerkOrg = await createClerkOrg({
                    name: trimmedName,
                    slug: trimmedSlug,
                  });

                  await createOrganization({
                    name: trimmedName,
                    slug: trimmedSlug,
                    clerkOrgId: clerkOrg.id,
                    plan,
                    widgetTitle: widgetTitle.trim() || "How can we help?",
                    widgetDelaySeconds,
                  });

                  router.replace("/dashboard");
                } catch (err: any) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Unable to create workspace right now.",
                  );
                  setIsSubmitting(false);
                }
              }}
            >
              {isSubmitting ? "Creating workspace..." : "Create workspace"}
            </button>
          </div>

          <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-5 shadow-lg shadow-slate-950/40">
            <p className="text-sm font-semibold uppercase tracking-[0.35em] text-slate-400">
              Plan highlights
            </p>
            <div className="mt-4 space-y-3 text-sm text-slate-300">
              <div className="rounded-xl border border-slate-800 p-3">
                <p className="font-medium text-white">Free</p>
                <p className="mt-1">
                  Ideal for a small first launch and light support volume.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 p-3">
                <p className="font-medium text-white">Pro</p>
                <p className="mt-1">
                  Adds broader team support and richer workspace needs.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 p-3">
                <p className="font-medium text-white">Enterprise</p>
                <p className="mt-1">
                  Built for larger support teams and advanced deployment needs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
