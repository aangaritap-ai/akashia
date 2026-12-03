import InboxList from "@/components/chat/InboxList";
import { auth } from "@/lib/auth";
import { inbox } from "@/lib/chat-db";
import { touchPresence } from "@/lib/presence";

export default async function ChatPage() {
  const session = await auth();
  await touchPresence(session!.user.id);
  const data = await inbox(session!.user.id);

  return (
    <main className="flex-1 lg:px-6 lg:py-8">
      <div className="mx-auto w-full max-w-xl">
        <InboxList initial={data} myName={session!.user.name ?? ""} />
      </div>
    </main>
  );
}
