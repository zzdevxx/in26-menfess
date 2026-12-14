import Link from "next/link";
import {
  Mail,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  BookOpenCheck,
  Activity,
  QrCode,
} from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { dbQuery, isDbConfigured } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  DashboardCharts,
  type DailyCountPoint,
} from "@/components/admin/DashboardCharts";
import type { ActivityLogRecord } from "@/types/database";
import { hasPermission } from "@/lib/permissions";

export const dynamic = "force-dynamic";

const ACTION_LABELS: Record<string, string> = {
  MESSAGE_APPROVED: "Pesan disetujui",
  MESSAGE_REJECTED: "Pesan ditolak",
  MESSAGE_SOFT_DELETED: "Pesan dihapus sementara",
  MESSAGE_PERMANENT_DELETED: "Pesan dihapus permanen",
  MESSAGE_RESTORED: "Pesan dipulihkan",
  BULK_APPROVE: "Persetujuan massal",
  BULK_REJECT: "Penolakan massal",
  BULK_SOFT_DELETE: "Penghapusan massal",
  BULK_RESTORE: "Pemulihan massal",
  DRAW_RESERVED: "Kandidat undian dipilih",
  DRAW_CONFIRMED: "Undian dikonfirmasi",
  DRAW_CANCELLED: "Pilihan undian dibatalkan",
  DRAW_MARKED_READ: "Pesan ditandai dibacakan",
  PRESENTATION_PUBLISHED: "Pesan ditayangkan",
  PRESENTATION_CLEARED: "Tayangan dihentikan",
  EXPORT_JPG: "Export JPG",
  EXPORT_PDF: "Export PDF",
  EXPORT_CSV: "Export CSV",
  SETTINGS_UPDATED: "Pengaturan diubah",
  ADMIN_USER_CREATED: "Akun admin dibuat",
  ADMIN_USER_UPDATED: "Akun admin diperbarui",
  AUTO_MODERATION_FLAGGED: "Filter otomatis menandai pesan",
};

function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.replaceAll("_", " ").toLowerCase();
}

interface DashboardCountRow {
  total: number;
  pending: number;
  approved: number;
  flagged: number;
  rejected: number;
  drawn: number;
  read: number;
}

interface DailyRow {
  day: string;
  count: number;
}

type LogRow = ActivityLogRecord;

async function loadDashboardData() {
  const empty = {
    counts: {
      total: 0,
      pending: 0,
      approved: 0,
      flagged: 0,
      rejected: 0,
      drawn: 0,
      read: 0,
    },
    dailyPoints: [] as DailyCountPoint[],
    recentLogs: [] as ActivityLogRecord[],
  };

  if (!isDbConfigured()) return empty;

  try {
    const [countRows, dailyRows, logRows] = await Promise.all([
      dbQuery<DashboardCountRow>(
        `SELECT
           count(*)::int AS total,
           count(*) FILTER (WHERE status = 'PENDING')::int AS pending,
           count(*) FILTER (WHERE status = 'APPROVED')::int AS approved,
           count(*) FILTER (WHERE status = 'FLAGGED')::int AS flagged,
           count(*) FILTER (WHERE status = 'REJECTED')::int AS rejected,
           count(*) FILTER (WHERE status = 'DRAWN')::int AS drawn,
           count(*) FILTER (WHERE status = 'READ')::int AS read
         FROM public.messages
         WHERE deleted_at IS NULL`
      ),
      dbQuery<DailyRow>(
        `SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
                count(*)::int AS count
         FROM public.messages
         WHERE deleted_at IS NULL
         GROUP BY 1
         ORDER BY 1 DESC
         LIMIT 10`
      ),
      dbQuery<LogRow>(
        `SELECT al.id, al.admin_id, al.action, al.target_id, al.description,
                al.metadata, al.created_at,
                CASE WHEN au.id IS NULL THEN NULL::jsonb
                     ELSE jsonb_build_object(
                       'email', au.email, 'full_name', au.full_name, 'role', au.role
                     )
                END AS admin
         FROM public.activity_logs al
         LEFT JOIN public.admin_users au ON au.id = al.admin_id
         ORDER BY al.created_at DESC
         LIMIT 10`
      ),
    ]);

    const dailyPoints: DailyCountPoint[] = dailyRows
      .slice()
      .sort((a, b) => a.day.localeCompare(b.day))
      .map((row) => ({
        date: row.day,
        label: new Date(`${row.day}T00:00:00`).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
        }),
        count: Number(row.count),
      }));

    return {
      counts: countRows[0] ?? empty.counts,
      dailyPoints,
      recentLogs: logRows,
    };
  } catch {
    return empty;
  }
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const admin = await requireAdminPage("view_dashboard");
  const { counts, dailyPoints, recentLogs } = await loadDashboardData();
  const resolvedParams = await searchParams;

  const unmoderatedCount = counts.pending + counts.flagged;
  const readyToDrawCount = counts.approved;

  const statCards = [
    {
      label: "Total Messages",
      value: counts.total,
      icon: Mail,
      accent: "text-[#F5F1AD] border-[#D8CE73]/30",
    },
    {
      label: "Pending Messages",
      value: counts.pending,
      icon: Clock,
      accent: "text-sky-200 border-sky-400/30",
    },
    {
      label: "Approved Messages",
      value: counts.approved,
      icon: CheckCircle2,
      accent: "text-emerald-200 border-emerald-400/30",
    },
    {
      label: "Flagged Messages",
      value: counts.flagged,
      icon: AlertTriangle,
      accent: "text-amber-200 border-amber-400/35",
    },
    {
      label: "Rejected Messages",
      value: counts.rejected,
      icon: XCircle,
      accent: "text-rose-200 border-rose-400/30",
    },
    {
      label: "Drawn Messages",
      value: counts.drawn,
      icon: Sparkles,
      accent: "text-[#F5F1AD] border-[#7084D9]/45",
    },
    {
      label: "Read Messages",
      value: counts.read,
      icon: BookOpenCheck,
      accent: "text-indigo-200 border-indigo-400/35",
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Dashboard Multimedia"
      subtitle="Ringkasan real-time Menfess Natal UKK UNNES 2026"
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/admin/qr"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#7084D9]/45 bg-[#24305D]/80 px-3.5 py-2 text-xs font-semibold text-[#D6E5E5] hover:border-[#D8CE73] hover:text-[#F5F1AD]"
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>QR Code</span>
          </Link>
          {hasPermission(admin.role, "run_draw") && (
            <Link
              href="/admin/draw"
              className="gold-glow-btn inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Random Draw</span>
            </Link>
          )}
        </div>
      }
    >
      {resolvedParams.denied === "1" && (
        <div className="mb-6 rounded-2xl border border-amber-400/40 bg-amber-950/40 px-4 py-3 text-sm text-amber-100">
          Anda dialihkan karena role akun Anda tidak memiliki izin untuk membuka
          halaman tersebut.
        </div>
      )}

      {/* Priority Operational Highlights */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="glass-card flex items-center justify-between rounded-2xl p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D8CE73]">
              Belum Dimoderasi (Pending + Flagged)
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-[#F5F1AD] tabular-nums">
              {unmoderatedCount}
            </p>
            <p className="mt-1 text-xs text-[#D6E5E5]/70">
              Pesan yang menunggu pemeriksaan moderator
            </p>
          </div>
          {hasPermission(admin.role, "view_messages") && (
            <Link
              href="/admin/pending"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#D8CE73]/40 bg-[#24305D] px-4 py-2 text-xs font-semibold text-[#F5F1AD] hover:bg-[#4154A0]"
            >
              <span>Periksa</span>
            </Link>
          )}
        </div>

        <div className="glass-card flex items-center justify-between rounded-2xl p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Siap Diundi (Approved)
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-emerald-200 tabular-nums">
              {readyToDrawCount}
            </p>
            <p className="mt-1 text-xs text-[#D6E5E5]/70">
              Pesan lolos moderasi yang siap masuk Random Draw
            </p>
          </div>
          {hasPermission(admin.role, "run_draw") && (
            <Link
              href="/admin/draw"
              className="gold-glow-btn inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider"
            >
              <span>Buka Draw</span>
            </Link>
          )}
        </div>
      </div>

      {/* 7 Stat Cards */}
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`glass-card rounded-2xl border p-4 ${card.accent}`}
            >
              <div className="flex items-center">
                <Icon className="h-4 w-4 opacity-85" />
              </div>
              <p className="mt-3 font-display text-2xl font-bold tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-[#D6E5E5]/80">{card.label}</p>
            </div>
          );
        })}
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section className="glass-card rounded-2xl p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F1AD]">
                Grafik Pesan per Tanggal
              </h2>
              <p className="text-xs text-[#D6E5E5]/65">
                Distribusi pesan masuk berdasarkan tanggal
              </p>
            </div>
          </div>
          <DashboardCharts data={dailyPoints} />
        </section>

        <section className="glass-card rounded-2xl p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#D8CE73]" />
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F1AD]">
              Aktivitas Terbaru
            </h2>
          </div>

          {recentLogs.length === 0 ? (
            <p className="text-xs text-[#D6E5E5]/70">
              Belum ada catatan aktivitas moderasi atau pengundian.
            </p>
          ) : (
            <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {recentLogs.map((log) => (
                <li
                  key={log.id}
                  className="rounded-xl border border-[#7084D9]/20 bg-[#131a36]/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F5F1AD]">
                      {actionLabel(log.action)}
                    </span>
                    <span className="text-[10px] text-[#D6E5E5]/55">
                      {new Date(log.created_at).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-[#D6E5E5]/85">{log.description}</p>
                  {log.admin && (
                    <p className="mt-1 text-[10px] text-[#7084D9]">
                      Oleh: {log.admin.full_name || log.admin.email}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
