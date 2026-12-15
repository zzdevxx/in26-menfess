import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Loader2,
  MoreVertical,
  RotateCcw,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";
import type { AdminRole, MessageRecord, MessageStatus } from "@/types/database";

export const STATUS_BADGE: Record<MessageStatus, string> = {
  FLAGGED: "border-[#C9CACF]/40 bg-[#C9CACF]/10 text-[#F5F5F6]",
  APPROVED: "border-[#E7E7E9]/25 bg-[#E7E7E9]/10 text-[#E7E7E9]",
  REJECTED: "border-rose-400/35 bg-rose-950/30 text-rose-200",
  DRAWN: "border-[#E7E7E9]/25 bg-[#E7E7E9]/10 text-[#E7E7E9]",
  READ: "border-[#E7E7E9]/25 bg-[#E7E7E9]/10 text-[#E7E7E9]",
};

export function formatMessageDate(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface MessageCardProps {
  msg: MessageRecord;
  role: AdminRole;
  actionLoading: boolean;
  pending: boolean;
  menuOpen: boolean;
  selected: boolean;
  showDeleted: boolean;
  showSelection: boolean;
  canModerate: boolean;
  canDelete: boolean;
  canRestore: boolean;
  onSelect: (msg: MessageRecord) => void;
  onOpenDetail: (msg: MessageRecord) => void;
  onCurate: (msg: MessageRecord) => void;
  onSingleAction: (id: string, action: "approve" | "reject" | "restore") => void;
  onDelete: (msg: MessageRecord) => void;
  onToggleMenu: (id: string) => void;
}

/**
 * Mobile presentation of one message. Desktop keeps the table; both views
 * share the same records and handlers from MessagesManager.
 */
export function MessageCard({
  msg,
  role,
  actionLoading,
  pending,
  menuOpen,
  selected,
  showDeleted,
  showSelection,
  canModerate,
  canDelete,
  canRestore,
  onSelect,
  onOpenDetail,
  onCurate,
  onSingleAction,
  onDelete,
  onToggleMenu,
}: MessageCardProps) {
  const locked = msg.status === "DRAWN" || msg.status === "READ";
  const canCurate = !showDeleted && canModerate && msg.status === "APPROVED";
  const canApprove =
    !showDeleted && canModerate && !locked && msg.status !== "APPROVED";
  const canReject =
    !showDeleted && canModerate && !locked && msg.status !== "REJECTED";
  const canRemove =
    !showDeleted && canDelete && (!locked || role === "super_admin");
  const canRestoreThis = showDeleted && canRestore;
  const hasMenu = canApprove || canReject || canRemove || canRestoreThis;

  const actionButton =
    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold disabled:opacity-50";

  return (
    <article className="glass-card rounded-2xl p-4">
      <div className="flex items-start gap-3">
        {showSelection && (
          <input
            type="checkbox"
            aria-label={`Pilih pesan ${msg.id}`}
            checked={selected}
            onChange={() => onSelect(msg)}
            className="mt-1 h-5 w-5 shrink-0 rounded border-[#85878E] bg-[#101113]"
          />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-sm font-semibold text-[#F5F5F6]">
              {msg.sender_name}{" "}
              <span className="font-normal text-[#E7E7E9]/50">&rarr;</span>{" "}
              {msg.recipient_name}
            </p>
            <span className="shrink-0 text-[10px] text-[#E7E7E9]/60">
              {formatMessageDate(msg.created_at)}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_BADGE[msg.status]}`}
            >
              {msg.status}
            </span>
            {msg.curated_at && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#C9CACF]/50 px-2 py-0.5 text-[10px] font-semibold text-[#F5F5F6]">
                <Star className="h-2.5 w-2.5 fill-current" />
                TAYANG
              </span>
            )}
            {msg.report_count > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                <AlertTriangle className="h-2.5 w-2.5" />
                {msg.report_count} laporan
              </span>
            )}
          </div>

          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#E7E7E9]/85">
            {msg.message}
          </p>

          {msg.moderation_reason && (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-300">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span className="truncate">{msg.moderation_reason}</span>
            </p>
          )}

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenDetail(msg)}
              className={`${actionButton} flex-1 border-[#85878E]/35 bg-[#1E1F22] text-[#E7E7E9]`}
            >
              <Eye className="h-3.5 w-3.5" />
              Detail
            </button>

            {canCurate && (
              <button
                type="button"
                disabled={pending || actionLoading}
                onClick={() => onCurate(msg)}
                className={`${actionButton} flex-1 ${
                  msg.curated_at
                    ? "border-[#C9CACF]/60 bg-[#C9CACF]/15 text-[#F5F5F6]"
                    : "border-[#85878E]/35 bg-[#1E1F22] text-[#E7E7E9]"
                }`}
              >
                {pending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Star
                    className={`h-3.5 w-3.5 ${
                      msg.curated_at ? "fill-current" : ""
                    }`}
                  />
                )}
                Tayang
              </button>
            )}

            {hasMenu && (
              <button
                type="button"
                onClick={() => onToggleMenu(msg.id)}
                aria-expanded={menuOpen}
                aria-label="Aksi lainnya"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#85878E]/35 bg-[#1E1F22] text-[#E7E7E9]"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            )}
          </div>

          {menuOpen && hasMenu && (
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#85878E]/20 pt-2">
              {canApprove && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => onSingleAction(msg.id, "approve")}
                  className={`${actionButton} border-emerald-400/35 bg-emerald-950/50 text-emerald-200`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve
                </button>
              )}
              {canReject && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => onSingleAction(msg.id, "reject")}
                  className={`${actionButton} border-amber-400/35 bg-amber-950/50 text-amber-200`}
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject
                </button>
              )}
              {canRemove && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => onDelete(msg)}
                  className={`${actionButton} border-rose-400/35 bg-rose-950/50 text-rose-200`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              )}
              {canRestoreThis && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => onSingleAction(msg.id, "restore")}
                  className={`${actionButton} border-[#C9CACF]/40 bg-[#26272B] text-[#F5F5F6]`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Pulihkan
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
