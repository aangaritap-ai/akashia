import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Avatar from "@/components/Avatar";
import { IconLock } from "@/components/icons";

/**
 * Lo único que ve quien no tiene cuenta al abrir un enlace compartido: el
 * nombre, la foto y cómo entrar. Después vuelve a esa misma página.
 */
export default function JoinGate({
  name,
  photoUrl,
  path,
  kind,
}: {
  name: string;
  photoUrl: string | null;
  path: string;
  kind: "person" | "pet";
}) {
  const t = useTranslations("join");
  const back = encodeURIComponent(path);

  return (
    <main className="flex-1 flex justify-center px-4 sm:px-6 py-12 sm:py-16">
      <div className="reveal flex h-fit w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-border bg-surface px-6 py-9 text-center shadow-sm">
        <Avatar name={name} src={photoUrl} size="xl" />
        <h1 className="font-display font-medium text-3xl text-foreground [overflow-wrap:anywhere]">
          {name}
        </h1>
        <p className="flex items-start gap-2 text-sm leading-relaxed text-muted">
          <IconLock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          <span>{t(kind === "pet" ? "pet" : "person", { name })}</span>
        </p>
        <Link
          href={`/signup?callbackUrl=${back}`}
          className="mt-1 w-full rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-background shadow-sm hover:brightness-110"
        >
          {t("create")}
        </Link>
        <Link
          href={`/login?callbackUrl=${back}`}
          className="w-full rounded-xl border border-border px-5 py-3 text-sm font-semibold text-foreground hover:bg-foreground/[0.03]"
        >
          {t("haveAccount")}
        </Link>
        <p className="text-xs text-muted">{t("free")}</p>
      </div>
    </main>
  );
}
