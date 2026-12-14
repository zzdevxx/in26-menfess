"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/api";

// A stable per-device id keeps the rate limit fair when hundreds of phones
// share the venue Wi-Fi and therefore one public IP address.
function getDeviceId(): string {
  const key = "ukk-device-id";
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    const next =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(key, next);
    return next;
  } catch {
    return "";
  }
}

export function SendMenfessForm({ maxLength }: { maxLength: number }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [senderName, setSenderName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [message, setMessage] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const remaining = maxLength - message.length;
  const nearLimit = remaining <= Math.max(30, Math.floor(maxLength * 0.12));
  const inputClass = "ink-field";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedSender = senderName.trim();
    const trimmedRecipient = recipientName.trim();
    const trimmedMessage = message.trim();

    if (trimmedSender.length < 1) {
      setErrorMsg("Isi namamu dulu, ya.");
      return;
    }
    if (trimmedRecipient.length < 1) {
      setErrorMsg("Isi nama penerima pesan.");
      return;
    }
    if (trimmedMessage.length < 3) {
      setErrorMsg("Pesan terlalu singkat. Tulis minimal 3 karakter.");
      return;
    }
    if (message.length > maxLength) {
      setErrorMsg(`Pesan melebihi batas ${maxLength} karakter.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: trimmedSender,
          recipientName: trimmedRecipient,
          message: trimmedMessage,
          website: websiteHp,
          deviceId: getDeviceId(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          data.error || "Gagal mengirim pesan. Periksa kembali isianmu.";
        setErrorMsg(msg);
        showToast(msg, "error");
        setSubmitting(false);
        return;
      }

      showToast("Pesan berhasil dikirim.", "success");
      router.push("/success");
    } catch {
      const msg = "Koneksi bermasalah. Coba kirim ulang sebentar lagi.";
      setErrorMsg(msg);
      showToast(msg, "error");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-7" noValidate>
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website-hp">Website</label>
        <input
          id="website-hp"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={websiteHp}
          onChange={(e) => setWebsiteHp(e.target.value)}
        />
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#9b2c2c]/40 bg-[#9b2c2c]/10 px-4 py-3 text-sm text-[#7a1f1f]"
        >
          {errorMsg}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="senderName"
            className="text-[15px] font-semibold text-[#161d39]"
          >
            <span>Dari siapa</span>
          </label>
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#161d39]/70">
            Wajib
          </span>
        </div>
        <input
          id="senderName"
          name="senderName"
          type="text"
          required
          maxLength={80}
          autoComplete="name"
          placeholder="Contoh: Daniel atau Kak Ester"
          value={senderName}
          onChange={(e) => setSenderName(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="recipientName"
            className="text-[15px] font-semibold text-[#161d39]"
          >
            <span>Untuk siapa</span>
          </label>
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#161d39]/70">
            Wajib
          </span>
        </div>
        <input
          id="recipientName"
          name="recipientName"
          type="text"
          required
          maxLength={80}
          placeholder="Contoh: Panitia Natal atau Kak Ester"
          value={recipientName}
          onChange={(e) => setRecipientName(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="message"
            className="text-[15px] font-semibold text-[#161d39]"
          >
            <span>Pesanmu</span>
          </label>
          <span
            className={`text-xs font-medium tabular-nums ${
              remaining < 0
                ? "text-[#9b2c2c]"
                : nearLimit
                ? "text-[#161d39]"
                : "text-[#161d39]/60"
            }`}
          >
            {message.length} / {maxLength}
          </span>
        </div>
        <textarea
          id="message"
          name="message"
          required
          rows={5}
          maxLength={maxLength}
          placeholder="Tulis ucapan kasih, doa, apresiasi, atau sukacita Natalmu di sini..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={`${inputClass} min-h-40 resize-y leading-relaxed`}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="ink-btn inline-flex min-h-14 w-full items-center justify-center gap-2 px-7 py-4 text-base font-semibold"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Mengirim...</span>
          </>
        ) : (
          <span>Kirim pesan</span>
        )}
      </button>

      <p className="text-center text-xs text-[#161d39]/70">
        Bisa kirim lebih dari satu pesan.
      </p>
    </form>
  );
}
