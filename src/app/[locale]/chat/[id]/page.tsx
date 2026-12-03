import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import Conversation from "@/components/chat/Conversation";
import { localizedPath } from "@/i18n/navigation";
import { auth } from "@/lib/auth";
import { openConversation } from "@/lib/chat-db";

export default async function ConversationPage({
  params,
}: PageProps<"/[locale]/chat/[id]">) {
  const session = await auth();
  const view = await openConversation(session!.user.id, (await params).id);
  // Ya no existe, o dejó de verse (bloqueo, suspensión).
  if (!view) redirect(localizedPath("/chat", await getLocale()));

  return (
    <main className="flex-1">
      <Conversation key={view.id} initial={view} />
    </main>
  );
}
