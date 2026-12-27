import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";

export default function TermsOfServicePage() {
  return (
    <div className="relative min-h-screen w-full">
      <AmbientBackground />
      <main className="relative z-10 mx-auto max-w-3xl px-5 py-12 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-sky-400 hover:text-sky-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Kinetix Gate</span>
        </Link>

        <div className="mt-6 rounded-2xl border border-slate-800/80 bg-[#0D111C]/85 p-6 backdrop-blur-md sm:p-8">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-sky-400" />
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-50">
              Terms of Service
            </h1>
          </div>
          <p className="mt-2 font-mono text-xs text-slate-500">
            Last updated: December 28, 2026
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-300">
            <section>
              <h2 className="font-semibold text-slate-100">
                1. Acceptance of Terms
              </h2>
              <p className="mt-1 text-slate-400">
                By accessing or using Kinetix Gate, you agree to comply with
                these Terms of Service and all applicable third-party AI
                provider terms (Cloudflare, Google Gemini, xAI, OpenRouter).
              </p>
            </section>

            <section>
              <h2 className="font-semibold text-slate-100">
                2. API Keys &amp; Usage Responsibility
              </h2>
              <p className="mt-1 text-slate-400">
                You are responsible for safeguarding your virtual keys and
                maintaining valid credentials and quotas with your upstream AI
                providers.
              </p>
            </section>

            <section>
              <h2 className="font-semibold text-slate-100">
                3. Open-Source Software &amp; Availability
              </h2>
              <p className="mt-1 text-slate-400">
                Kinetix Gate is provided as open-source software &ldquo;as
                is&rdquo; without warranties of any kind. You may self-host and
                modify the codebase under your own infrastructure.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
