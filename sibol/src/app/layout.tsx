import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/cart-provider";
import { AuthSession } from "@/components/session-provider";
import { AuthButton } from "@/components/auth-button";
import { StaffLink } from "@/components/staff-link";

export const metadata: Metadata = {
  title: "Sibol Cafe — Bites & Blooms",
  description:
    "Order from Sibol Coffee & Flowers: dishes, drinks, bouquets. Where growth begins.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AuthSession>
          <CartProvider>
            <header className="bg-sibol-green text-sibol-cream">
              <div className="mx-auto max-w-5xl px-4 py-3 flex items-center gap-3">
                <a href="/" className="font-display text-2xl font-bold tracking-wide">
                  Sibol
                </a>
                <span className="text-xs uppercase tracking-[0.2em] opacity-80">
                  Coffee · Flowers
                </span>
                <nav className="ml-auto flex gap-4 text-sm items-center">
                  <a href="/menu" className="hover:underline">
                    Menu
                  </a>
                  <a href="/track" className="hover:underline">
                    Track
                  </a>
                  <a href="/wall" className="hover:underline">
                    Freedom Wall
                  </a>
                  <a href="/checkout" className="hover:underline">
                    Cart
                  </a>
                  <StaffLink />
                  <AuthButton />
                </nav>
              </div>
            </header>
            <main className="flex-1 w-full mx-auto max-w-5xl px-4 py-6">
              {children}
            </main>
          </CartProvider>
        </AuthSession>
        <footer className="text-center text-xs opacity-70 py-6">
          Sibol Cafe · Where Growth Begins · Cash on pickup
        </footer>
      </body>
    </html>
  );
}
