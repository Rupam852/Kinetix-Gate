import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://kinetix-gate.pages.dev";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Kinetix Gate — Unified AI API Router & Gateway",
  description:
    "Unify multiple LLM providers behind a single OpenAI-compatible endpoint with multi-key pools, per-app virtual keys, and automatic failover.",
  applicationName: "Kinetix Gate",
  keywords: [
    "AI API Gateway",
    "LLM Router",
    "OpenAI Compatible",
    "Multi-Key Failover",
    "Kinetix Gate",
  ],
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Kinetix Gate",
    title: "Kinetix Gate — One AI Gateway. Zero Downtime.",
    description:
      "Unify Gemini, Groq, NVIDIA NIM, OpenRouter, and Cloudflare Workers AI behind one OpenAI-compatible endpoint with automatic 429/5xx failover.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kinetix Gate — One AI Gateway. Zero Downtime.",
    description:
      "Unify multiple LLM providers behind one OpenAI-compatible endpoint with automatic failover.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${inter.variable} ${jetbrainsMono.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="dark light" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('kinetix_theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';}else{document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="bg-[#f4f6fa] text-[#0f172a] dark:bg-[#030712] dark:text-[#e2e8f0] font-sans antialiased selection:bg-indigo-500/25 selection:text-indigo-700 dark:selection:bg-indigo-500/30 dark:selection:text-indigo-200 overflow-x-hidden transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
