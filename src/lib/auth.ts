import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./db";
import bcrypt from "bcryptjs";

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        // Find all users with this email (email is unique per tenant, not globally)
        const users = await prisma.user.findMany({
          where: { email: credentials.email as string },
        });

        if (users.length === 0) return null;

        // Check password against each user until we find a match
        for (const user of users) {
          const isValid = await bcrypt.compare(
            credentials.password as string,
            user.password
          );
          if (isValid) {
            return {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role,
              avatar: user.avatar,
              organizationId: user.organizationId,
              isSuperAdmin: user.isSuperAdmin,
            };
          }
        }

        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        token.role = (user as any).role;
        token.avatar = (user as any).avatar;
        token.organizationId = (user as any).organizationId;
        token.isSuperAdmin = (user as any).isSuperAdmin;
      }
      // Re-fetch role and profile from DB to reflect admin changes in real-time
      if (token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { name: true, email: true, avatar: true, role: true, organizationId: true, isSuperAdmin: true },
        });
        if (dbUser) {
          token.name = dbUser.name;
          token.email = dbUser.email;
          token.avatar = dbUser.avatar;
          token.role = dbUser.role;
          token.organizationId = dbUser.organizationId;
          token.isSuperAdmin = dbUser.isSuperAdmin;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.avatar = token.avatar;
        session.user.name = token.name as string;
        session.user.email = token.email as string;
        session.user.organizationId = token.organizationId;
        session.user.isSuperAdmin = token.isSuperAdmin;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
});
