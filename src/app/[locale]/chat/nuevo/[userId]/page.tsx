import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import Conversation from "@/components/chat/Conversation";
import { localizedPath } from "@/i18n/navigation";
import { auth } from "@/lib/auth";
import {
  conversationBetween,
  newConversation,
  openConversation,
} from "@/lib/chat-db";

// "Mensaje" desde el perfil de alguien: abre la conversación que ya existe, o
// la pantalla para empezarla.
export default async function NewConversationPage({
  params,
}: PageProps<"/[locale]/chat/nuevo/[userId]">) {
  const session = await auth();
  const me = session!.user.id;
  const { userId } = await params;
  const locale = await getLocale();

  const existing = await conversationBetween(me, userId);
  if (existing && (await openConversation(me, existing.id))) {
    redirect(localizedPath(`/chat/${existing.id}`, locale));
  }
  const view = await newConversation(me, userId);
  if (!view) redirect(localizedPath("/chat", locale));

  return (
    <main className="flex-1">
      <Conversation
        key={userId}
        // Si la había rechazado, escribir la abre directamente.
        initial={existing ? { ...view, asRequest: false } : view}
      />
    </main>
  );
}
