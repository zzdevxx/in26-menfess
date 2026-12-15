import {
  CheckCircle2,
  Download,
  RotateCcw,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";

export type BulkAction =
  | "approve"
  | "reject"
  | "soft_delete"
  | "restore"
  | "curate"
  | "uncurate";

interface BulkActionBarProps {
  count: number;
  canModerate: boolean;
  canDelete: boolean;
  canExport: boolean;
  canRestore: boolean;
  showDeleted: boolean;
  actionLoading: boolean;
  onClear: () => void;
  onExport: () => void;
  onAction: (action: BulkAction) => void;
}

/**
 * Thumb-zone bulk actions for mobile. The desktop bulk bar stays inline above
 * the table; this one only appears while a selection exists.
 */
export function BulkActionBar({
  count,
  canModerate,
  canDelete,
  canExport,
  canRestore,
  showDeleted,
  actionLoading,
  onClear,
  onExport,
  onAction,
}: BulkActionBarProps) {
  const button =
    "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold disabled:opacity-50";

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#C9CACF]/30 bg-[#17181A]/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2.5 backdrop-blur md:hidden">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-semibold text-[#F5F5F6]">
          {count} pesan dipilih
          {canExport && count > 5 && (
            <span className="ml-2 font-normal text-amber-200">
              Maksimal 5 untuk export.
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={onClear}
          className="min-h-11 rounded-lg px-2 font-semibold text-[#E7E7E9]/75 underline underline-offset-4"
        >
          Batal
        </button>
      </div>

      <div className="mt-1.5 flex items-center gap-2 overflow-x-auto pb-0.5">
        {canExport && !showDeleted && (
          <button
            type="button"
            disabled={count > 5 || actionLoading}
            onClick={onExport}
            className={`${button} border-[#C9CACF]/50 bg-[#17181A] text-[#F5F5F6]`}
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        )}
        {canModerate && !showDeleted && (
          <>
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => onAction("curate")}
              className={`${button} border-[#C9CACF]/50 bg-[#17181A] text-[#F5F5F6]`}
            >
              <Star className="h-3.5 w-3.5" />
              Tayang
            </button>
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => onAction("uncurate")}
              className={`${button} border-[#85878E]/45 bg-[#1E1F22] text-[#E7E7E9]`}
            >
              <Star className="h-3.5 w-3.5" />
              Batal tayang
            </button>
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => onAction("approve")}
              className={`${button} border-emerald-500/50 bg-emerald-600/80 text-white`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approve
            </button>
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => onAction("reject")}
              className={`${button} border-amber-500/50 bg-amber-600/80 text-white`}
            >
              <XCircle className="h-3.5 w-3.5" />
              Reject
            </button>
          </>
        )}
        {canDelete && !showDeleted && (
          <button
            type="button"
            disabled={actionLoading}
            onClick={() => onAction("soft_delete")}
            className={`${button} border-rose-500/50 bg-rose-700/80 text-white`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Hapus
          </button>
        )}
        {showDeleted && canRestore && (
          <button
            type="button"
            disabled={actionLoading}
            onClick={() => onAction("restore")}
            className={`${button} border-[#85878E]/50 bg-[#33343A] text-[#F5F5F6]`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Pulihkan
          </button>
        )}
      </div>
    </div>
  );
}
