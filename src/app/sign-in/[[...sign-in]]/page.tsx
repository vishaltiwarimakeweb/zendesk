import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_left,_rgba(15,23,42,0.95),_rgba(2,8,23,1))] px-6 py-10 text-slate-50">
      <div className="w-full max-w-5xl overflow-hidden rounded-[32px] border border-white/10 bg-white/10 p-6 shadow-2xl shadow-slate-950/40 backdrop-blur-xl sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="text-sm font-semibold uppercase tracking-[0.35em] text-slate-300">
              Welcome back
            </p>
            <h1 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
              Sign in to your support workspace.
            </h1>
            <p className="mt-3 text-base leading-7 text-slate-300">
              Continue managing your knowledge base, conversations, and customer
              leads from one clean dashboard.
            </p>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-slate-950/60 p-3 shadow-lg shadow-slate-950/40">
            <SignIn routing="hash" />
          </div>
        </div>
      </div>
    </div>
  );
}
