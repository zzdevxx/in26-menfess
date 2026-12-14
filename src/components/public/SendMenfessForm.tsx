"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Send,
  User,
  HeartHandshake,
  MessageSquareHeart,
  EyeOff,
  Loader2,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/api";

interface SendMenfessFormProps {
  maxLength: number;
  allowAnonymous: boolean;
  anonymousLabel: string;
}

export function SendMenfessForm({
  maxLength,
  allowAnonymous,
  anonymousLabel,
}: SendMenfessFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [senderName, setSenderName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [message, setMessage] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const remaining = maxLength - message.length;
  const nearLimit = remaining <= Math.max(30, Math.floor(maxLength * 0.12));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedRecipient = recipientName.trim();
    const trimmedMessage = message.trim();
    const trimmedSender = senderName.trim();

    if (!isAnonymous && trimmedSender.length < 1) {
      setErrorMsg(
        "Mohon isi nama pengirim atau centang opsi Send Anonymously."
      );
      return;
    }

    if (trimmedRecipient.length < 1) {
      setErrorMsg("Mohon isi nama penerima pesan pada kolom To Someone.");
      return;
    }

    if (trimmedMessage.length < 3) {
      setErrorMsg("Pesan terlalu singkat. Tulis minimal 3 karakter.");
      return;
    }

    if (message.length > maxLength) {
      setErrorMsg(`Pesan melebihi batas maksimum ${maxLength} karakter.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: trimmedSender,
          isAnonymous: allowAnonymous ? isAnonymous : false,
          recipientName: trimmedRecipient,
          message: trimmedMessage,
          website: websiteHp,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          data.error ||
          "Gagal mengirim pesan. Silakan periksa kembali isianmu.";
        setErrorMsg(msg);
        showToast(msg, "error");
        setSubmitting(false);
        return;
      }

      showToast("Pesan berhasil dikirim!", "success");
      router.push("/success");
    } catch {
      const msg = "Koneksi bermasalah. Silakan coba kirim ulang sebentar lagi.";
      setErrorMsg(msg);
      showToast(msg, "error");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Honeypot anti-bot field (hidden from genuine users) */}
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
          className="rounded-xl border border-rose-400/45 bg-rose-950/50 px-4 py-3 text-sm text-rose-100"
        >
          {errorMsg}
        </div>
      )}

      {/* A. FROM */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="senderName"
            className="flex items-center gap-2 text-sm font-semibold tracking-wide text-[#F5F1AD]"
          >
            <User className="h-4 w-4 text-[#D8CE73]" />
            <span>From Who?</span>
          </label>
          <span className="text-[11px] text-[#D6E5E5]/60">
            {isAnonymous ? "Opsional jika anonim" : "Wajib diisi"}
          </span>
        </div>

        <input
          id="senderName"
          name="senderName"
          type="text"
          maxLength={80}
          placeholder={
            isAnonymous
              ? `Nama internal (tetap tampil sebagai ${anonymousLabel})`
              : "Contoh: Daniel / Kakak Tingkat / Sahabatmu"
          }
          value={senderName}
          onChange={(e) => setSenderName(e.target.value)}
          className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/80 px-4 py-3.5 text-sm text-[#D6E5E5] placeholder:text-[#D6E5E5]/40 focus:border-[#D8CE73] focus:outline-none focus:ring-2 focus:ring-[#D8CE73]/25"
        />

        {allowAnonymous && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#7084D9]/25 bg-[#1b244b]/60 p-3.5 transition hover:border-[#D8CE73]/40">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#7084D9] bg-[#131a36] text-[#D8CE73] focus:ring-[#D8CE73]"
            />
            <div className="text-xs leading-relaxed text-[#D6E5E5]/85">
              <span className="flex items-center gap-1.5 font-semibold text-[#F5F1AD]">
                <EyeOff className="h-3.5 w-3.5 text-[#D8CE73]" />
                Send Anonymously
              </span>
              <span className="mt-0.5 block text-[#D6E5E5]/65">
                Namamu tidak akan ditampilkan di videotron maupun pembacaan MC
                (ditampilkan sebagai{" "}
                <strong className="text-[#D8CE73]">{anonymousLabel}</strong>).
              </span>
            </div>
          </label>
        )}
      </div>

      {/* B. TO */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="recipientName"
            className="flex items-center gap-2 text-sm font-semibold tracking-wide text-[#F5F1AD]"
          >
            <HeartHandshake className="h-4 w-4 text-[#D8CE73]" />
            <span>To Someone</span>
          </label>
          <span className="text-[11px] text-[#D6E5E5]/60">Wajib diisi</span>
        </div>

        <input
          id="recipientName"
          name="recipientName"
          type="text"
          required
          maxLength={80}
          placeholder="Contoh: Semua Panitia Natal / Kak Ester / Teman KTB"
          value={recipientName}
          onChange={(e) => setRecipientName(e.target.value)}
          className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/80 px-4 py-3.5 text-sm text-[#D6E5E5] placeholder:text-[#D6E5E5]/40 focus:border-[#D8CE73] focus:outline-none focus:ring-2 focus:ring-[#D8CE73]/25"
        />
      </div>

      {/* C. MESSAGE */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="message"
            className="flex items-center gap-2 text-sm font-semibold tracking-wide text-[#F5F1AD]"
          >
            <MessageSquareHeart className="h-4 w-4 text-[#D8CE73]" />
            <span>Your Message</span>
          </label>
          <span
            className={`text-xs font-medium tabular-nums ${
              remaining < 0
                ? "text-rose-300"
                : nearLimit
                ? "text-[#F5F1AD]"
                : "text-[#D6E5E5]/65"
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
          className="w-full resize-y rounded-xl border border-[#7084D9]/35 bg-[#131a36]/80 px-4 py-3.5 text-sm leading-relaxed text-[#D6E5E5] placeholder:text-[#D6E5E5]/40 focus:border-[#D8CE73] focus:outline-none focus:ring-2 focus:ring-[#D8CE73]/25"
        />

        <p className="flex items-center gap-1.5 text-[11px] text-[#D6E5E5]/65">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D8CE73]" />
          <span>
            Pesan akan melewati pemeriksaan tim Multimedia sebelum dapat diundi
            dan ditampilkan.
          </span>
        </p>
      </div>

      {/* D. SUBMIT */}
      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-[#7084D9]/40 px-5 py-3 text-xs font-semibold text-[#D6E5E5]/85 transition hover:border-[#D6E5E5]/70 hover:text-white sm:order-1"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali</span>
        </Link>

        <button
          type="submit"
          disabled={submitting}
          className="gold-glow-btn inline-flex w-full items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold tracking-[0.14em] uppercase sm:order-2 sm:w-auto"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Mengirim...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>SEND MESSAGE</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
