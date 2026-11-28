"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import ReportDialog from "@/components/safety/ReportDialog";
import { IconFlag } from "@/components/icons";
import type { ReportKind } from "@/lib/reports";

const quiet =
  "inline-flex items-center gap-1 text-xs text-muted hover:text-red-600 hover:underline";

/** "Reportar". Sin sesión lleva primero a entrar. */
export default function ReportButton({
  type,
  id,
  signedIn,
  canBlock = false,
  label,
  showIcon = false,
  className = quiet,
  onBlocked,
}: {
  type: ReportKind;
  id: string;
  signedIn: boolean;
  canBlock?: boolean;
  /** Nombre para lectores de pantalla, si "Reportar" no basta. */
  label?: string;
  showIcon?: boolean;
  className?: string;
  onBlocked?: () => void;
}) {
  const t = useTranslations("safety");
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() =>
          signedIn
            ? setOpen(true)
            : router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`)
        }
        className={className}
      >
        {showIcon && <IconFlag className="h-3.5 w-3.5" />}
        {t("report")}
      </button>
      {open && (
        <ReportDialog
          type={type}
          id={id}
          canBlock={canBlock}
          onClose={(blocked) => {
            setOpen(false);
            if (blocked) onBlocked?.();
          }}
        />
      )}
    </>
  );
}
