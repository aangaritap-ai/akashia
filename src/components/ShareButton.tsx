"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { IconShare } from "@/components/icons";
import { localizedPath } from "@/i18n/navigation";

const quiet =
  "inline-flex items-center gap-1 text-xs text-muted hover:text-accent hover:underline";

/**
 * Compartir una página o publicación con las aplicaciones del celular
 * (WhatsApp y demás). Donde no se puede, copia el enlace.
 */
export default function ShareButton({
  path,
  text,
  label,
  iconOnly = false,
  caption,
  className = quiet,
}: {
  /** Dirección dentro de Akashia, sin idioma. */
  path: string;
  /** La frase que acompaña el enlace. */
  text: string;
  /** Nombre para lectores de pantalla, si "Compartir" no basta. */
  label?: string;
  iconOnly?: boolean;
  /** El texto visible, si no es "Compartir". */
  caption?: string;
  className?: string;
}) {
  const t = useTranslations("share");
  const locale = useLocale();
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.origin + localizedPath(path, locale);
    if (navigator.share) {
      try {
        await navigator.share({ title: "Akashia", text, url });
        return;
      } catch (err) {
        // Cerrar el menú de compartir no es un error.
        if ((err as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(t("copyThis"), url);
    }
  }

  return (
    <span className={`relative ${caption ? "flex" : "inline-flex"}`}>
      <button
        type="button"
        onClick={share}
        aria-label={label ?? caption ?? t("share")}
        title={caption ?? t("share")}
        className={className}
      >
        <IconShare
          className={
            iconOnly ? "h-[18px] w-[18px]" : caption ? "mx-1 h-4 w-4" : "h-3.5 w-3.5"
          }
        />
        {!iconOnly && (caption ?? t("share"))}
      </button>
      {copied && (
        <span
          role="status"
          className="absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground px-3 py-1.5 text-xs text-background shadow-lg"
        >
          {t("copied")}
        </span>
      )}
    </span>
  );
}
