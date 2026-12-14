import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { dbQuery, isDbConfigured } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  ExportWorkspace,
  type ExportableMessage,
} from "@/components/admin/ExportWorkspace";

export const dynamic = "force-dynamic";

export default async function AdminExportPage({
  searchParams,
}: {
  searchParams: Promise<{ messageId?: string }>;
}) {
  const [admin, settings, sp] = await Promise.all([
    requireAdminPage("export_jpg"),
    getSiteSettings(),
    searchParams,
  ]);

  let exportables: ExportableMessage[] = [];

  if (isDbConfigured()) {
    exportables = await dbQuery<ExportableMessage>(
      `SELECT m.*, dh.draw_number AS draw_number
       FROM public.messages m
       LEFT JOIN public.draw_history dh
         ON dh.message_id = m.id
        AND dh.confirmed_at IS NOT NULL
        AND dh.cancelled_at IS NULL
       WHERE m.status IN ('DRAWN', 'READ', 'APPROVED')
         AND m.deleted_at IS NULL
       ORDER BY m.drawn_at DESC NULLS LAST, m.created_at DESC
       LIMIT 200`
    ).catch(() => []);
  }

  return (
    <AdminShell
      admin={admin}
      title="Export Center"
      subtitle="Render JPG 2400 × 720, Laporan PDF, dan Backup CSV"
    >
      <ExportWorkspace
        role={admin.role}
        messages={exportables}
        initialMessageId={sp.messageId}
        exportPrefix={settings.export_prefix}
        eventName={settings.event_name}
        anonymousLabel={settings.anonymous_label}
      />
    </AdminShell>
  );
}
