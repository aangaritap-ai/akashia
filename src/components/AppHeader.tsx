import { getLocale, getTranslations } from "next-intl/server";
import { Link, localizedPath } from "@/i18n/navigation";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { visibleNotifications } from "@/lib/visibility";
import DashboardNav from "@/components/DashboardNav";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import NavHistoryButtons from "@/components/NavHistoryButtons";
import BottomNav from "@/components/mobile/BottomNav";
import ChatLink from "@/components/chat/ChatLink";
import ChatDock from "@/components/chat/dock/ChatDock";
import { chatPending } from "@/lib/chat-db";
import NotificationBell from "@/components/notifications/NotificationBell";
import { IconSearch } from "@/components/icons";
import { pendingReceivedCount } from "@/lib/connections";
import LogoutButton from "@/components/push/LogoutButton";
import { Logo } from "@/components/Logo";

export default async function AppHeader() {
  const session = await auth();
  // Si la base está despertando, el encabezado no debe tumbar la página. Y una
  // cuenta eliminada en otro equipo se muestra como sin sesión.
  const data = session?.user
    ? await Promise.all([
        prisma.notification.count({
          where: { AND: [visibleNotifications(session.user.id), { read: false }] },
        }),
        prisma.user.findUnique({
          where: { id: session.user.id },
          select: { id: true, name: true, avatarUrl: true, isModerator: true },
        }),
        pendingReceivedCount(session.user.id),
        chatPending(session.user.id),
      ]).catch(() => null)
    : null;
  const me = data?.[1];
  const t = await getTranslations("header");
  const common = await getTranslations("common");
  const locale = await getLocale();

  if (!data || !me) {
    return (
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border px-3 sm:px-6 py-2.5 flex items-center gap-2 sm:gap-3">
        <NavHistoryButtons />
        <Link href="/" className="text-foreground shrink-0">
          <Logo markClassName="w-7 h-7" />
        </Link>
        <div className="flex-1" />
        <div className="flex items-center gap-1 sm:gap-2 shrink-0 text-sm">
          {/* En celular no cabe: allí está al pie de la portada y del acceso. */}
          <span className="hidden sm:block">
            <LanguageSwitcher compact />
          </span>
          <Link
            href="/login"
            className="px-2 sm:px-3 py-1.5 rounded-lg whitespace-nowrap text-muted hover:text-foreground hover:bg-foreground/[0.04]"
          >
            {common("signIn")}
          </Link>
          <Link
            href="/signup"
            className="px-2.5 sm:px-3 py-1.5 rounded-lg whitespace-nowrap bg-accent text-background font-semibold hover:brightness-110"
          >
            {common("createAccount")}
          </Link>
        </div>
      </header>
    );
  }

  const unreadCount = data[0];

  async function logout() {
    "use server";
    await signOut({ redirectTo: localizedPath("/", locale) });
  }

  const initial = me.name.trim().charAt(0).toUpperCase() || "?";

  return (
    <>
    <header className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
      <div className="px-3 sm:px-6 py-2.5 flex items-center gap-3">
        <NavHistoryButtons />

        <Link href="/inicio" className="text-foreground shrink-0">
          <Logo markClassName="w-7 h-7" />
        </Link>

        <div className="flex-1 min-w-0 hidden lg:flex justify-center">
          <DashboardNav />
        </div>

        {/* En celular y tableta, avisos, perfil y salir están abajo. */}
        <Link
          href="/dashboard/connections"
          aria-label={t("search")}
          title={t("search")}
          className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-foreground/[0.04] hover:text-foreground lg:hidden"
        >
          <IconSearch />
        </Link>
        <ChatLink initial={data[3]} className="-ml-1 lg:hidden" />

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <ChatLink initial={data[3]} dock />
          <NotificationBell unread={unreadCount} />

          <Link
            href="/dashboard/profile"
            aria-label={t("profile")}
            className="w-9 h-9 rounded-full overflow-hidden border border-border shrink-0"
          >
            {me.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={me.avatarUrl}
                alt={me.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-accent/15 text-accent flex items-center justify-center font-display text-sm">
                {initial}
              </div>
            )}
          </Link>

          <LogoutButton action={logout} label={t("logout")} />
        </div>
      </div>

    </header>
    <ChatDock
      me={{ id: me.id, name: me.name, avatarUrl: me.avatarUrl }}
      initialCount={data[3]}
    />
    <BottomNav
      me={{ name: me.name, avatarUrl: me.avatarUrl }}
      unread={unreadCount}
      requests={data[2]}
      moderator={me.isModerator}
      logout={logout}
    />
    </>
  );
}
