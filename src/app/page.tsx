import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(15,23,42,0.95),_rgba(2,8,23,1))] px-6 py-16 text-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <section className="overflow-hidden rounded-[32px] border border-white/10 bg-white/10 p-8 shadow-2xl shadow-slate-950/40 backdrop-blur-xl sm:p-12">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.35em] text-slate-300">
                Zendesk-style AI support MVP
              </p>
              <h1 className="mt-4 text-4xl font-semibold leading-tight sm:text-5xl">
                Give every customer conversation a smarter, faster route.
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
                Launch a tenant-ready workspace with knowledge-base answers,
                lead capture, and a polished support experience built for the
                next step of your product.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/sign-up"
                  className="rounded-full bg-white px-5 py-3 font-medium text-slate-950 transition hover:bg-slate-100"
                >
                  Create account
                </Link>
                <Link
                  href="/landing"
                  className="rounded-full border border-white/20 px-5 py-3 font-medium text-white transition hover:bg-white/10"
                >
                  View experience
                </Link>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-slate-950/50 p-6">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
                <p className="text-sm font-medium uppercase tracking-[0.3em] text-slate-400">
                  What is included
                </p>
                <ul className="mt-4 space-y-3 text-sm text-slate-300">
                  <li>• Clerk-powered authentication</li>
                  <li>• Convex-backed workspace data</li>
                  <li>• Knowledge-base driven AI replies</li>
                  <li>• Widget-ready lead capture flow</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
