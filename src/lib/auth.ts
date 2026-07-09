import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "database" },
  trustHost: true,
  providers: [Google],
  pages: {
    signIn: "/sign-in",
  },
  callbacks: {
    session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
        const u = user as { timezone?: string; timezoneManual?: boolean };
        session.user.timezone = u.timezone ?? "Europe/London";
        session.user.timezoneManual = u.timezoneManual ?? false;
      }
      return session;
    },
  },
});
