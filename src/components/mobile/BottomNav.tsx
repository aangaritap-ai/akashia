"use client";

import { useState, useTransition, type ComponentType } from "react";
import { useTranslations } from "next-intl";
import Avatar from "@/components/Avatar";
import { requestCreate, type CreateKind } from "@/components/mobile/create-store";
import Sheet from "@/components/mobile/Sheet";
import { forgetDevice } from "@/components/push/store";
import {
  IconBell,
  IconCalendar,
  IconCamera,
  IconCapsule,
  IconHome,
  IconLogout,
  IconMemorial,
  IconPaw,
  IconPen,
  IconShield,
  IconUsers,
} from "@/components/icons";
import { Link, usePathname, useRouter } from "@/i18n/navigation";

type Icon = ComponentType<{ className?: string }>;

const row =
  "flex w-full items-center gap-4 rounded-2xl px-3 py-3 text-left text-[15px] hover:bg-foreground/[0.04]";

function RowIcon({ icon: Glyph }: { icon: Icon }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
      <Glyph className="h-5 w-5" />
    </span>
  );
}

function Badge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white ring-2 ring-surface">
      {count > 99 ? "99+" : count}
    </span>
  );
}

/**
 * El menú de abajo en celular y tableta: Inicio, Cápsulas, Crear, Avisos y
 * Perfil. En computador se usa el menú de arriba.
 */
export default function BottomNav({
  me,
  unread,
  requests,
  moderator,
  logout,
}: {
  me: { name: string; avatarUrl: string | null };
  unread: number;
  /** Solicitudes de seguimiento sin responder. */
  requests: number;
  moderator: boolean;
  logout: () => Promise<void>;
}) {
  const t = useTranslations("tabs");
  const nav = useTranslations("nav");
  const common = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const [sheet, setSheet] = useState<"create" | "menu" | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [pending, start] = useTransition();

  function close() {
    setSheet(null);
    setLeaving(false);
  }

  function create(kind: CreateKind) {
    close();
    requestCreate(kind);
    if (pathname !== "/inicio") router.push("/inicio");
    else window.scrollTo({ top: 0 });
  }

  function signOut() {
    start(async () => {
      // Sin conexión o si tarda, se sale igual.
      await Promise.race([
        forgetDevice().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
      await logout();
    });
  }

  const menu = [
    { href: "/dashboard/memorial", label: nav("myPage"), icon: IconMemorial },
    {
      href: "/dashboard/connections",
      label: nav("followers"),
      icon: IconUsers,
      badge: requests,
    },
    { href: "/dashboard/guardians", label: nav("guardians"), icon: IconShield },
    { href: "/dashboard/dates", label: nav("dates"), icon: IconCalendar },
    { href: "/dashboard/pets", label: nav("pets"), icon: IconPaw },
    { href: "/dashboard/profile", label: t("settings"), icon: IconPen },
    ...(moderator
      ? [{ href: "/dashboard/moderacion", label: t("moderation"), icon: IconShield }]
      : []),
  ];
  const inMenu = menu.some((item) => pathname.startsWith(item.href));
  const inCapsules =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/capsules");

  const tab = (active: boolean) =>
    `relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10.5px] ${
      active ? "font-semibold text-accent" : "text-muted"
    }`;

  // El chat ocupa toda la pantalla, como una aplicación de mensajes.
  if (pathname === "/chat" || pathname.startsWith("/chat/")) return null;

  return (
    <>
      <nav
        aria-label={t("label")}
        className="bottom-nav fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-border bg-surface/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <Link
          href="/inicio"
          aria-current={pathname === "/inicio" ? "page" : undefined}
          className={tab(pathname === "/inicio")}
        >
          <IconHome className="h-6 w-6" />
          {nav("home")}
        </Link>
        <Link
          href="/dashboard"
          aria-current={inCapsules ? "page" : undefined}
          className={tab(inCapsules)}
        >
          <IconCapsule className="h-6 w-6" />
          {nav("capsules")}
        </Link>
        <button
          type="button"
          onClick={() => setSheet("create")}
          aria-haspopup="dialog"
          className={tab(sheet === "create")}
        >
          <span className="flex h-6 w-11 items-center justify-center rounded-lg bg-accent text-xl font-semibold leading-none text-accent-foreground">
            +
          </span>
          {t("create")}
        </button>
        <Link
          href="/dashboard/notifications"
          aria-current={
            pathname === "/dashboard/notifications" ? "page" : undefined
          }
          aria-label={
            unread > 0 ? t("noticesUnread", { count: unread }) : t("notices")
          }
          className={tab(pathname === "/dashboard/notifications")}
        >
          <span className="relative">
            <IconBell className="h-6 w-6" />
            <span className="absolute -right-2 -top-1">
              <Badge count={unread} />
            </span>
          </span>
          {t("notices")}
        </Link>
        <button
          type="button"
          onClick={() => setSheet("menu")}
          aria-haspopup="dialog"
          className={tab(inMenu || sheet === "menu")}
        >
          <span className="relative">
            <span
              className={`block h-6 w-6 overflow-hidden rounded-full ${
                inMenu ? "ring-2 ring-accent" : "ring-1 ring-border"
              }`}
            >
              {me.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={me.avatarUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-accent/15 font-display text-xs text-accent">
                  {me.name.trim().charAt(0).toUpperCase() || "?"}
                </span>
              )}
            </span>
            <span className="absolute -right-2 -top-1">
              <Badge count={requests} />
            </span>
          </span>
          {t("profile")}
        </button>
      </nav>

      {sheet === "create" && (
        <Sheet label={t("createTitle")} onClose={close}>
          <h2 className="mb-1 px-3 font-display text-xl font-medium">
            {t("createTitle")}
          </h2>
          <button type="button" onClick={() => create("post")} className={row}>
            <RowIcon icon={IconPen} />
            {t("newPost")}
          </button>
          <button type="button" onClick={() => create("story")} className={row}>
            <RowIcon icon={IconCamera} />
            {t("newStory")}
          </button>
          {[
            { href: "/dashboard/capsules/new", label: t("newCapsule"), icon: IconCapsule },
            { href: "/dashboard/pets", label: t("newPet"), icon: IconPaw },
            { href: "/dashboard/dates", label: t("newDate"), icon: IconCalendar },
          ].map((item) => (
            <Link key={item.href} href={item.href} onClick={close} className={row}>
              <RowIcon icon={item.icon} />
              {item.label}
            </Link>
          ))}
        </Sheet>
      )}

      {sheet === "menu" && (
        <Sheet label={t("profile")} onClose={close}>
          <Link
            href="/dashboard/memorial"
            onClick={close}
            className="mb-2 flex items-center gap-3 rounded-2xl border border-border px-3 py-3"
          >
            <Avatar name={me.name} src={me.avatarUrl} />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{me.name}</span>
              <span className="block text-xs text-muted">{t("seeMyPage")}</span>
            </span>
          </Link>
          {menu.slice(1).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={close}
              className={row}
            >
              <RowIcon icon={item.icon} />
              <span className="flex-1">{item.label}</span>
              {"badge" in item && <Badge count={item.badge ?? 0} />}
            </Link>
          ))}
          <div className="mt-2 border-t border-border pt-2">
            {leaving ? (
              <div className="flex flex-wrap items-center gap-4 px-3 py-3 text-sm">
                <span className="flex-1">{t("confirmLogout")}</span>
                <button
                  type="button"
                  onClick={signOut}
                  disabled={pending}
                  className="font-semibold text-red-600 disabled:opacity-50"
                >
                  {common("yes")}
                </button>
                <button
                  type="button"
                  onClick={() => setLeaving(false)}
                  className="text-muted"
                >
                  {common("no")}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLeaving(true)}
                className={`${row} text-red-700`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50">
                  <IconLogout />
                </span>
                {t("logout")}
              </button>
            )}
          </div>
        </Sheet>
      )}
    </>
  );
}
