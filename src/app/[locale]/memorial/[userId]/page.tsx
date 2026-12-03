import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Avatar from "@/components/Avatar";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { followBetween } from "@/lib/connections";
import { withActivity } from "@/lib/posts-db";
import FollowButton from "@/components/FollowButton";
import JoinGate from "@/components/JoinGate";
import ShareButton from "@/components/ShareButton";
import { IconChat } from "@/components/icons";
import { requireContact } from "@/lib/require-contact";
import MemorialMessageForm from "@/components/MemorialMessageForm";
import MessageCard from "@/components/MessageCard";
import PostComposer from "@/components/PostComposer";
import ProfileHeader from "@/components/ProfileHeader";
import { BlockButton, UnblockButton } from "@/components/safety/BlockButtons";
import ReportButton from "@/components/safety/ReportButton";
import { hasBlocked } from "@/lib/blocks";
import { visibleMessage, visibleUser } from "@/lib/visibility";
import { profileDetails, profileSelect } from "@/lib/profile";

// Al compartir el enlace salen solo la foto y el nombre de la persona. Las
// páginas personales no se ofrecen a los buscadores.
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/memorial/[userId]">): Promise<Metadata> {
  const { userId } = await params;
  const person = await prisma.user.findFirst({
    where: { id: userId, suspendedAt: null },
    select: { name: true, avatarUrl: true },
  });
  if (!person) return { robots: { index: false, follow: false } };
  const title = `${person.name} — Akashia`;
  const description = (await getTranslations("personPage"))("shareDescription", {
    name: person.name,
  });
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      images: [person.avatarUrl || `/${await getLocale()}/opengraph-image`],
    },
  };
}

export default async function MemorialPage({
  params,
}: PageProps<"/[locale]/memorial/[userId]">) {
  const { userId } = await params;

  // El contenido es solo para quien tiene cuenta.
  const session = await auth();
  const viewerId = session?.user?.id ?? null;
  if (!viewerId) {
    const person = await prisma.user.findFirst({
      where: { id: userId, suspendedAt: null },
      select: { name: true, avatarUrl: true },
    });
    if (!person) notFound();
    return (
      <JoinGate
        kind="person"
        name={person.name}
        photoUrl={person.avatarUrl}
        path={`/memorial/${userId}`}
      />
    );
  }
  await requireContact(viewerId, `/memorial/${userId}`);
  const isOwner = viewerId === userId;

  // Si la bloqueé, se explica y se puede deshacer.
  if (!isOwner && (await hasBlocked(viewerId, userId))) {
    const blocked = await prisma.user.findFirst({
      where: { id: userId, suspendedAt: null },
      select: { name: true },
    });
    if (!blocked) notFound();
    const safety = await getTranslations("safety");
    return (
      <main className="flex-1 flex justify-center px-4 sm:px-6 py-16">
        <div className="flex h-fit w-full max-w-md flex-col items-center gap-3 rounded-2xl border border-border bg-surface px-6 py-10 text-center">
          <h1 className="font-display text-2xl text-foreground">
            {safety("youBlocked", { name: blocked.name })}
          </h1>
          <p className="text-sm text-muted">{safety("youBlockedHint")}</p>
          <UnblockButton userId={userId} />
        </div>
      </main>
    );
  }

  const owner = await prisma.user.findFirst({
    where: { AND: [{ id: userId }, visibleUser(viewerId)] },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      ...profileSelect,
      memorialMessages: {
        where: {
          AND: [
            { petId: null, ...(isOwner ? {} : { isPublic: true }) },
            visibleMessage(viewerId),
          ],
        },
        orderBy: { createdAt: "desc" },
      },
      pets: {
        select: { id: true, name: true, photoUrl: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!owner) notFound();
  const posts = await withActivity(owner.memorialMessages, viewerId);
  const t = await getTranslations("personPage");
  const share = await getTranslations("share");
  const locale = await getLocale();

  // Solo quien tiene sesión puede seguir.
  const follow =
    viewerId && !isOwner
      ? await followBetween(viewerId, owner.id)
      : null;

  return (
    <main className="flex-1 flex flex-col items-center px-4 sm:px-6 py-10 sm:py-14">
      <div className="w-full max-w-xl flex flex-col gap-8">
        <ProfileHeader
          name={owner.name}
          avatarUrl={owner.avatarUrl}
          // El cumpleaños lo ven la persona y sus seguidores aprobados.
          {...profileDetails(
            owner,
            isOwner || follow?.state === "following",
            locale
          )}
          eyebrow={t("eyebrow")}
          subtitle={t("subtitle")}
          count={owner.memorialMessages.length}
        />

        {!isOwner && (
          <div className="flex flex-col items-end gap-3 -mt-4">
            {follow && (
              <FollowButton
                userId={owner.id}
                initialState={follow.state}
                initialConnectionId={follow.connectionId}
              />
            )}
            <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
              <Link
                href={`/chat/nuevo/${owner.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-accent hover:border-accent"
              >
                <IconChat className="h-4 w-4" />
                {share("message")}
              </Link>
              <ShareButton
                path={`/memorial/${owner.id}`}
                text={share("page", { name: owner.name })}
              />
              <ReportButton
                type="USER"
                id={owner.id}
                signedIn={Boolean(viewerId)}
                canBlock
                showIcon
              />
              {viewerId && <BlockButton userId={owner.id} name={owner.name} />}
            </div>
          </div>
        )}

        {owner.pets.length > 0 && (
          <section
            aria-label={t("petsLabel")}
            className="rounded-2xl border border-border bg-surface px-5 py-4 shadow-sm"
          >
            <h2 className="font-display font-medium text-lg text-foreground">
              {t("pets")}
            </h2>
            <ul className="mt-3 flex flex-wrap gap-4">
              {owner.pets.map((pet) => (
                <li key={pet.id}>
                  <Link
                    href={`/huellitas/${pet.id}`}
                    className="flex w-20 flex-col items-center gap-1.5 text-center"
                  >
                    <Avatar name={pet.name} src={pet.photoUrl} size="lg" />
                    <span className="w-full truncate text-xs text-foreground">
                      {pet.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* En la página propia se publica; en la de otros se deja un mensaje. */}
        {isOwner ? (
          <PostComposer
            me={{ id: owner.id, name: owner.name, avatarUrl: owner.avatarUrl }}
          />
        ) : (
          <MemorialMessageForm
            userId={owner.id}
            myName={session!.user!.name ?? ""}
            ownerName={owner.name}
            isOwner={false}
          />
        )}

        <div className="flex flex-col gap-4">
          {owner.memorialMessages.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface px-6 py-10 text-center text-muted">
              {t("empty")}
            </div>
          ) : (
            posts.map((m, i) => (
              <MessageCard
                key={m.id}
                m={m}
                author={owner}
                index={i}
                canDelete={isOwner}
                viewerId={viewerId}
              />
            ))
          )}
        </div>
      </div>
    </main>
  );
}
