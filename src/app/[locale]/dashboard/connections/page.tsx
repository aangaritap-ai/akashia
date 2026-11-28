import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ConnectionSearch from "@/components/ConnectionSearch";
import FollowButton from "@/components/FollowButton";
import PersonCard, { personGridClass } from "@/components/connections/PersonCard";
import RemoveFollowerButton from "@/components/connections/RemoveFollowerButton";
import RequestButtons from "@/components/connections/RequestButtons";
import Suggestions from "@/components/connections/Suggestions";
import { PageHeader } from "@/components/ui";
import {
  followFromRow,
  followRequests,
  newcomers,
  suggestions,
} from "@/lib/connections";
import { visibleUser } from "@/lib/visibility";

function Section({
  title,
  count,
  empty,
  children,
}: {
  title: string;
  count: number;
  empty?: string;
  children: ReactNode;
}) {
  if (count === 0 && !empty) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display font-medium text-xl text-foreground">
        {title}
        {count > 0 && (
          <span className="ml-2 text-sm text-muted font-sans">{count}</span>
        )}
      </h2>
      {count === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-6 py-8 text-center text-sm text-muted">
          {empty}
        </div>
      ) : (
        <div className={personGridClass}>{children}</div>
      )}
    </section>
  );
}

export default async function FollowersPage() {
  const session = await auth();
  const me = session!.user.id;

  const select = { id: true, name: true, avatarUrl: true } as const;

  // incoming: quienes me siguen. outgoing: a quienes sigo o pedí seguir.
  const [requests, incoming, outgoing, suggested] = await Promise.all([
    followRequests(me),
    prisma.connection.findMany({
      where: {
        addresseeId: me,
        status: "ACCEPTED",
        requester: visibleUser(me),
      },
      include: { requester: { select } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.connection.findMany({
      where: { requesterId: me, addressee: visibleUser(me) },
      include: { addressee: { select } },
      orderBy: { createdAt: "desc" },
    }),
    suggestions(me),
  ]);

  const t = await getTranslations("followers");
  const newPeople = await newcomers(
    me,
    suggested.map((p) => p.id)
  );
  const following = outgoing.filter((c) => c.status === "ACCEPTED");
  const sent = outgoing.filter((c) => c.status === "PENDING");

  const myFollowOf = (userId: string) =>
    followFromRow(outgoing.find((c) => c.addresseeId === userId) ?? null);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
      />

      <ConnectionSearch />

      <Section title={t("requests")} count={requests.length}>
        {requests.map((r) => (
          <PersonCard key={r.connectionId} person={r.person} mutuals={r.mutuals}>
            <RequestButtons
              connectionId={r.connectionId}
              personId={r.person.id}
              layout="stack"
            />
          </PersonCard>
        ))}
      </Section>

      <Suggestions title={t("suggestions")} people={suggested} />

      <Suggestions
        title={t("newPeople")}
        people={newPeople}
        empty={t("noNewPeople")}
      />

      <Section
        title={t("followingYou")}
        count={incoming.length}
        empty={t("noFollowers")}
      >
        {incoming.map((c) => {
          const mine = myFollowOf(c.requesterId);
          return (
            <PersonCard key={c.id} person={c.requester}>
              <FollowButton
                key={`${mine.state}-${mine.connectionId}`}
                variant="card"
                userId={c.requesterId}
                initialState={mine.state}
                initialConnectionId={mine.connectionId}
              />
              <RemoveFollowerButton
                connectionId={c.id}
                personId={c.requesterId}
              />
            </PersonCard>
          );
        })}
      </Section>

      <Section
        title={t("following")}
        count={following.length}
        empty={t("notFollowing")}
      >
        {following.map((c) => (
          <PersonCard key={c.id} person={c.addressee}>
            <FollowButton
              variant="card"
              userId={c.addresseeId}
              initialState="following"
              initialConnectionId={c.id}
            />
          </PersonCard>
        ))}
      </Section>

      <Section title={t("sent")} count={sent.length}>
        {sent.map((c) => (
          <PersonCard key={c.id} person={c.addressee}>
            <FollowButton
              variant="card"
              userId={c.addresseeId}
              initialState="sent"
              initialConnectionId={c.id}
            />
          </PersonCard>
        ))}
      </Section>
    </div>
  );
}
