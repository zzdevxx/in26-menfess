"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getDeviceId } from "@/lib/device";

const REPLY_MAX_LENGTH = 300;

type Notice =
  | { kind: "error"; text: string }
  | { kind: "success"; text: string }
  | { kind: "review"; text: string }
  | null;

export function ReplyForm({ messageId }: { messageId: string }) {
  const router = useRouter();
  const [senderName, setSenderName] = useState("");
  const [message, setMessage] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const remaining = REPLY_MAX_LENGTH - message.length;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setNotice(null);

    if (!senderName.trim()) {
      setNotice({ kind: "error", text: "Isi namamu dulu, ya." });
      return;
    }
    if (message.trim().length < 2) {
      setNotice({ kind: "error", text: "Reply terlalu singkat." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/messages/${messageId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: senderName.trim(),
          message: message.trim(),
          website: websiteHp,
          deviceId: getDeviceId(),
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setNotice({
          kind: "error",
          text: data.error || "Gagal mengirim reply. Coba lagi.",
        });
        return;
      }

      setMessage("");
      if (data.hidden) {
        setNotice({
          kind: "review",
          text: "Reply menunggu peninjauan Tim Multimedia.",
        });
      } else {
        setNotice({ kind: "success", text: "Reply terkirim." });
        router.refresh();
      }
    } catch {
      setNotice({
        kind: "error",
        text: "Koneksi bermasalah. Coba lagi sebentar.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
      <div className="hidden" aria-hidden="true">
        <label htmlFor="reply-website-hp">Website</label>
        <input
          id="reply-website-hp"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={websiteHp}
          onChange={(e) => setWebsiteHp(e.target.value)}
        />
      </div>

      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#141414]/60">
        Balas pesan ini
      </p>

      {notice && (
        <p
          role={notice.kind === "error" ? "alert" : "status"}
          className={`radius-coupled border px-3 py-2 text-xs ${
            notice.kind === "error"
              ? "border-[#9b2c2c]/35 bg-[#9b2c2c]/10 text-[#7a1f1f]"
              : notice.kind === "review"
              ? "border-[#141414]/25 bg-[#141414]/5 text-[#141414]/80"
              : "border-[#141414]/25 bg-[#141414]/10 text-[#141414]"
          }`}
        >
          {notice.text}
        </p>
      )}

      <div>
        <input
          type="text"
          required
          maxLength={80}
          autoComplete="name"
          placeholder="Namamu"
          value={senderName}
          onChange={(e) => setSenderName(e.target.value)}
          className="ink-field placeholder:text-sm"
          aria-label="Nama pengirim reply"
        />
      </div>

      <div>
        <textarea
          required
          rows={2}
          maxLength={REPLY_MAX_LENGTH}
          placeholder="Tulis balasanmu..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="ink-field min-h-20 resize-y leading-relaxed placeholder:text-sm"
          aria-label="Isi reply"
        />
        <p
          className={`mt-1 text-right text-[11px] tabular-nums ${
            remaining < 0 ? "text-[#9b2c2c]" : "text-[#141414]/55"
          }`}
        >
          {message.length} / {REPLY_MAX_LENGTH}
        </p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="ink-btn inline-flex min-h-12 w-full items-center justify-center gap-2 px-5 py-3 text-sm font-semibold"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Mengirim...</span>
          </>
        ) : (
          <span>Kirim reply</span>
        )}
      </button>
    </form>
  );
}
