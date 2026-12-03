import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Avatar from "@/components/Avatar";
import {
  ReactivateButton,
  ReportActions,
} from "@/components/safety/ModerationActions";
import { PageHeader, StatusPill } from "@/components/ui";
import { auth } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { isModerator, listReports, listSuspended } from "@/lib/reports-db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("moderation");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function ModerationPage() {
  const session = await auth();
  // Para el resto, esta página no existe.
  if (!(await isModerator(session!.user.id))) notFound();

  const [{ open, resolved }, suspended] = await Promise.all([
    listReports(),
    listSuspended(),
  ]);
  const t = await getTranslations("moderation");
  const safety = await getTranslations("safety");
  const time = await getTranslations("time");
  const locale = await getLocale();
  const ago = (date: Date) => timeAgo(date, locale, time("justNow"));

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-medium text-foreground">
          {t("openTitle")}
          {open.length > 0 && (
            <span className="ml-2 font-sans text-sm text-muted">
              {open.length}
            </span>
          )}
        </h2>
        {open.length === 0 && (
          <p className="rounded-2xl border border-border bg-surface px-6 py-8 text-center text-sm text-muted">
            {t("none")}
          </p>
        )}
        {open.map((r) => (
          <article
            key={r.id}
            className="flex flex-col gap-3 rounded-2xl border border-border bg-surface px-5 py-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill
                tone={r.reason === "CHILD_SAFETY" ? "danger" : "warning"}
              >
                {safety(`reason${r.reason}`)}
              </StatusPill>
              <StatusPill>{t(`kind${r.targetType}`)}</StatusPill>
              <span className="ml-auto text-xs text-muted">
                {ago(r.createdAt)}
              </span>
            </div>

            <dl className="flex flex-col gap-1 text-sm">
              <div>
                <dt className="inline text-muted">{t("author")} </dt>
                <dd className="inline font-semibold">
                  {r.reported?.name ?? t("unknownAuthor")}
                  {r.reported?.suspendedAt && ` · ${t("suspendedTag")}`}
                </dd>
              </div>
              <div>
                <dt className="inline text-muted">{t("reporter")} </dt>
                <dd className="inline">
                  {r.reporter?.name ?? t("deletedAccount")}
                </dd>
              </div>
            </dl>

            {r.excerpt && (
              <blockquote className="max-h-48 overflow-y-auto rounded-xl bg-foreground/[0.04] px-3 py-2 text-sm whitespace-pre-line [overflow-wrap:anywhere]">
                {r.excerpt}
              </blockquote>
            )}
            {r.imageUrl && (
              // Tapada hasta que se pida verla.
              <details className="text-sm">
                <summary className="cursor-pointer text-accent">
                  {t("showImage")}
                </summary>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={r.imageUrl}
                  alt=""
                  loading="lazy"
                  className="mt-2 max-h-96 w-full rounded-xl object-contain"
                />
              </details>
            )}
            {r.details && (
              <p className="text-sm [overflow-wrap:anywhere]">
                <span className="text-muted">{t("note")} </span>
                {r.details}
              </p>
            )}
            {r.linkUrl &&
              (r.linkUrl.startsWith("/") ? (
                <Link
                  href={r.linkUrl}
                  className="self-start text-sm text-accent hover:underline"
                >
                  {t("see")}
                </Link>
              ) : (
                <a
                  href={r.linkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="self-start text-sm text-accent hover:underline"
                >
                  {t("seeVideo")}
                </a>
              ))}

            <ReportActions
              reportId={r.id}
              type={r.targetType}
              name={
                r.reported && !r.reported.isModerator && !r.reported.suspendedAt
                  ? r.reported.name
                  : null
              }
            />
          </article>
        ))}
      </section>

      {suspended.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-medium text-foreground">
            {t("suspendedTitle")}
          </h2>
          <ul className="flex flex-col gap-3 rounded-2xl border border-border bg-surface px-5 py-4">
            {suspended.map((user) => (
              <li key={user.id} className="flex items-center gap-3">
                <Avatar name={user.name} src={user.avatarUrl} size="sm" />
                <span className="min-w-0 flex-1 truncate text-sm">
                  {user.name}
                  <span className="block text-xs text-muted">
                    {ago(user.suspendedAt!)}
                  </span>
                </span>
                <ReactivateButton userId={user.id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {resolved.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-medium text-foreground">
            {t("resolvedTitle")}
          </h2>
          <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-surface px-5">
            {resolved.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center gap-2 py-3 text-sm"
              >
                <span>
                  {safety(`reason${r.reason}`)} · {t(`kind${r.targetType}`)}
                  {r.reported && ` · ${r.reported.name}`}
                </span>
                <span className="ml-auto text-xs text-muted">
                  {r.action && t(`done${r.action}`)} ·{" "}
                  {r.resolvedAt && ago(r.resolvedAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
