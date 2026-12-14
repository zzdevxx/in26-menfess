import crypto from "node:crypto";

export interface SanitizedMenfessInput {
  senderName: string;
  isAnonymous: boolean;
  recipientName: string;
  message: string;
}

export function sanitizePlainText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[<>]/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function validateMenfessPayload(
  raw: unknown,
  options: { maxMessageLength: number; allowAnonymous: boolean; anonymousLabel: string }
): { ok: true; data: SanitizedMenfessInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Format payload tidak valid." };
  }

  const body = raw as Record<string, unknown>;

  // Honeypot check: bots often fill hidden fields
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return { ok: false, error: "Permintaan ditolak oleh sistem anti-spam." };
  }

  const isAnonymous =
    options.allowAnonymous && typeof body.isAnonymous === "boolean"
      ? body.isAnonymous
      : false;

  const rawSender =
    typeof body.senderName === "string" ? sanitizePlainText(body.senderName) : "";
  const rawRecipient =
    typeof body.recipientName === "string"
      ? sanitizePlainText(body.recipientName)
      : "";
  const rawMessage =
    typeof body.message === "string" ? sanitizePlainText(body.message) : "";

  const effectiveSender =
    rawSender.length > 0
      ? rawSender
      : isAnonymous
      ? options.anonymousLabel || "Anonymous"
      : "";

  if (!effectiveSender || effectiveSender.length < 1) {
    return {
      ok: false,
      error: options.allowAnonymous
        ? "Nama pengirim wajib diisi atau pilih opsi anonim."
        : "Nama pengirim wajib diisi.",
    };
  }

  if (effectiveSender.length > 80) {
    return {
      ok: false,
      error: "Nama pengirim maksimal 80 karakter.",
    };
  }

  if (!rawRecipient || rawRecipient.length < 1) {
    return {
      ok: false,
      error: "Nama penerima (To Someone) wajib diisi.",
    };
  }

  if (rawRecipient.length > 80) {
    return {
      ok: false,
      error: "Nama penerima maksimal 80 karakter.",
    };
  }

  if (!rawMessage || rawMessage.length < 3) {
    return {
      ok: false,
      error: "Isi pesan terlalu singkat (minimal 3 karakter).",
    };
  }

  if (rawMessage.length > options.maxMessageLength) {
    return {
      ok: false,
      error: `Isi pesan melebihi batas ${options.maxMessageLength} karakter.`,
    };
  }

  return {
    ok: true,
    data: {
      senderName: effectiveSender,
      isAnonymous,
      recipientName: rawRecipient,
      message: rawMessage,
    },
  };
}

export function hashForRateLimit(value: string): string {
  const salt = process.env.RATE_LIMIT_SALT || "natal-ukk-unnes-2026-default-salt";
  return crypto.createHmac("sha256", salt).update(value).digest("hex");
}

export function sanitizeCsvCell(value: string | null | undefined): string {
  const text = String(value ?? "").replace(/\r?\n/g, " ");
  // Neutralize CSV formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}
