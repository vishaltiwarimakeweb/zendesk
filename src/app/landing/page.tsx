import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-20 text-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">
            AI support workspace
          </p>
          <h1 className="mt-4 text-4xl font-semibold sm:text-6xl">
            A simple foundation for support teams and customer conversations.
          </h1>
          <p className="mt-6 text-lg text-slate-300">
            Start with a lightweight tenant workspace, a knowledge base, a
            widget surface, and a lead capture flow.
          </p>
        </div>

        <div className="flex flex-wrap gap-4">
          <Link
            href="/sign-up"
            className="rounded-lg bg-white px-5 py-3 font-medium text-slate-950"
          >
            Create account
          </Link>
          <Link
            href="/sign-in"
            className="rounded-lg border border-slate-700 px-5 py-3 font-medium text-white"
          >
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
