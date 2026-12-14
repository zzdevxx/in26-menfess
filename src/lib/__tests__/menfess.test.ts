import { describe, expect, it } from "vitest";
import sharp from "sharp";
import QRCode from "qrcode";
import {
  evaluateMessageModeration,
  normalizeModerationText,
} from "@/lib/moderation";
import {
  sanitizeCsvCell,
  validateMenfessPayload,
} from "@/lib/validation";
import { hasPermission } from "@/lib/permissions";
import { resolveSenderLine } from "@/lib/export-jpg";
import { renderMenfessJpg2400x720 } from "@/lib/export-jpg-server";
import {
  generateMessagesCsv,
  generateMessagesPdfBuffer,
} from "@/lib/export-report";
import type { MessageRecord } from "@/types/database";

describe("Moderation Engine & Normalization", () => {
  it("approves clean warm Christmas messages as PENDING (not FLAGGED)", () => {
    const res = evaluateMessageModeration({
      senderName: "Daniel",
      recipientName: "Tim Pelayanan UKK UNNES",
      message:
        "Selamat Natal 2026! Terima kasih sudah melayani dengan sukacita dan kasih sepanjang tahun ini.",
    });

    expect(res.flagged).toBe(false);
    expect(res.initialStatus).toBe("PENDING");
    expect(res.reasons).toHaveLength(0);
  });

  it("detects leetspeak and obfuscated profanity", () => {
    const normalized = normalizeModerationText("D4s4r b4j1ng4n!");
    expect(normalized).toContain("bajingan");

    const res = evaluateMessageModeration({
      senderName: "Anon",
      recipientName: "Seseorang",
      message: "Dasar b4j1ng4n lo!",
    });

    expect(res.flagged).toBe(true);
    expect(res.initialStatus).toBe("FLAGGED");
    expect(res.reasons.length).toBeGreaterThan(0);
  });

  it("detects spaced obfuscated words", () => {
    const res = evaluateMessageModeration({
      senderName: "Anon",
      recipientName: "Dia",
      message: "Dasar k o n t o l",
    });

    expect(res.flagged).toBe(true);
    expect(res.initialStatus).toBe("FLAGGED");
  });

  it("detects spam links, threats, and custom blocked words", () => {
    const linkSpam = evaluateMessageModeration({
      senderName: "Promo",
      recipientName: "Semua",
      message: "Daftar slot gacor maxwin di https://contoh-spam.xyz sekarang!",
    });
    expect(linkSpam.flagged).toBe(true);

    const threat = evaluateMessageModeration({
      senderName: "X",
      recipientName: "Y",
      message: "Awas lu pulang nanti gue habisi",
    });
    expect(threat.flagged).toBe(true);

    const custom = evaluateMessageModeration({
      senderName: "X",
      recipientName: "Y",
      message: "Beli voucher rahasia di kantin",
      customBlockedWords: ["voucher"],
    });
    expect(custom.flagged).toBe(true);
  });
});

describe("Input Validation & Sanitization", () => {
  const opts = {
    maxMessageLength: 400,
    allowAnonymous: true,
    anonymousLabel: "Anonymous",
  };

  it("allows anonymous submission even if senderName is blank", () => {
    const res = validateMenfessPayload(
      {
        senderName: "",
        isAnonymous: true,
        recipientName: "Sahabatku",
        message: "God bless you always!",
      },
      opts
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.senderName).toBe("Anonymous");
      expect(res.data.isAnonymous).toBe(true);
    }
  });

  it("rejects empty non-anonymous sender, honeypot bots, and oversized messages", () => {
    const noSender = validateMenfessPayload(
      {
        senderName: "   ",
        isAnonymous: false,
        recipientName: "Ester",
        message: "Merry Christmas!",
      },
      opts
    );
    expect(noSender.ok).toBe(false);

    const bot = validateMenfessPayload(
      {
        senderName: "Bot",
        isAnonymous: false,
        recipientName: "Ester",
        message: "Merry Christmas!",
        website: "https://bot.example",
      },
      opts
    );
    expect(bot.ok).toBe(false);

    const tooLong = validateMenfessPayload(
      {
        senderName: "Adi",
        isAnonymous: false,
        recipientName: "Ester",
        message: "A".repeat(401),
      },
      opts
    );
    expect(tooLong.ok).toBe(false);
  });

  it("sanitizes CSV cells against formula injection", () => {
    expect(sanitizeCsvCell("=CMD('calc')")).toBe("\"'=CMD('calc')\"");
    expect(sanitizeCsvCell("+1234")).toBe("\"'+1234\"");
  });
});

describe("Role-Based Access Matrix", () => {
  it("enforces exact permissions for super_admin, moderator, and operator", () => {
    expect(hasPermission("super_admin", "manage_settings")).toBe(true);
    expect(hasPermission("super_admin", "run_draw")).toBe(true);

    expect(hasPermission("moderator", "moderate_messages")).toBe(true);
    expect(hasPermission("moderator", "manage_settings")).toBe(false);
    expect(hasPermission("moderator", "run_draw")).toBe(false);

    expect(hasPermission("operator", "run_draw")).toBe(true);
    expect(hasPermission("operator", "export_jpg")).toBe(true);
    expect(hasPermission("operator", "manage_presentation")).toBe(true);
    expect(hasPermission("operator", "moderate_messages")).toBe(false);
    expect(hasPermission("operator", "manage_settings")).toBe(false);
  });
});

describe("JPG 2400x720 Export, PDF, CSV, and QR Code", () => {
  it("renders an exact 2400x720 JPEG buffer with valid dimensions", async () => {
    const jpg = await renderMenfessJpg2400x720({
      eventName: "NATAL UKK UNNES 2026",
      drawNumber: 1,
      recipientName: "Someone Special",
      senderName: "Yohanes",
      isAnonymous: true,
      message:
        "Terima kasih telah menjadi berkat bagi banyak orang. Kiranya sukacita Natal selalu menyertaimu.",
      senderMode: "anonymous",
    });

    const meta = await sharp(jpg).metadata();
    expect(meta.format).toBe("jpeg");
    expect(meta.width).toBe(2400);
    expect(meta.height).toBe(720);
  }, 20000);

  it("resolves all 3 sender export modes correctly", () => {
    const base = {
      eventName: "NATAL UKK UNNES 2026",
      recipientName: "Budi",
      senderName: "Ani",
      isAnonymous: true,
      message: "Selamat Natal!",
    };
    expect(resolveSenderLine({ ...base, senderMode: "sender" })).toBe("Dari: Ani");
    expect(resolveSenderLine({ ...base, senderMode: "anonymous" })).toBe(
      "Dari: Anonymous"
    );
    expect(resolveSenderLine({ ...base, senderMode: "hidden" })).toBeNull();
  });

  it("generates non-empty PDF and CSV reports", () => {
    const sampleMessages: MessageRecord[] = [
      {
        id: "11111111-1111-1111-1111-111111111111",
        sender_name: "Maria",
        is_anonymous: false,
        recipient_name: "Panitia Natal",
        message: "Semangat melayani Tuhan dan sesama!",
        status: "READ",
        moderation_reason: null,
        moderation_metadata: null,
        created_at: "2026-12-14T10:00:00.000Z",
        updated_at: "2026-12-14T10:00:00.000Z",
        drawn_at: "2026-12-14T11:00:00.000Z",
        read_at: "2026-12-14T11:05:00.000Z",
        deleted_at: null,
      },
    ];

    const csv = generateMessagesCsv(sampleMessages);
    expect(csv).toContain("Panitia Natal");
    expect(csv).toContain("Sudah Dibacakan");

    const pdf = generateMessagesPdfBuffer({
      eventName: "NATAL UKK UNNES 2026",
      filterLabel: "Semua Pesan",
      messages: sampleMessages,
    });
    expect(new TextDecoder().decode(pdf.subarray(0, 4))).toBe("%PDF");
  });

  it("generates a valid QR Code data URL for production /send route", async () => {
    const url = await QRCode.toDataURL("https://menfessukk2026.com/send");
    expect(url.startsWith("data:image/png;base64,")).toBe(true);
  });
});
