import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Avatar from "@/components/Avatar";
import { UnblockButton } from "@/components/safety/BlockButtons";
import { listBlocked } from "@/lib/blocks";
import { LEGAL } from "@/lib/legal";
import { isModerator, openReportCount } from "@/lib/reports-db";

/** "Seguridad y ayuda" en el perfil. */
export default async function SafetySection({ userId }: { userId: string }) {
  const t = await getTranslations("safety");
  const blocked = await listBlocked(userId);
  const pending = (await isModerator(userId)) ? await openReportCount() : null;
  const link = "text-accent hover:underline";

  return (
    <section
      id="seguridad"
      className="flex scroll-mt-32 flex-col gap-4 rounded-2xl border border-border bg-surface px-5 py-4"
    >
      <h2 className="text-sm font-semibold text-foreground">{t("section")}</h2>

      {pending !== null && (
        <Link
          href="/dashboard/moderacion"
          className="flex items-center justify-between rounded-xl border border-gold/60 px-4 py-3 text-sm font-semibold text-accent hover:bg-foreground/[0.03]"
        >
          {t("moderation")}
          <span className="text-xs font-normal text-muted">
            {t("pending", { count: pending })}
          </span>
        </Link>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="text-sm text-muted">{t("blockedTitle")}</h3>
        {blocked.length === 0 ? (
          <p className="text-xs text-muted">{t("noBlocked")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {blocked.map((person) => (
              <li key={person.id} className="flex items-center gap-3">
                <Avatar name={person.name} src={person.avatarUrl} size="sm" />
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                  {person.name}
                </span>
                <UnblockButton userId={person.id} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <ul className="flex flex-col gap-1.5 border-t border-border pt-3 text-sm">
        <li>
          <a href={`mailto:${LEGAL.contact}`} className={link}>
            {t("contact")}
          </a>
          <span className="block text-xs text-muted">{LEGAL.contact}</span>
        </li>
        <li>
          <Link href="/seguridad-infantil" className={link}>
            {t("childStandards")}
          </Link>
        </li>
        <li>
          <Link href="/privacidad" className={link}>
            {t("privacy")}
          </Link>
        </li>
        <li>
          <Link href="/terminos" className={link}>
            {t("terms")}
          </Link>
        </li>
      </ul>
    </section>
  );
}
