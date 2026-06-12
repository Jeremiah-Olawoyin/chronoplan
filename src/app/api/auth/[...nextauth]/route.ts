import NextAuth, { NextAuthOptions, Session, User } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { queryOne, withTransaction } from "@/lib/db";
import { initializeDatabase } from "@/lib/init-db";
import { JWT } from "next-auth/jwt";

interface DbUser {
  id: string;
  email: string;
  name: string;
  password_hash: string | null;
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  providers: [
    // ── Credentials (email + password) ───────────────────────
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        await initializeDatabase();

        const user = await queryOne<DbUser>(
          "SELECT id, email, name, password_hash FROM users WHERE email = $1",
          [credentials.email.toLowerCase().trim()]
        );

        if (!user || !user.password_hash) return null;

        const passwordValid = await bcrypt.compare(
          credentials.password,
          user.password_hash
        );
        if (!passwordValid) return null;

        return { id: user.id, email: user.email, name: user.name };
      },
    }),

    // ── Google OAuth ──────────────────────────────────────────
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      authorization: {
        params: {
          scope:
            "openid email profile https://www.googleapis.com/auth/calendar",
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
  ],

  callbacks: {
    async signIn({ user, account, profile }) {
      await initializeDatabase();

      if (account?.provider === "google") {
        const email = user.email ?? profile?.email;
        if (!email) return false;

        await withTransaction(async (client) => {
          // Upsert user
          const existing = await client.query(
            "SELECT id FROM users WHERE email = $1",
            [email]
          );

          let userId: string;
          if (existing.rows.length === 0) {
            const inserted = await client.query(
              `INSERT INTO users (email, name) VALUES ($1, $2) RETURNING id`,
              [email, user.name ?? "Google User"]
            );
            userId = inserted.rows[0].id;
          } else {
            userId = existing.rows[0].id;
          }

          // Upsert OAuth account tokens
          await client.query(
            `INSERT INTO accounts (user_id, provider, provider_account_id, access_token, refresh_token, expires_at, token_type, scope, id_token)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             ON CONFLICT (provider, provider_account_id) DO UPDATE SET
               access_token  = EXCLUDED.access_token,
               refresh_token = COALESCE(EXCLUDED.refresh_token, accounts.refresh_token),
               expires_at    = EXCLUDED.expires_at,
               id_token      = EXCLUDED.id_token`,
            [
              userId,
              account.provider,
              account.providerAccountId,
              account.access_token ?? null,
              account.refresh_token ?? null,
              account.expires_at ?? null,
              account.token_type ?? null,
              account.scope ?? null,
              account.id_token ?? null,
            ]
          );

          user.id = userId;
        });
      }

      return true;
    },

    async jwt({ token, user }: { token: JWT; user?: User }) {
      if (user?.id) {
        token.userId = user.id;
      }

      // On Google sign-in, resolve userId from DB if not already set
      if (!token.userId && token.email) {
        const dbUser = await queryOne<{ id: string }>(
          "SELECT id FROM users WHERE email = $1",
          [token.email]
        );
        if (dbUser) token.userId = dbUser.id;
      }

      return token;
    },

    async session({ session, token }: { session: Session; token: JWT }) {
      if (token.userId) {
        (session.user as { id?: string }).id = token.userId as string;
      }
      return session;
    },
  },

  pages: {
    signIn: "/",
    error: "/",
  },

  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
