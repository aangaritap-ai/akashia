"use client";

import { useTranslations } from "next-intl";
import Avatar from "@/components/Avatar";
import type { ChatPerson } from "@/lib/chat";

const DOT = {
  xs: "h-2 w-2",
  sm: "h-2.5 w-2.5",
  md: "h-3 w-3",
  lg: "h-3.5 w-3.5",
  xl: "h-4 w-4",
} as const;

/** La foto con el punto verde cuando la persona está en línea. */
export default function OnlineAvatar({
  person,
  size = "md",
}: {
  person: ChatPerson;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}) {
  const t = useTranslations("chat");

  return (
    <span className="relative inline-flex shrink-0">
      <Avatar
        name={person.name}
        src={person.avatarUrl}
        size={size === "xs" ? "sm" : size}
        className={size === "xs" ? "!h-7 !w-7 !text-xs" : ""}
      />
      {person.online && (
        <span
          role="img"
          aria-label={t("online")}
          className={`absolute bottom-0 right-0 rounded-full bg-emerald-500 ring-2 ring-surface ${DOT[size]}`}
        />
      )}
    </span>
  );
}
