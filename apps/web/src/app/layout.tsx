import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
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
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kinetix Gate — AI API Router & Gateway",
  description:
    "Unified OpenAI-compatible AI API router with multi-key pools, dynamic load balancing, and sub-second automatic failover.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} dark`}
    >
      <head>
        <meta name="color-scheme" content="dark" />
      </head>
      <body className="bg-[#07090E] text-slate-50 font-sans antialiased selection:bg-sky-400/25 selection:text-sky-200 overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
