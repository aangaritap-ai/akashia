"use client";

import { useTransition } from "react";
import { forgetDevice } from "@/components/push/store";
import { IconLogout } from "@/components/icons";

/**
 * Cerrar sesión. Antes este aparato deja de recibir los avisos de la cuenta,
 * para que no los vea quien lo use después.
 */
export default function LogoutButton({
  action,
  label,
}: {
  action: () => Promise<void>;
  label: string;
}) {
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      aria-label={label}
      disabled={pending}
      onClick={() =>
        start(async () => {
          // Sin conexión o si tarda, se sale igual.
          await Promise.race([
            forgetDevice().catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 2500)),
          ]);
          await action();
        })
      }
      className="w-9 h-9 flex items-center justify-center rounded-full text-muted hover:text-red-600 hover:bg-foreground/[0.04] disabled:opacity-50"
    >
      <IconLogout />
    </button>
  );
}
