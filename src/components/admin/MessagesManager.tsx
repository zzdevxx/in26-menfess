"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  Trash2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Filter,
  Download,
  Star,
  MessageSquare,
} from "lucide-react";
import type {
  AdminRole,
  MessageRecord,
  MessageReplyRecord,
  MessageStatus,
} from "@/types/database";
import { hasPermission } from "@/lib/permissions";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/api";
import { applyMessageUpdate } from "@/lib/message-state";
import { ExportMessagesDialog } from "@/components/admin/ExportMessagesDialog";
import { MessageCard, STATUS_BADGE } from "@/components/admin/MessageCard";
import {
  BulkActionBar,
  type BulkAction,
} from "@/components/admin/BulkActionBar";

interface MessagesManagerProps {
  role: AdminRole;
  defaultStatus?: MessageStatus | "ALL";
  defaultCurated?: boolean;
  lockStatusFilter?: boolean;
  eventName: string;
  exportPrefix: string;
}


export function MessagesManager({
  role,
  defaultStatus = "ALL",
  defaultCurated = false,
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
  const [curatedOnly, setCuratedOnly] = useState(defaultCurated);

  // Kept as a map so a "best 5" selection survives pagination and filters.
  const [selectedById, setSelectedById] = useState<
    Record<string, MessageRecord>
  >({});
  const [detailMessage, setDetailMessage] = useState<MessageRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MessageRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const pendingRef = useRef<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [detailReplies, setDetailReplies] = useState<MessageReplyRecord[]>([]);
  const [repliesLoading, setRepliesLoading] = useState(false);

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
  const activeFilterCount =
    (statusFilter !== "ALL" ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0) +
    (curatedOnly ? 1 : 0) +
    (showDeleted ? 1 : 0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchMessages = useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) setLoading(true);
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
      if (curatedOnly) qs.set("curated", "true");

      const res = await apiFetch(`/api/admin/messages?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memuat daftar pesan.", "error");
        return;
      }

      setMessages(data.messages ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch {
      showToast("Gagal terhubung ke server.", "error");
    } finally {
      if (!options?.silent) setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch, dateFrom, dateTo, showDeleted, curatedOnly, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchMessages();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchMessages]);

  // Mirror of the server-side list filters, so a patched row disappears from
  // the view exactly when a refetch would have dropped it.
  const keepInCurrentView = useCallback(
    (message: MessageRecord) => {
      if (showDeleted ? !message.deleted_at : message.deleted_at) return false;
      if (statusFilter !== "ALL" && message.status !== statusFilter) return false;
      if (curatedOnly && !message.curated_at) return false;
      if (dateFrom && message.created_at.slice(0, 10) < dateFrom) return false;
      if (dateTo && message.created_at.slice(0, 10) > dateTo) return false;

      const needle = debouncedSearch.trim().toLowerCase();
      if (needle) {
        const haystack =
          `${message.sender_name} ${message.recipient_name} ${message.message}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    },
    [showDeleted, statusFilter, curatedOnly, dateFrom, dateTo, debouncedSearch]
  );

  const patchLocalMessage = useCallback(
    (updated: MessageRecord) => {
      setMessages((prev) => applyMessageUpdate(prev, updated, keepInCurrentView));
      setDetailMessage((prev) => (prev && prev.id === updated.id ? updated : prev));
      setSelectedById((prev) =>
        prev[updated.id] ? { ...prev, [updated.id]: updated } : prev
      );
    },
    [keepInCurrentView]
  );

  const patchRef = useRef(patchLocalMessage);
  useEffect(() => {
    patchRef.current = patchLocalMessage;
  }, [patchLocalMessage]);

  // Same-browser tabs: the acting tab patches its own row and broadcasts the
  // canonical record, so other tabs patch that row without a full refresh.
  useEffect(() => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) return;

    const channel = new BroadcastChannel("menfess-admin-messages");
    channel.onmessage = (event: MessageEvent) => {
      const payload = event.data as {
        type?: string;
        message?: MessageRecord;
      } | null;
      if (payload?.type !== "message-updated" || !payload.message) return;
      if (pendingRef.current === payload.message.id) return;
      patchRef.current(payload.message);
    };
    channelRef.current = channel;

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, []);

  // Returning to a hidden tab is the only moment we re-check the server, so a
  // stale tab heals without polling in the background.
  useEffect(() => {
    let hiddenAt: number | null = null;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt && Date.now() - hiddenAt > 5000) {
        void fetchMessages({ silent: true });
      }
      hiddenAt = null;
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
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
          ? "Pesan disetujui."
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
    action: "approve" | "reject" | "soft_delete" | "restore" | "curate" | "uncurate"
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

  async function handleCurate(msg: MessageRecord) {
    const curate = !msg.curated_at;
    const optimistic: MessageRecord = {
      ...msg,
      curated_at: curate ? new Date().toISOString() : null,
    };

    // Trust the click: paint immediately, then reconcile with the PATCH response.
    patchLocalMessage(optimistic);
    setPendingId(msg.id);
    pendingRef.current = msg.id;

    try {
      const res = await apiFetch(`/api/admin/messages/${msg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: curate ? "curate" : "uncurate",
          expectedUpdatedAt: msg.updated_at,
        }),
      });
      const data = await res.json();

      if (res.status === 409 && data.message) {
        patchLocalMessage(data.message as MessageRecord);
        showToast(
          "Pesan baru saja diubah admin lain. Tampilan sudah diperbarui.",
          "info"
        );
        return;
      }

      if (!res.ok) {
        patchLocalMessage(msg);
        showToast(data.error || "Gagal memperbarui Pilihan Tayang.", "error");
        void fetchMessages({ silent: true });
        return;
      }

      const updated = data.message as MessageRecord;
      patchLocalMessage(updated);
      channelRef.current?.postMessage({
        type: "message-updated",
        message: updated,
      });
      showToast(
        curate ? "Pesan ditandai untuk tayang." : "Tanda tayang dibatalkan.",
        "success"
      );
    } catch {
      patchLocalMessage(msg);
      showToast("Terjadi kesalahan jaringan. Data dimuat ulang.", "error");
      void fetchMessages({ silent: true });
    } finally {
      pendingRef.current = null;
      setPendingId(null);
    }
  }

  async function handleExportCurated() {
    setActionLoading(true);
    try {
      const res = await apiFetch(
        "/api/admin/messages?page=1&pageSize=50&status=ALL&curated=true"
      );
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memuat Pilihan Tayang.", "error");
        return;
      }
      const curated: MessageRecord[] = data.messages ?? [];
      if (curated.length === 0) {
        showToast("Belum ada pesan bertanda Pilihan Tayang.", "info");
        return;
      }
      if (curated.length > 5) {
        setCuratedOnly(true);
        setPage(1);
        showToast(
          "Pilihan Tayang lebih dari 5. Pilih maksimal 5 pesan dari daftar.",
          "info"
        );
        return;
      }
      setSelectedById(Object.fromEntries(curated.map((m) => [m.id, m])));
      setExportOpen(true);
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setActionLoading(false);
    }
  }

  const loadReplies = useCallback(async (messageId: string) => {
    setRepliesLoading(true);
    try {
      const res = await apiFetch(
        `/api/admin/replies?messageId=${messageId}&status=ALL&pageSize=50`
      );
      const data = await res.json();
      if (res.ok) setDetailReplies(data.replies ?? []);
    } catch {
      // Detail panel stays usable even if replies fail to load.
    } finally {
      setRepliesLoading(false);
    }
  }, []);

  function openDetail(msg: MessageRecord) {
    setDetailMessage(msg);
    void loadReplies(msg.id);
  }

  async function handleReplyAction(
    replyId: string,
    action: "approve" | "reject" | "soft_delete"
  ) {
    setActionLoading(true);
    try {
      const res = await apiFetch("/api/admin/replies", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [replyId], action }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memperbarui reply.", "error");
        return;
      }
      showToast("Reply diperbarui.", "success");
      if (detailMessage) await loadReplies(detailMessage.id);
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
    <div className={`space-y-5 ${selectedIds.length > 0 ? "pb-32" : ""} md:pb-0`}>
      {/* Filter & Search Bar */}
      <div className="glass-card rounded-2xl p-4">
        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          className="mb-3 flex min-h-11 w-full items-center justify-between rounded-lg border border-[#85878E]/35 bg-[#101113]/80 px-3 text-xs font-semibold text-[#E7E7E9] md:hidden"
        >
          <span className="inline-flex items-center gap-2">
            <Filter className="h-3.5 w-3.5" />
            Filter &amp; opsi
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C9CACF] px-1.5 text-[10px] font-bold text-[#17181A]">
                {activeFilterCount}
              </span>
            )}
          </span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${
              filtersOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#85878E]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pengirim, penerima, atau isi pesan..."
              className="min-h-12 w-full rounded-lg border border-[#85878E]/35 bg-[#101113]/80 py-3 pl-10 pr-4 text-base text-[#E7E7E9] placeholder:text-[#E7E7E9]/60 focus:border-[#C9CACF] focus:outline-none"
            />
          </div>

          {!lockStatusFilter && (
            <div
              className={`${filtersOpen ? "" : "hidden"} md:col-span-2 md:block`}
            >
              <div className="relative">
                <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#85878E]" />
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="min-h-12 w-full rounded-lg border border-[#85878E]/35 bg-[#101113]/80 py-3 pl-9 pr-3 text-base text-[#E7E7E9] focus:border-[#C9CACF] focus:outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="FLAGGED">FLAGGED</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="DRAWN">DRAWN</option>
                  <option value="READ">READ</option>
                </select>
              </div>
            </div>
          )}

          <div
            className={`${filtersOpen ? "" : "hidden"} md:col-span-2 md:block`}
          >
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="Dari tanggal"
              className="min-h-12 w-full rounded-lg border border-[#85878E]/35 bg-[#101113]/80 px-3 py-3 text-sm text-[#E7E7E9] focus:border-[#C9CACF] focus:outline-none"
            />
          </div>

          <div
            className={`${filtersOpen ? "" : "hidden"} md:col-span-2 md:block`}
          >
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="Sampai tanggal"
              className="min-h-12 w-full rounded-lg border border-[#85878E]/35 bg-[#101113]/80 px-3 py-3 text-sm text-[#E7E7E9] focus:border-[#C9CACF] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 md:col-span-1">
            <button
              type="button"
              onClick={() => void fetchMessages()}
              title="Muat ulang"
              className="inline-flex h-12 w-12 items-center justify-center rounded-lg border border-[#85878E]/35 bg-[#26272B]/70 text-[#F5F5F6] hover:border-[#C9CACF]"
            >
              <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div
          className={`mt-3 ${
            filtersOpen ? "flex" : "hidden"
          } flex-wrap items-center justify-between gap-3 text-xs text-[#E7E7E9]/70 md:flex`}
        >
          <span>
            Menampilkan{" "}
            <strong className="text-[#F5F5F6]">{messages.length}</strong> dari{" "}
            <strong className="text-[#F5F5F6]">{total}</strong> pesan
          </span>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#C9CACF]">
              <input
                type="checkbox"
                checked={curatedOnly}
                onChange={(e) => {
                  setCuratedOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-5 w-5 rounded border-[#85878E] bg-[#101113]"
              />
              <span>Pilihan Tayang</span>
            </label>

            {canExport && (
              <button
                type="button"
                onClick={handleExportCurated}
                disabled={actionLoading}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#C9CACF]/40 bg-[#26272B]/70 px-3 py-1.5 font-semibold text-[#F5F5F6] hover:border-[#C9CACF] disabled:opacity-50"
              >
                <Star className="h-3.5 w-3.5" />
                <span>Export Pilihan Tayang</span>
              </button>
            )}

            {role === "super_admin" && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#C9CACF]">
                <input
                  type="checkbox"
                  checked={showDeleted}
                  onChange={(e) => {
                    setShowDeleted(e.target.checked);
                    setPage(1);
                  }}
                  className="h-5 w-5 rounded border-[#85878E] bg-[#101113]"
                />
                <span>Tampilkan Pesan Terhapus (Restore)</span>
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (canModerate || canExport) && (
        <div className="hidden flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C9CACF]/40 bg-[#26272B]/90 px-4 py-3 text-xs md:flex">
          <span className="font-semibold text-[#F5F5F6]">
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
              className="inline-flex min-h-12 items-center rounded-lg px-3 py-1.5 font-semibold text-[#E7E7E9]/75 underline underline-offset-4 hover:text-[#F5F5F6]"
            >
              Bersihkan
            </button>
            {canExport && !showDeleted && (
              <button
                type="button"
                disabled={selectedIds.length > 5 || actionLoading}
                onClick={() => setExportOpen(true)}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-lg border border-[#C9CACF]/50 bg-[#17181A] px-3 py-1.5 font-semibold text-[#F5F5F6] hover:bg-[#33343A] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export JPG</span>
              </button>
            )}
            {canModerate && !showDeleted && (
              <>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkAction("curate")}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-lg border border-[#C9CACF]/50 bg-[#17181A] px-3 py-1.5 font-semibold text-[#F5F5F6] hover:bg-[#33343A] disabled:opacity-50"
                >
                  <Star className="h-3.5 w-3.5" />
                  <span>Tandai Tayang</span>
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkAction("uncurate")}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-lg border border-[#85878E]/45 bg-[#1E1F22] px-3 py-1.5 font-semibold text-[#E7E7E9] hover:border-[#C9CACF] disabled:opacity-50"
                >
                  <Star className="h-3.5 w-3.5" />
                  <span>Batalkan Tayang</span>
                </button>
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
            )}
            {showDeleted && canRestore && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleBulkAction("restore")}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-lg bg-[#33343A] px-3 py-1.5 font-semibold text-[#F5F5F6] hover:bg-[#85878E]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Pulihkan Terpilih</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {showSelection && messages.length > 0 && (
          <div className="flex items-center justify-between rounded-xl border border-[#85878E]/25 bg-[#101113]/60 px-3 py-2 text-xs text-[#E7E7E9]/75">
            <label htmlFor="select-all-mobile" className="font-semibold">
              Pilih semua di halaman ini
            </label>
            <input
              id="select-all-mobile"
              type="checkbox"
              checked={
                messages.length > 0 &&
                messages.every((m) => Boolean(selectedById[m.id]))
              }
              onChange={(e) => toggleAll(e.target.checked)}
              className="h-5 w-5 rounded border-[#85878E] bg-[#101113]"
            />
          </div>
        )}

        {loading ? (
          <div className="glass-card rounded-2xl px-4 py-10 text-center text-sm text-[#E7E7E9]/65">
            <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-[#C9CACF]" />
            Memuat data pesan...
          </div>
        ) : messages.length === 0 ? (
          <div className="glass-card rounded-2xl px-4 py-10 text-center text-sm text-[#E7E7E9]/70">
            Tidak ada pesan yang cocok dengan filter saat ini.
          </div>
        ) : (
          messages.map((msg) => (
            <MessageCard
              key={msg.id}
              msg={msg}
              role={role}
              actionLoading={actionLoading}
              pending={pendingId === msg.id}
              menuOpen={actionMenuId === msg.id}
              selected={Boolean(selectedById[msg.id])}
              showDeleted={showDeleted}
              showSelection={showSelection}
              canModerate={canModerate}
              canDelete={canDelete}
              canRestore={canRestore}
              onSelect={toggleOne}
              onOpenDetail={openDetail}
              onCurate={handleCurate}
              onSingleAction={handleSingleAction}
              onDelete={setConfirmDelete}
              onToggleMenu={(id) =>
                setActionMenuId((prev) => (prev === id ? null : id))
              }
            />
          ))
        )}

        <div className="flex items-center justify-between gap-2 text-xs text-[#E7E7E9]/75">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-[#85878E]/35 bg-[#1E1F22] px-3 py-1.5 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-[#85878E]/35 bg-[#1E1F22] px-3 py-1.5 disabled:opacity-40"
            >
              <span>Berikutnya</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card hidden overflow-hidden rounded-2xl md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
            <thead className="border-b border-[#C9CACF]/15 bg-[#101113]/80 text-[11px] uppercase tracking-wider text-[#C9CACF]">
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
                      className="h-5 w-5 rounded border-[#85878E] bg-[#101113]"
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
            <tbody className="divide-y divide-[#85878E]/15">
              {loading ? (
                <tr>
                  <td
                    colSpan={showSelection ? 8 : 7}
                    className="px-4 py-12 text-center text-sm text-[#E7E7E9]/65"
                  >
                    <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-[#C9CACF]" />
                    Memuat data pesan...
                  </td>
                </tr>
              ) : messages.length === 0 ? (
                <tr>
                  <td
                    colSpan={showSelection ? 8 : 7}
                    className="px-4 py-12 text-center text-sm text-[#E7E7E9]/70"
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
                      className="transition hover:bg-[#26272B]/35"
                    >
                      {showSelection && (
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            aria-label={`Pilih pesan ${msg.id}`}
                            checked={Boolean(selectedById[msg.id])}
                            onChange={() => toggleOne(msg)}
                            className="h-5 w-5 rounded border-[#85878E] bg-[#101113]"
                          />
                        </td>
                      )}
                      <td className="px-4 py-3.5 font-mono text-[11px] text-[#E7E7E9]/65">
                        {msg.id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[#E7E7E9]">
                          {msg.sender_name}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#F5F5F6]">
                        {msg.recipient_name}
                      </td>
                      <td className="max-w-xs px-4 py-3.5">
                        <p className="line-clamp-2 text-xs leading-relaxed text-[#E7E7E9]/85">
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
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#E7E7E9]/70">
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
                        {msg.curated_at && (
                          <span className="ml-1 inline-flex items-center gap-1 rounded-full border border-[#C9CACF]/50 px-2 py-0.5 text-[10px] font-semibold text-[#F5F5F6]">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            TAYANG
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {!showDeleted &&
                            canModerate &&
                            msg.status === "APPROVED" && (
                              <button
                                type="button"
                                disabled={actionLoading || pendingId === msg.id}
                                onClick={() => handleCurate(msg)}
                                title={
                                  msg.curated_at
                                    ? "Batalkan Pilihan Tayang"
                                    : "Tandai Pilihan Tayang"
                                }
                                className={`inline-flex min-h-12 min-w-11 items-center justify-center rounded-lg border p-2 ${
                                  msg.curated_at
                                    ? "border-[#C9CACF]/60 bg-[#C9CACF]/15 text-[#F5F5F6]"
                                    : "border-[#85878E]/35 bg-[#1E1F22] text-[#E7E7E9] hover:border-[#C9CACF] hover:text-[#F5F5F6]"
                                }`}
                              >
                                {pendingId === msg.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Star
                                    className={`h-3.5 w-3.5 ${
                                      msg.curated_at ? "fill-current" : ""
                                    }`}
                                  />
                                )}
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => openDetail(msg)}
                            title="Detail pesan"
                            className="inline-flex min-h-12 min-w-11 items-center justify-center rounded-lg border border-[#85878E]/35 bg-[#1E1F22] p-2 text-[#E7E7E9] hover:border-[#C9CACF] hover:text-[#F5F5F6]"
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
                              className="inline-flex min-h-12 min-w-11 items-center justify-center rounded-lg border border-[#C9CACF]/40 bg-[#26272B] p-2 text-[#F5F5F6] hover:bg-[#33343A]"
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
        <div className="flex items-center justify-between border-t border-[#85878E]/20 px-4 py-3 text-xs text-[#E7E7E9]/75">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex min-h-12 items-center gap-1 rounded-lg border border-[#85878E]/35 bg-[#1E1F22] px-3 py-1.5 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex min-h-12 items-center gap-1 rounded-lg border border-[#85878E]/35 bg-[#1E1F22] px-3 py-1.5 disabled:opacity-40"
            >
              <span>Berikutnya</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <BulkActionBar
          count={selectedIds.length}
          canModerate={canModerate}
          canDelete={canDelete}
          canExport={canExport}
          canRestore={canRestore}
          showDeleted={showDeleted}
          actionLoading={actionLoading}
          onClear={() => setSelectedById({})}
          onExport={() => setExportOpen(true)}
          onAction={(action: BulkAction) => handleBulkAction(action)}
        />
      )}

      {/* Detail Modal */}
      {detailMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="glass-card max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#85878E]/25 pb-4">
              <div>
                <p className="font-mono text-xs text-[#E7E7E9]/70">
                  ID: {detailMessage.id}
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#F5F5F6]">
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
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#85878E]/20 bg-[#101113]/70 p-3.5">
                <div>
                  <p className="text-[11px] uppercase text-[#C9CACF]">From</p>
                  <p className="font-semibold text-[#E7E7E9]">
                    {detailMessage.sender_name}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-[#C9CACF]">To</p>
                  <p className="font-semibold text-[#F5F5F6]">
                    {detailMessage.recipient_name}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#85878E]/25 bg-[#101113]/80 p-4">
                <p className="mb-1.5 text-[11px] uppercase text-[#C9CACF]">
                  Isi Pesan
                </p>
                <p className="whitespace-pre-wrap text-base leading-relaxed text-[#E7E7E9] sm:text-lg">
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

              <div className="grid grid-cols-2 gap-2 text-xs text-[#E7E7E9]/65">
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

              <div className="rounded-xl border border-[#85878E]/25 bg-[#101113]/60 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-[11px] uppercase text-[#C9CACF]">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Reply
                  </p>
                  <span className="text-[11px] tabular-nums text-[#E7E7E9]/60">
                    {detailReplies.length}
                  </span>
                </div>

                {repliesLoading ? (
                  <p className="mt-3 text-xs text-[#E7E7E9]/65">
                    <Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" />
                    Memuat reply...
                  </p>
                ) : detailReplies.length === 0 ? (
                  <p className="mt-3 text-xs text-[#E7E7E9]/60">
                    Belum ada reply.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {detailReplies.map((reply) => (
                      <li
                        key={reply.id}
                        className="rounded-lg border border-[#85878E]/20 bg-[#17181A]/60 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[#E7E7E9]">
                            {reply.sender_name}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              reply.status === "APPROVED"
                                ? "border-emerald-400/35 bg-emerald-950/40 text-emerald-200"
                                : reply.status === "REJECTED"
                                ? "border-rose-400/35 bg-rose-950/30 text-rose-200"
                                : "border-[#C9CACF]/40 bg-[#C9CACF]/10 text-[#F5F5F6]"
                            }`}
                          >
                            {reply.status}
                          </span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-[#E7E7E9]/85">
                          {reply.message}
                        </p>
                        {reply.moderation_reason && (
                          <p className="mt-1 text-[10px] text-amber-300">
                            {reply.moderation_reason}
                          </p>
                        )}
                        {!reply.deleted_at && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {reply.status !== "APPROVED" && (
                              <button
                                type="button"
                                disabled={actionLoading}
                                onClick={() =>
                                  handleReplyAction(reply.id, "approve")
                                }
                                className="rounded-md border border-emerald-400/35 px-2 py-1 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-950/50"
                              >
                                Setujui
                              </button>
                            )}
                            {reply.status !== "REJECTED" && (
                              <button
                                type="button"
                                disabled={actionLoading}
                                onClick={() =>
                                  handleReplyAction(reply.id, "reject")
                                }
                                className="rounded-md border border-amber-400/35 px-2 py-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-950/50"
                              >
                                Tolak
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                disabled={actionLoading}
                                onClick={() =>
                                  handleReplyAction(reply.id, "soft_delete")
                                }
                                className="rounded-md border border-rose-400/35 px-2 py-1 text-[10px] font-semibold text-rose-200 hover:bg-rose-950/50"
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-[#85878E]/20 pt-4">
              {canModerate &&
                !detailMessage.deleted_at &&
                detailMessage.status === "APPROVED" && (
                  <button
                    type="button"
                    disabled={actionLoading || pendingId === detailMessage.id}
                    onClick={() => handleCurate(detailMessage)}
                    className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#C9CACF]/45 bg-[#26272B] px-4 py-2 text-xs font-semibold text-[#F5F5F6] hover:bg-[#33343A]"
                  >
                    {pendingId === detailMessage.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Star
                        className={`h-4 w-4 ${
                          detailMessage.curated_at ? "fill-current" : ""
                        }`}
                      />
                    )}
                    <span>
                      {detailMessage.curated_at
                        ? "Batalkan Tayang"
                        : "Tandai Tayang"}
                    </span>
                  </button>
                )}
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
                className="inline-flex min-h-12 items-center rounded-xl border border-[#85878E]/45 px-4 py-2 text-xs font-semibold text-[#E7E7E9] hover:border-[#F5F5F6]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Delete Dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="glass-card w-full max-w-md rounded-3xl p-6">
            <h3 className="font-display text-lg font-bold text-rose-200">
              Konfirmasi Hapus Pesan
            </h3>
            <p className="mt-2 text-sm text-[#E7E7E9]/85">
              Pesan untuk{" "}
              <strong className="text-[#F5F5F6]">
                {confirmDelete.recipient_name}
              </strong>{" "}
              akan dihapus sementara (soft delete) dan masih dapat dipulihkan
              oleh Super Admin.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="inline-flex min-h-12 items-center rounded-xl border border-[#85878E]/45 px-4 py-2 text-xs font-semibold text-[#E7E7E9]"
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
