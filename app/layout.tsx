import type { Metadata } from "next";
import { Orbitron, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import cfg from "@/lib/gameConfig";

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: cfg.meta.pageTitle,
  description: cfg.meta.pageDescription,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full light ${orbitron.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-full antialiased text-white" style={{ fontFamily: "var(--font-inter), Arial, sans-serif" }}>

        {/* Background Wrapper */}
        <div className="fixed inset-0 -z-10 overflow-hidden">
          <video
            autoPlay
            muted
            loop
            playsInline
            className="absolute min-w-full min-h-full object-cover"
          >
            <source src="/background/background.webm" type="video/webm" />
          </video>

          {/* Your original CSS patterns as an overlay */}
          <div className="absolute inset-0 gamma-bg opacity-60" />
        </div>

        {/* Main Content */}
        <main className="relative z-10">
          {children}
        </main>

      </body>
    </html>
  );
}
