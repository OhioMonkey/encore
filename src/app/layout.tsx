import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Poppins } from "next/font/google";
import Link from "next/link";
import { Helper } from "@/components/helper";
import { Logo } from "@/components/icons";
import { Intro } from "@/components/intro";
import { Nav } from "@/components/nav";
import { SearchDialog } from "@/components/search-dialog";
import { Toaster } from "@/components/toast";
import { aiIsOn } from "@/lib/ai-rank";
import "./globals.css";

const headline = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["600", "700"] });
const body = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Encore: find what you can apply for", template: "%s | Encore" },
  description:
    "Tell us what you're into and see which real scholarships, contests, internships, programs and badges you can go for, with every rule checked.",
};

export const viewport: Viewport = { themeColor: "#090D18", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${headline.variable} ${body.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col pb-20 sm:pb-0">
        <a
          href="#main"
          className="btn btn-main sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-50 focus:px-4"
        >
          Skip to content
        </a>
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex min-h-11 items-center gap-2.5 font-head text-2xl font-semibold">
            <Logo />
            encore
          </Link>
          <div className="flex items-center gap-2">
            <Nav />
            <SearchDialog />
            <Helper aiOn={aiIsOn()} />
          </div>
        </header>
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-5xl flex-1 px-4 pb-12 pt-4 outline-none"
        >
          {children}
        </main>
        <footer className="mx-auto w-full max-w-5xl border-t border-line/40 px-4 py-6 text-sm text-soft">
          <p>
            The official page always has the final word. Read it before you enter.{" "}
            <Link href="/how-it-works" className="link">
              How it works and privacy
            </Link>
          </p>
        </footer>
        <Toaster />
        <Intro />
      </body>
    </html>
  );
}
