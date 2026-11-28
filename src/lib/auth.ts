import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { accountForGoogle } from "@/lib/google-account";
import { callerLocale } from "@/lib/api-locale";

/** Entró con la contraseña correcta, pero la cuenta está suspendida. */
class SuspendedAccount extends CredentialsSignin {
  code = "suspended";
}

// Anota el idioma de quien entra, solo si todavía no tiene uno. Un fallo aquí
// nunca debe impedir el ingreso.
async function rememberLocale(id: string) {
  try {
    await prisma.user.updateMany({
      where: { id, locale: null },
      data: { locale: await callerLocale() },
    });
  } catch (err) {
    console.error(
      "[Akashia] No se pudo guardar el idioma:",
      err instanceof Error ? err.message : err
    );
  }
}

// El botón y el proveedor solo existen si están las dos claves de Google.
export const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
);

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;
        // Solo se dice a quien demostró que la cuenta es suya.
        if (user.suspendedAt) throw new SuspendedAccount();

        await prisma.user.update({
          where: { id: user.id },
          data: { lastActiveAt: new Date() },
        });

        return { id: user.id, name: user.name, email: user.email };
      },
    }),
    ...(googleEnabled ? [Google] : []),
  ],
  callbacks: {
    // Con Google: solo correos verificados, y se busca o crea la cuenta.
    signIn: async ({ account, profile }) => {
      if (account?.provider !== "google") return true;
      if (profile?.email_verified !== true || !profile.email) return false;
      const own = await accountForGoogle({
        googleId: account.providerAccountId,
        email: profile.email,
        name: profile.name,
      });
      if (own?.suspendedAt) return "/login?error=suspended";
      return own !== null;
    },
    jwt: async ({ token, user, account }) => {
      if (account?.provider === "google") {
        // La sesión debe llevar el id de Akashia, no el que genera Auth.js.
        const own = await prisma.user.findUnique({
          where: { googleId: account.providerAccountId },
          select: { id: true, name: true, email: true },
        });
        if (!own) return null;
        if (user) await rememberLocale(own.id);
        return { ...token, id: own.id, name: own.name, email: own.email };
      }
      if (user?.id) {
        token.id = user.id;
        await rememberLocale(user.id);
        return token;
      }
      // En cada uso de una sesión ya abierta.
      if (typeof token.id === "string") {
        const row = await prisma.user.findUnique({
          where: { id: token.id },
          select: { suspendedAt: true },
        });
        if (!row || row.suspendedAt) return null;
      }
      return token;
    },
    session: async ({ session, token }) => {
      if (session.user) session.user.id = token.id as string;
      return session;
    },
  },
});
