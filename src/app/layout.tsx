import Script from "next/script";
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Nunito } from "next/font/google";
import { LiveSurfaces } from "@/components/ui/live-surfaces";
import { ToastProvider } from "@/components/ui/toast";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], display: "swap" });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap", axes: ["opsz"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Studyverse — your little study universe", template: "%s · Studyverse" },
  description: "A cosy, competitive SDE-2 interview preparation world for two: curriculum, practice, revision, mocks and friendly competition.",
  icons: { icon: "/icon.svg" },
};

// One theme-color tag; the app shell updates it when the theme changes.
export const viewport: Viewport = { themeColor: "#e9f0fc" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="ocean" className={`${inter.variable} ${nunito.variable} ${jetbrains.variable} h-full`} suppressHydrationWarning>
      <body className="min-h-full antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:font-semibold focus:shadow-lift">
          Skip to content
        </a>
        <Script id="sv-theme" strategy="beforeInteractive">{THEME_BOOT_SCRIPT}</Script>
        <ToastProvider>{children}</ToastProvider>
        <LiveSurfaces />
      </body>
    </html>
  );
}
