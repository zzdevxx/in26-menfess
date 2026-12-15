import crypto from "node:crypto";

export interface SanitizedMenfessInput {
  senderName: string;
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
  options: { maxMessageLength: number }
): { ok: true; data: SanitizedMenfessInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Format payload tidak valid." };
  }

  const body = raw as Record<string, unknown>;

  // Honeypot check: bots often fill hidden fields
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return { ok: false, error: "Permintaan ditolak oleh sistem anti-spam." };
  }

  const rawSender =
    typeof body.senderName === "string" ? sanitizePlainText(body.senderName) : "";
  const rawRecipient =
    typeof body.recipientName === "string"
      ? sanitizePlainText(body.recipientName)
      : "";
  const rawMessage =
    typeof body.message === "string" ? sanitizePlainText(body.message) : "";

  if (rawSender.length < 1) {
    return {
      ok: false,
      error: "Nama pengirim wajib diisi.",
    };
  }

  if (rawSender.length > 80) {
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
      senderName: rawSender,
      recipientName: rawRecipient,
      message: rawMessage,
    },
  };
}

export function hashForRateLimit(value: string): string {
  const salt = process.env.RATE_LIMIT_SALT || "natal-ukk-unnes-2026-default-salt";
  return crypto.createHmac("sha256", salt).update(value).digest("hex");
}

export const REPLY_MAX_LENGTH = 300;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export interface SanitizedReplyInput {
  senderName: string;
  message: string;
}

export function validateReplyPayload(
  raw: unknown,
  options: { maxLength: number } = { maxLength: REPLY_MAX_LENGTH }
): { ok: true; data: SanitizedReplyInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Format payload tidak valid." };
  }

  const body = raw as Record<string, unknown>;

  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return { ok: false, error: "Permintaan ditolak oleh sistem anti-spam." };
  }

  const senderName =
    typeof body.senderName === "string"
      ? sanitizePlainText(body.senderName)
      : "";
  const message =
    typeof body.message === "string" ? sanitizePlainText(body.message) : "";

  if (senderName.length < 1) {
    return { ok: false, error: "Nama pengirim wajib diisi." };
  }
  if (senderName.length > 80) {
    return { ok: false, error: "Nama pengirim maksimal 80 karakter." };
  }
  if (message.length < 2) {
    return { ok: false, error: "Isi reply terlalu singkat (minimal 2 karakter)." };
  }
  if (message.length > options.maxLength) {
    return {
      ok: false,
      error: `Isi reply melebihi batas ${options.maxLength} karakter.`,
    };
  }

  return { ok: true, data: { senderName, message } };
}


