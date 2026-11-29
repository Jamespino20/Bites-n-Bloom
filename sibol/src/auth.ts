import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { db } from "@/prisma/db";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: string } & Record<string, unknown> & {
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    role?: string;
  }
}

async function ensureUser(email: string, name?: string | null) {
  const lower = email.toLowerCase();
  const existing = await db.orm.public.User.where({ email: lower }).first();
  if (existing) return existing;
  return db.orm.public.User.create({ email: lower, name: name ?? null });
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "missing",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "missing",
    }),
    // NOTE: Email magic links deferred — v4 requires a DB adapter for them.
    // Google-only until post-Dec-1; Resend key stays parked in .env.
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async signIn({ user }) {
      if (!user.email) return false;
      await ensureUser(user.email, user.name);
      return true;
    },
    async jwt({ token, user }) {
      if (user?.email) {
        const app = await ensureUser(user.email, user.name);
        token.userId = app.id;
        token.role = app.role;
      } else if (token.userId) {
        const app = await db.orm.public.User.first({ id: token.userId as string });
        if (app) token.role = app.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.userId) {
        session.user.id = token.userId as string;
        session.user.role = (token.role as string) ?? "CUSTOMER";
      }
      return session;
    },
  },
};
