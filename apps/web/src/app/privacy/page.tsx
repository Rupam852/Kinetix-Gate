import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { AmbientBackground } from "@/components/AmbientBackground";

export default function PrivacyPolicyPage() {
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
            <Shield className="h-5 w-5 text-sky-400" />
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-50">
              Privacy Policy
            </h1>
          </div>
          <p className="mt-2 font-mono text-xs text-slate-500">
            Last updated: December 28, 2026
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-300">
            <section>
              <h2 className="font-semibold text-slate-100">
                1. Information We Collect
              </h2>
              <p className="mt-1 text-slate-400">
                When you sign in to Kinetix Gate using GitHub or Google OAuth,
                we only collect your basic profile information (name, email
                address, and avatar URL) to create and identify your account.
              </p>
            </section>

            <section>
              <h2 className="font-semibold text-slate-100">
                2. API Keys &amp; Encryption
              </h2>
              <p className="mt-1 text-slate-400">
                Provider API keys added to your pools are encrypted at rest
                using AES-256-GCM before storage in Cloudflare D1. Only masked
                key previews are displayed in logs and dashboards.
              </p>
            </section>

            <section>
              <h2 className="font-semibold text-slate-100">
                3. Telemetry &amp; Request Logs
              </h2>
              <p className="mt-1 text-slate-400">
                We record operational metadata (provider route, latency, status
                codes, failover hops, token counts, and estimated cost) to power
                real-time routing and observability.
              </p>
            </section>

            <section>
              <h2 className="font-semibold text-slate-100">4. Contact</h2>
              <p className="mt-1 text-slate-400">
                For any privacy questions or data deletion requests, contact the
                project maintainer via the Kinetix Gate GitHub repository.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
