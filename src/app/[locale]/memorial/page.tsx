import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { localizedPath } from "@/i18n/navigation";
import { auth } from "@/lib/auth";

// La dirección antigua del feed. Con cuenta se ve dentro de Inicio; sin ella
// hay que crearla.
export default async function MemorialFeedPage() {
  const session = await auth();
  const locale = await getLocale();
  redirect(
    localizedPath(
      session?.user?.id ? "/inicio" : "/signup?callbackUrl=%2Finicio",
      locale
    )
  );
}
