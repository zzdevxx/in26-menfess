"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/api";
import { getDeviceId } from "@/lib/device";
import {
  enqueueOutbox,
  listOutbox,
  markOutboxAttempt,
  newRequestId,
  removeOutbox,
  type OutboxEntry,
} from "@/lib/outbox";

export function SendMenfessForm({ maxLength }: { maxLength: number }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [senderName, setSenderName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [message, setMessage] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pending, setPending] = useState<OutboxEntry | null>(null);
  const sendingRef = useRef(false);

  const remaining = maxLength - message.length;
  const nearLimit = remaining <= Math.max(30, Math.floor(maxLength * 0.12));
  const inputClass = "ink-field placeholder:text-sm";

  const sendEntry = useCallback(
    async (entry: OutboxEntry, redirect: boolean, website = "") => {
      if (sendingRef.current) return;
      sendingRef.current = true;
      setSubmitting(true);
      setErrorMsg(null);

      try {
        const res = await apiFetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            senderName: entry.payload.senderName,
            recipientName: entry.payload.recipientName,
            message: entry.payload.message,
            clientRequestId: entry.payload.clientRequestId,
            website,
            deviceId: getDeviceId(),
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok && res.status >= 400 && res.status < 500) {
          // Rejected input or rate limit: retrying cannot succeed.
          removeOutbox(entry.id);
          setPending(null);
          const msg =
            data.error || "Gagal mengirim pesan. Periksa kembali isianmu.";
          setErrorMsg(msg);
          showToast(msg, "error");
          return;
        }
        if (!res.ok) {
          throw new Error(data.error || "server error");
        }

        removeOutbox(entry.id);
        setPending(null);
        setSenderName("");
        setRecipientName("");
        setMessage("");
        showToast("Pesan berhasil dikirim.", "success");
        if (redirect) router.push("/success");
      } catch {
        const updated = markOutboxAttempt(entry.id);
        setPending(updated);
        const msg = updated
          ? `Koneksi bermasalah. Pesanmu tersimpan dan akan dicoba lagi otomatis (percobaan ${updated.attempts + 1}).`
          : "Koneksi bermasalah. Coba kirim ulang sebentar lagi.";
        setErrorMsg(msg);
        showToast("Pesan tersimpan, menunggu koneksi.", "error");
      } finally {
        sendingRef.current = false;
        setSubmitting(false);
      }
    },
    [router, showToast]
  );

  const sendRef = useRef(sendEntry);
  useEffect(() => {
    sendRef.current = sendEntry;
  }, [sendEntry]);

  // Resume a pending send after a reload and retry as soon as we are online.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const [first] = listOutbox();
      if (first) setPending(first);
    }, 0);
    const onOnline = () => {
      const [entry] = listOutbox();
      if (entry) void sendRef.current(entry, true);
    };
    window.addEventListener("online", onOnline);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // Retry timer: the entry carries its own exponential backoff.
  useEffect(() => {
    if (!pending) return;
    const delay = Math.max(0, pending.nextAttemptAt - Date.now());
    const timer = window.setTimeout(() => {
      void sendRef.current(pending, true);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [pending]);

  function discardPending() {
    if (!pending) return;
    removeOutbox(pending.id);
    setPending(null);
    setErrorMsg(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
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

    // Persist before sending: a lost response or 5xx can then be retried
    // without losing the text or creating a duplicate.
    const entry = enqueueOutbox({
      senderName: trimmedSender,
      recipientName: trimmedRecipient,
      message: trimmedMessage,
      clientRequestId: newRequestId(),
    });
    setPending(entry);
    await sendEntry(entry, true, websiteHp);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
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
          className="radius-coupled border border-[#9b2c2c]/40 bg-[#9b2c2c]/10 px-4 py-3 text-sm text-[#7a1f1f]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <label
              htmlFor="senderName"
              className="text-sm font-semibold text-[#141414]"
            >
              <span>Dari siapa</span>
            </label>
            <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#141414]/70">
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
            placeholder="nama pengirim"
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            disabled={Boolean(pending)}
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <label
              htmlFor="recipientName"
              className="text-sm font-semibold text-[#141414]"
            >
              <span>Untuk siapa</span>
            </label>
            <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#141414]/70">
              Wajib
            </span>
          </div>
          <input
            id="recipientName"
            name="recipientName"
            type="text"
            required
            maxLength={80}
            placeholder="nama yang dituju"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            disabled={Boolean(pending)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="message"
            className="text-[15px] font-semibold text-[#141414]"
          >
            <span>Pesanmu</span>
          </label>
          <span
            className={`text-xs font-medium tabular-nums ${
              remaining < 0
                ? "text-[#9b2c2c]"
                : nearLimit
                ? "text-[#141414]"
                : "text-[#141414]/60"
            }`}
          >
            {message.length} / {maxLength}
          </span>
        </div>
        <textarea
          id="message"
          name="message"
          required
          rows={2}
          maxLength={maxLength}
          placeholder="Tulis ucapan kasih, doa, apresiasi, atau sukacita Natalmu di sini..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={Boolean(pending)}
          className={`${inputClass} ink-area resize-y leading-relaxed`}
        />
      </div>

      {pending && (
        <div
          role="status"
          className="radius-coupled border border-[#141414]/25 bg-[#141414]/5 px-4 py-3 text-xs leading-relaxed text-[#141414]/85"
        >
          <p className="font-semibold">Pesanmu tersimpan di perangkat ini.</p>
          <p className="mt-1">
            Koneksi sedang bermasalah. Pesan akan dikirim ulang otomatis
            (percobaan {pending.attempts + 1}). Jangan tutup halaman ini.
          </p>
          <div className="mt-2 flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => void sendEntry(pending, true)}
              className="font-semibold underline underline-offset-4"
            >
              Kirim ulang sekarang
            </button>
            <button
              type="button"
              onClick={discardPending}
              className="text-[#141414]/60 underline underline-offset-4"
            >
              Buang pesan
            </button>
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || Boolean(pending)}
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

      <p className="text-center text-xs text-[#141414]/70">
        Bisa kirim lebih dari satu pesan.
      </p>
    </form>
  );
}
