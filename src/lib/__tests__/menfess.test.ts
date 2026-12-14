import { describe, expect, it } from "vitest";
import QRCode from "qrcode";
import {
  evaluateMessageModeration,
  normalizeModerationText,
} from "@/lib/moderation";
import { validateMenfessPayload } from "@/lib/validation";
import { hasPermission } from "@/lib/permissions";
import { resolveSenderLine } from "@/lib/export-jpg";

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
  const opts = { maxMessageLength: 400 };

  it("rejects an empty sender even when isAnonymous is sent", () => {
    const res = validateMenfessPayload(
      {
        senderName: "   ",
        isAnonymous: true,
        recipientName: "Sahabatku",
        message: "God bless you always!",
      },
      opts
    );

    expect(res.ok).toBe(false);
  });

  it("rejects empty sender, honeypot bots, and oversized messages", () => {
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

});

describe("Role-Based Access Matrix", () => {
  it("enforces exact permissions for super_admin, moderator, and operator", () => {
    expect(hasPermission("super_admin", "manage_settings")).toBe(true);
    expect(hasPermission("super_admin", "manage_admins")).toBe(true);

    expect(hasPermission("moderator", "moderate_messages")).toBe(true);
    expect(hasPermission("moderator", "manage_settings")).toBe(false);

    expect(hasPermission("operator", "export_jpg")).toBe(true);
    expect(hasPermission("operator", "moderate_messages")).toBe(false);
    expect(hasPermission("operator", "manage_settings")).toBe(false);
  });
});

describe("JPG export sender line and QR Code", () => {
  it("always names the sender", () => {
    expect(
      resolveSenderLine({
        eventName: "NATAL UKK UNNES 2026",
        recipientName: "Budi",
        senderName: "Ani",
        message: "Selamat Natal!",
      })
    ).toBe("Dari: Ani");
  });

  it("generates a valid QR Code data URL for production /send route", async () => {
    const url = await QRCode.toDataURL("https://menfessukk2026.com/send");
    expect(url.startsWith("data:image/png;base64,")).toBe(true);
  });
});
