"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  Trash2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Filter,
  Download,
} from "lucide-react";
import type { AdminRole, MessageRecord, MessageStatus } from "@/types/database";
import { hasPermission } from "@/lib/permissions";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/api";
import { ExportMessagesDialog } from "@/components/admin/ExportMessagesDialog";

interface MessagesManagerProps {
  role: AdminRole;
  defaultStatus?: MessageStatus | "ALL";
  lockStatusFilter?: boolean;
  eventName: string;
  exportPrefix: string;
}

const STATUS_BADGE: Record<MessageStatus, string> = {
  PENDING: "border-sky-400/40 bg-sky-950/50 text-sky-200",
  FLAGGED: "border-amber-400/45 bg-amber-950/50 text-amber-200",
  APPROVED: "border-emerald-400/40 bg-emerald-950/50 text-emerald-200",
  REJECTED: "border-rose-400/40 bg-rose-950/50 text-rose-200",
  DRAWN: "border-[#D8CE73]/50 bg-[#2b2718]/70 text-[#F5F1AD]",
  READ: "border-indigo-400/45 bg-indigo-950/60 text-indigo-200",
};

export function MessagesManager({
  role,
  defaultStatus = "ALL",
  lockStatusFilter = false,
  eventName,
  exportPrefix,
}: MessagesManagerProps) {
  const { showToast } = useToast();

  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(defaultStatus);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);

  // Kept as a map so a "best 5" selection survives pagination and filters.
  const [selectedById, setSelectedById] = useState<
    Record<string, MessageRecord>
  >({});
  const [detailMessage, setDetailMessage] = useState<MessageRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MessageRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const canModerate = hasPermission(role, "moderate_messages");
  const canDelete = hasPermission(role, "soft_delete_messages");
  const canRestore = hasPermission(role, "restore_messages");
  const canExport = hasPermission(role, "export_jpg");
  const showSelection = canModerate || canExport;

  const selectedIds = useMemo(() => Object.keys(selectedById), [selectedById]);
  const selectedMessages = useMemo(
    () => Object.values(selectedById),
    [selectedById]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "15",
        status: statusFilter,
      });
      if (debouncedSearch) qs.set("search", debouncedSearch);
      if (dateFrom) qs.set("dateFrom", dateFrom);
      if (dateTo) qs.set("dateTo", dateTo);
      if (showDeleted) qs.set("deleted", "true");

      const res = await apiFetch(`/api/admin/messages?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memuat daftar pesan.", "error");
        setLoading(false);
        return;
      }

      setMessages(data.messages ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch {
      showToast("Gagal terhubung ke server.", "error");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch, dateFrom, dateTo, showDeleted, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchMessages();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchMessages]);

  async function handleSingleAction(
    id: string,
    action: "approve" | "reject" | "restore"
  ) {
    setActionLoading(true);
    try {
      const res = await apiFetch(`/api/admin/messages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memperbarui pesan.", "error");
        setActionLoading(false);
        return;
      }

      showToast(
        action === "approve"
          ? "Pesan disetujui dan siap diundi."
          : action === "reject"
          ? "Pesan ditolak."
          : "Pesan dipulihkan.",
        "success"
      );
      setDetailMessage(null);
      await fetchMessages();
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeleteConfirmed(msg: MessageRecord) {
    setActionLoading(true);
    try {
      const res = await apiFetch(`/api/admin/messages/${msg.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal menghapus pesan.", "error");
        setActionLoading(false);
        return;
      }

      showToast("Pesan dipindahkan ke arsip terhapus (soft delete).", "info");
      setConfirmDelete(null);
      setDetailMessage(null);
      await fetchMessages();
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleBulkAction(
    action: "approve" | "reject" | "soft_delete" | "restore"
  ) {
    if (selectedIds.length === 0) return;
    setActionLoading(true);
    try {
      const res = await apiFetch("/api/admin/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal melakukan aksi massal.", "error");
        setActionLoading(false);
        return;
      }

      showToast(
        `Berhasil memproses ${data.updatedCount ?? selectedIds.length} pesan.`,
        "success"
      );
      setSelectedById({});
      await fetchMessages();
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setActionLoading(false);
    }
  }

  function toggleAll(checked: boolean) {
    setSelectedById((prev) => {
      const next = { ...prev };
      for (const msg of messages) {
        if (checked) next[msg.id] = msg;
        else delete next[msg.id];
      }
      return next;
    });
  }

  function toggleOne(msg: MessageRecord) {
    setSelectedById((prev) => {
      if (prev[msg.id]) {
        const next = { ...prev };
        delete next[msg.id];
        return next;
      }
      return { ...prev, [msg.id]: msg };
    });
  }

  return (
    <div className="space-y-5">
      {/* Filter & Search Bar */}
      <div className="glass-card rounded-2xl p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7084D9]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pengirim, penerima, atau isi pesan..."
              className="min-h-12 w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/80 py-3 pl-10 pr-4 text-base text-[#D6E5E5] placeholder:text-[#D6E5E5]/60 focus:border-[#D8CE73] focus:outline-none"
            />
          </div>

          {!lockStatusFilter && (
            <div className="md:col-span-2">
              <div className="relative">
                <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7084D9]" />
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="min-h-12 w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/80 py-3 pl-9 pr-3 text-base text-[#D6E5E5] focus:border-[#D8CE73] focus:outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="PENDING">PENDING</option>
                  <option value="FLAGGED">FLAGGED</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="DRAWN">DRAWN</option>
                  <option value="READ">READ</option>
                </select>
              </div>
            </div>
          )}

          <div className="md:col-span-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="Dari tanggal"
              className="min-h-12 w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/80 px-3 py-3 text-sm text-[#D6E5E5] focus:border-[#D8CE73] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="Sampai tanggal"
              className="min-h-12 w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/80 px-3 py-3 text-sm text-[#D6E5E5] focus:border-[#D8CE73] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 md:col-span-1">
            <button
              type="button"
              onClick={fetchMessages}
              title="Muat ulang"
              className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#7084D9]/35 bg-[#24305D]/70 text-[#F5F1AD] hover:border-[#D8CE73]"
            >
              <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#D6E5E5]/70">
          <span>
            Menampilkan{" "}
            <strong className="text-[#F5F1AD]">{messages.length}</strong> dari{" "}
            <strong className="text-[#F5F1AD]">{total}</strong> pesan
          </span>

          {role === "super_admin" && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#D8CE73]">
              <input
                type="checkbox"
                checked={showDeleted}
                onChange={(e) => {
                  setShowDeleted(e.target.checked);
                  setPage(1);
                }}
                className="h-5 w-5 rounded border-[#7084D9] bg-[#131a36]"
              />
              <span>Tampilkan Pesan Terhapus (Restore)</span>
            </label>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (canModerate || canExport) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D8CE73]/40 bg-[#24305D]/90 px-4 py-3 text-xs">
          <span className="font-semibold text-[#F5F1AD]">
            {selectedIds.length} pesan dipilih
            {canExport && selectedIds.length > 5 && (
              <span className="ml-2 font-normal text-amber-200">
                Pilih maksimal 5 untuk export.
              </span>
            )}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedById({})}
              className="inline-flex min-h-12 items-center rounded-lg px-3 py-1.5 font-semibold text-[#D6E5E5]/75 underline underline-offset-4 hover:text-[#F5F1AD]"
            >
              Bersihkan
            </button>
            {canExport && !showDeleted && (
              <button
                type="button"
                disabled={selectedIds.length > 5 || actionLoading}
                onClick={() => setExportOpen(true)}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-lg border border-[#D8CE73]/50 bg-[#161d39] px-3 py-1.5 font-semibold text-[#F5F1AD] hover:bg-[#4154A0] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export JPG</span>
              </button>
            )}
            {canModerate && !showDeleted ? (
              <>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkAction("approve")}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-lg bg-emerald-600/80 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Approve Terpilih</span>
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkAction("reject")}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-lg bg-amber-600/80 px-3 py-1.5 font-semibold text-white hover:bg-amber-500"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Reject Terpilih</span>
                </button>
                {canDelete && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleBulkAction("soft_delete")}
                    className="inline-flex min-h-12 items-center gap-1.5 rounded-lg bg-rose-700/80 px-3 py-1.5 font-semibold text-white hover:bg-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Terpilih</span>
                  </button>
                )}
              </>
            ) : (
              canRestore && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkAction("restore")}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-lg bg-[#4154A0] px-3 py-1.5 font-semibold text-[#F5F1AD] hover:bg-[#7084D9]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Pulihkan Terpilih</span>
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="glass-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
            <thead className="border-b border-[#D8CE73]/15 bg-[#121936]/80 text-[11px] uppercase tracking-wider text-[#D8CE73]">
              <tr>
                {showSelection && (
                  <th className="w-10 px-4 py-3.5">
                    <input
                      type="checkbox"
                      aria-label="Pilih semua"
                      checked={
                        messages.length > 0 &&
                        messages.every((m) => Boolean(selectedById[m.id]))
                      }
                      onChange={(e) => toggleAll(e.target.checked)}
                      className="h-5 w-5 rounded border-[#7084D9] bg-[#131a36]"
                    />
                  </th>
                )}
                <th className="px-4 py-3.5">Message ID</th>
                <th className="px-4 py-3.5">Sender</th>
                <th className="px-4 py-3.5">Recipient</th>
                <th className="px-4 py-3.5">Message Preview</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7084D9]/15">
              {loading ? (
                <tr>
                  <td
                    colSpan={showSelection ? 8 : 7}
                    className="px-4 py-12 text-center text-sm text-[#D6E5E5]/65"
                  >
                    <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-[#D8CE73]" />
                    Memuat data pesan...
                  </td>
                </tr>
              ) : messages.length === 0 ? (
                <tr>
                  <td
                    colSpan={showSelection ? 8 : 7}
                    className="px-4 py-12 text-center text-sm text-[#D6E5E5]/70"
                  >
                    Tidak ada pesan yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                messages.map((msg) => {
                  const locked = msg.status === "DRAWN" || msg.status === "READ";
                  return (
                    <tr
                      key={msg.id}
                      className="transition hover:bg-[#24305D]/35"
                    >
                      {showSelection && (
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            aria-label={`Pilih pesan ${msg.id}`}
                            checked={Boolean(selectedById[msg.id])}
                            onChange={() => toggleOne(msg)}
                            className="h-5 w-5 rounded border-[#7084D9] bg-[#131a36]"
                          />
                        </td>
                      )}
                      <td className="px-4 py-3.5 font-mono text-[11px] text-[#D6E5E5]/65">
                        {msg.id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[#D6E5E5]">
                          {msg.sender_name}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#F5F1AD]">
                        {msg.recipient_name}
                      </td>
                      <td className="max-w-xs px-4 py-3.5">
                        <p className="line-clamp-2 text-xs leading-relaxed text-[#D6E5E5]/85">
                          {msg.message}
                        </p>
                        {msg.moderation_reason && (
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-300">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              {msg.moderation_reason}
                            </span>
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#D6E5E5]/70">
                        {new Date(msg.created_at).toLocaleString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_BADGE[msg.status]
                          }`}
                        >
                          {msg.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailMessage(msg)}
                            title="Detail pesan"
                            className="inline-flex min-h-12 min-w-11 items-center justify-center rounded-lg border border-[#7084D9]/35 bg-[#1b244b] p-2 text-[#D6E5E5] hover:border-[#D8CE73] hover:text-[#F5F1AD]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {!showDeleted && canModerate && !locked && (
                            <>
                              {msg.status !== "APPROVED" && (
                                <button
                                  type="button"
                                  disabled={actionLoading}
                                  onClick={() =>
                                    handleSingleAction(msg.id, "approve")
                                  }
                                  title="Approve"
                                  className="inline-flex min-h-12 min-w-11 items-center justify-center rounded-lg border border-emerald-400/35 bg-emerald-950/50 p-2 text-emerald-200 hover:bg-emerald-800/60"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {msg.status !== "REJECTED" && (
                                <button
                                  type="button"
                                  disabled={actionLoading}
                                  onClick={() =>
                                    handleSingleAction(msg.id, "reject")
                                  }
                                  title="Reject"
                                  className="inline-flex min-h-12 min-w-11 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-950/50 p-2 text-amber-200 hover:bg-amber-800/60"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </>
                          )}

                          {!showDeleted &&
                            canDelete &&
                            (!locked || role === "super_admin") && (
                              <button
                                type="button"
                                disabled={actionLoading}
                                onClick={() => setConfirmDelete(msg)}
                                title="Hapus"
                                className="inline-flex min-h-12 min-w-11 items-center justify-center rounded-lg border border-rose-400/35 bg-rose-950/50 p-2 text-rose-200 hover:bg-rose-800/60"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}

                          {showDeleted && canRestore && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() =>
                                handleSingleAction(msg.id, "restore")
                              }
                              title="Pulihkan pesan"
                              className="inline-flex min-h-12 min-w-11 items-center justify-center rounded-lg border border-[#D8CE73]/40 bg-[#24305D] p-2 text-[#F5F1AD] hover:bg-[#4154A0]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[#7084D9]/20 px-4 py-3 text-xs text-[#D6E5E5]/75">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex min-h-12 items-center gap-1 rounded-lg border border-[#7084D9]/35 bg-[#1b244b] px-3 py-1.5 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex min-h-12 items-center gap-1 rounded-lg border border-[#7084D9]/35 bg-[#1b244b] px-3 py-1.5 disabled:opacity-40"
            >
              <span>Berikutnya</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {detailMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-card max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#7084D9]/25 pb-4">
              <div>
                <p className="font-mono text-xs text-[#D6E5E5]/70">
                  ID: {detailMessage.id}
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#F5F1AD]">
                  Detail Pesan Menfess
                </h3>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  STATUS_BADGE[detailMessage.status]
                }`}
              >
                {detailMessage.status}
              </span>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#7084D9]/20 bg-[#131a36]/70 p-3.5">
                <div>
                  <p className="text-[11px] uppercase text-[#D8CE73]">From</p>
                  <p className="font-semibold text-[#D6E5E5]">
                    {detailMessage.sender_name}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-[#D8CE73]">To</p>
                  <p className="font-semibold text-[#F5F1AD]">
                    {detailMessage.recipient_name}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#7084D9]/25 bg-[#131a36]/80 p-4">
                <p className="mb-1.5 text-[11px] uppercase text-[#D8CE73]">
                  Isi Pesan
                </p>
                <p className="whitespace-pre-wrap text-base leading-relaxed text-[#D6E5E5] sm:text-lg">
                  {detailMessage.message}
                </p>
              </div>

              {detailMessage.moderation_reason && (
                <div className="rounded-xl border border-amber-400/40 bg-amber-950/40 p-3.5 text-xs text-amber-100">
                  <p className="font-semibold text-amber-200">
                    Catatan Filter / Moderasi:
                  </p>
                  <p className="mt-1">{detailMessage.moderation_reason}</p>
                  {detailMessage.moderation_metadata?.matchedTerms &&
                    detailMessage.moderation_metadata.matchedTerms.length > 0 && (
                      <p className="mt-1.5 text-[11px] opacity-80">
                        Pemicu:{" "}
                        {detailMessage.moderation_metadata.matchedTerms.join(
                          ", "
                        )}
                      </p>
                    )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-xs text-[#D6E5E5]/65">
                <p>
                  Dikirim:{" "}
                  {new Date(detailMessage.created_at).toLocaleString("id-ID")}
                </p>
                {detailMessage.drawn_at && (
                  <p>
                    Diundi:{" "}
                    {new Date(detailMessage.drawn_at).toLocaleString("id-ID")}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-[#7084D9]/20 pt-4">
              {canModerate &&
                !detailMessage.deleted_at &&
                detailMessage.status !== "DRAWN" &&
                detailMessage.status !== "READ" && (
                  <>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() =>
                        handleSingleAction(detailMessage.id, "approve")
                      }
                      className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() =>
                        handleSingleAction(detailMessage.id, "reject")
                      }
                      className="inline-flex min-h-12 items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>Reject</span>
                    </button>
                  </>
                )}
              <button
                type="button"
                onClick={() => setDetailMessage(null)}
                className="inline-flex min-h-12 items-center rounded-xl border border-[#7084D9]/45 px-4 py-2 text-xs font-semibold text-[#D6E5E5] hover:border-[#F5F1AD]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Delete Dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md rounded-3xl p-6">
            <h3 className="font-display text-lg font-bold text-rose-200">
              Konfirmasi Hapus Pesan
            </h3>
            <p className="mt-2 text-sm text-[#D6E5E5]/85">
              Pesan untuk{" "}
              <strong className="text-[#F5F1AD]">
                {confirmDelete.recipient_name}
              </strong>{" "}
              akan dihapus sementara (soft delete) dan masih dapat dipulihkan
              oleh Super Admin.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="inline-flex min-h-12 items-center rounded-xl border border-[#7084D9]/45 px-4 py-2 text-xs font-semibold text-[#D6E5E5]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleDeleteConfirmed(confirmDelete)}
                className="inline-flex min-h-12 items-center rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                {actionLoading ? "Menghapus..." : "Ya, Hapus Pesan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {exportOpen && selectedMessages.length > 0 && (
        <ExportMessagesDialog
          messages={selectedMessages}
          eventName={eventName}
          exportPrefix={exportPrefix}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
}
