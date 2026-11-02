import Script from "next/script";
import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Nunito } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], display: "swap" });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], display: "swap", axes: ["SOFT", "opsz"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Studyverse — your little study universe", template: "%s · Studyverse" },
  description: "A cosy, competitive SDE-2 interview preparation world for two: curriculum, practice, revision, mocks and friendly competition.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fdf8f3" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1720" },
  ],
};

// Applies the saved theme/motion preference before first paint to avoid a flash.
const themeScript = `(function(){try{var t=localStorage.getItem('sv-theme');var m=localStorage.getItem('sv-motion');var d=document.documentElement;if(t==='dark'||t==='light')d.dataset.theme=t;if(m==='reduced')d.dataset.motion='reduced';}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="light" className={`${nunito.variable} ${fraunces.variable} ${jetbrains.variable} h-full`} suppressHydrationWarning>
      <body className="min-h-full antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:shadow-lift">
          Skip to content
        </a>
        <Script id="sv-theme" strategy="beforeInteractive">{themeScript}</Script>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
