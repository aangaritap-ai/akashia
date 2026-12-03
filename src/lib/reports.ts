// Reportes: lo que se puede reportar y por qué. Sin dependencias de servidor.

export const REPORT_TARGETS = [
  "USER",
  "POST",
  "COMMENT",
  "STORY",
  "PET",
  "MESSAGE",
] as const;

export type ReportKind = (typeof REPORT_TARGETS)[number];

/** En el orden en que se ofrecen; los más graves primero. */
export const REPORT_REASONS = [
  "CHILD_SAFETY",
  "SEXUAL",
  "VIOLENCE",
  "HARASSMENT",
  "HATE",
  "IMPERSONATION",
  "SPAM",
  "OTHER",
] as const;

export type ReportReasonKind = (typeof REPORT_REASONS)[number];

export const MODERATION_ACTIONS = ["remove", "suspend", "dismiss"] as const;

export type ModerationAction = (typeof MODERATION_ACTIONS)[number];

export const MAX_REPORT_DETAILS = 500;

/** Cuánto se conserva un reporte ya resuelto. */
export const REPORT_KEEP_DAYS = 365;
