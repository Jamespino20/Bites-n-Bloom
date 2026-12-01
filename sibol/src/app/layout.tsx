import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { CartProvider } from "@/components/cart-provider";
import { AuthSession } from "@/components/session-provider";
import { SiteNav } from "@/components/site-nav";

export const metadata: Metadata = {
  title: "Sibol Cafe — Bites & Blooms",
  description:
    "Order from Sibol Coffee & Flowers: dishes, drinks, bouquets. Where growth begins.",
  icons: {
    icon: [{ url: "/favicon.ico" }, { url: "/favicon.png", type: "image/png" }],
    apple: "/favicon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-sibol-cream focus:px-3 focus:py-2 focus:text-sibol-green"
        >
          Skip to main content
        </a>
        <AuthSession>
          <CartProvider>
            <header className="bg-sibol-green text-sibol-cream sticky top-0 z-40">
              <div className="mx-auto max-w-5xl px-4 py-3 flex items-center gap-3">
                <Link href="/" className="font-display text-2xl font-bold tracking-wide">
                  Sibol
                </Link>
                <span className="text-xs uppercase tracking-[0.2em] opacity-80 hidden sm:inline">
                  Coffee · Flowers
                </span>
                <SiteNav />
              </div>
            </header>
            <main id="main" className="flex-1 w-full mx-auto max-w-5xl px-4 py-6">
              {children}
            </main>
          </CartProvider>
        </AuthSession>
        <footer className="text-center text-xs opacity-70 py-6">
          Sibol Cafe · Pinaod, San Ildefonso, Bulacan · Cash on pickup
          <br />
          <a
            href="https://www.facebook.com/p/Sibol-Coffee-Flowers-61586361051759/"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            facebook.com/Sibol-Coffee-Flowers
          </a>
        </footer>
      </body>
    </html>
  );
}
