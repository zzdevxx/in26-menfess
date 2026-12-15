"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getDeviceId } from "@/lib/device";

type ReportState = "idle" | "confirm" | "sending" | "sent" | "error";

export function ReportButton({
  messageId,
  replyId,
}: {
  messageId: string;
  replyId?: string;
}) {
  const [state, setState] = useState<ReportState>("idle");

  async function sendReport() {
    setState("sending");
    try {
      const res = await apiFetch(`/api/messages/${messageId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replyId: replyId ?? null, deviceId: getDeviceId() }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <span className="text-[11px] font-medium text-[#161d39]/60">
        Terlaporkan
      </span>
    );
  }

  if (state === "error") {
    return (
      <span className="text-[11px] font-medium text-[#9b2c2c]">
        Gagal, coba lagi
      </span>
    );
  }

  if (state === "confirm" || state === "sending") {
    return (
      <span className="inline-flex items-center gap-2 text-[11px]">
        <button
          type="button"
          disabled={state === "sending"}
          onClick={sendReport}
          className="inline-flex min-h-9 items-center gap-1 rounded-md border border-[#9b2c2c]/45 px-2 py-1 font-semibold text-[#9b2c2c] hover:bg-[#9b2c2c]/10 disabled:opacity-50"
        >
          <Flag className="h-3 w-3" aria-hidden="true" />
          {state === "sending" ? "Mengirim..." : "Yakin laporkan?"}
        </button>
        <button
          type="button"
          onClick={() => setState("idle")}
          className="min-h-9 rounded-md px-1 text-[#161d39]/60 underline underline-offset-2"
        >
          Batal
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setState("confirm")}
      className="inline-flex min-h-9 items-center gap-1 rounded-md px-1 text-[11px] font-medium text-[#161d39]/55 hover:text-[#9b2c2c]"
    >
      <Flag className="h-3 w-3" aria-hidden="true" />
      Laporkan
    </button>
  );
}
