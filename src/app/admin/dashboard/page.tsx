import Link from "next/link";
import {
  Mail,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Activity,
  QrCode,
  Star,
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
  MESSAGE_CURATED: "Pesan ditandai Pilihan Tayang",
  MESSAGE_UNCURATED: "Tanda Pilihan Tayang dibatalkan",
  BULK_CURATE: "Penandaan massal Pilihan Tayang",
  BULK_UNCURATE: "Pembatalan massal Pilihan Tayang",
  PUBLIC_REPORT: "Laporan dari jemaat",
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
  curated: number;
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
      curated: 0,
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
           count(*) FILTER (WHERE curated_at IS NOT NULL)::int AS curated,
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

  const unmoderatedCount = counts.flagged;
  const curatedCount = counts.curated;

  const statCards = [
    { label: "Total pesan", value: counts.total, icon: Mail },
    { label: "Pilihan Tayang", value: counts.curated, icon: Star },
    { label: "Disetujui", value: counts.approved, icon: CheckCircle2 },
    { label: "Ditandai filter", value: counts.flagged, icon: AlertTriangle },
    { label: "Ditolak", value: counts.rejected, icon: XCircle },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Dashboard"
      subtitle="Ringkasan Menfess Natal UKK UNNES 2026"
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/admin/messages"
            className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#85878E]/45 bg-[#26272B]/80 px-3.5 py-2 text-xs font-semibold text-[#E7E7E9] hover:border-[#C9CACF] hover:text-[#F5F5F6]"
          >
            <Mail className="h-3.5 w-3.5" />
            <span>Messages</span>
          </Link>
          <Link
            href="/admin/design"
            className="gold-glow-btn inline-flex min-h-12 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Design</span>
          </Link>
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
            <p className="text-xs font-medium text-[#C9CACF]">
              Ditandai filter
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-[#F5F5F6] tabular-nums">
              {unmoderatedCount}
            </p>
            <p className="mt-1 text-xs text-[#E7E7E9]/65">
              Pesan yang disembunyikan sampai ditinjau
            </p>
          </div>
          {hasPermission(admin.role, "view_messages") && (
            <Link
              href="/admin/messages?status=FLAGGED"
              className="inline-flex min-h-12 items-center gap-1.5 rounded-lg border border-[#C9CACF]/40 bg-[#26272B] px-4 py-2 text-xs font-semibold text-[#F5F5F6] hover:bg-[#33343A]"
            >
              <span>Periksa</span>
            </Link>
          )}
        </div>

        <div className="glass-card flex items-center justify-between rounded-2xl p-5">
          <div>
            <p className="text-xs font-medium text-[#E7E7E9]/70">
              Pilihan Tayang
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-[#F5F5F6] tabular-nums">
              {curatedCount}
            </p>
            <p className="mt-1 text-xs text-[#E7E7E9]/65">
              Dipilih tim acara untuk videotron
            </p>
          </div>
          {hasPermission(admin.role, "view_messages") && (
            <Link
              href="/admin/messages?curated=1"
              className="inline-flex min-h-12 items-center gap-1.5 rounded-lg border border-[#C9CACF]/40 bg-[#26272B] px-4 py-2 text-xs font-semibold text-[#F5F5F6] hover:bg-[#33343A]"
            >
              <span>Lihat pesan</span>
            </Link>
          )}
        </div>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="surface-card rounded-2xl p-4">
              <Icon className="h-4 w-4 text-[#C9CACF]" aria-hidden="true" />
              <p className="mt-3 font-display text-2xl font-bold tabular-nums text-[#F5F5F6]">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-[#E7E7E9]/65">{card.label}</p>
            </div>
          );
        })}
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section className="glass-card rounded-2xl p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F5F6]">
                Grafik Pesan per Tanggal
              </h2>
              <p className="text-xs text-[#E7E7E9]/65">
                Distribusi pesan masuk berdasarkan tanggal
              </p>
            </div>
          </div>
          <DashboardCharts data={dailyPoints} />
        </section>

        <section className="glass-card rounded-2xl p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#C9CACF]" />
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F5F6]">
              Aktivitas Terbaru
            </h2>
          </div>

          {recentLogs.length === 0 ? (
            <p className="text-xs text-[#E7E7E9]/70">
              Belum ada catatan aktivitas moderasi atau pengundian.
            </p>
          ) : (
            <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {recentLogs.map((log) => (
                <li
                  key={log.id}
                  className="rounded-lg border border-[#85878E]/20 bg-[#101113]/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F5F5F6]">
                      {actionLabel(log.action)}
                    </span>
                    <span className="text-[10px] text-[#E7E7E9]/55">
                      {new Date(log.created_at).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-[#E7E7E9]/85">{log.description}</p>
                  {log.admin && (
                    <p className="mt-1 text-[10px] text-[#85878E]">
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
