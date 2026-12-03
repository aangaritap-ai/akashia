import { getTranslations } from "next-intl/server";
import InboxList from "@/components/chat/InboxList";
import { PageHeader } from "@/components/ui";
import { auth } from "@/lib/auth";
import { inbox } from "@/lib/chat-db";

export default async function ChatPage() {
  const session = await auth();
  const data = await inbox(session!.user.id);
  const t = await getTranslations("chat");

  return (
    <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
        <PageHeader title={t("title")} />
        <InboxList initial={data} />
      </div>
    </main>
  );
}
