import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/admin";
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

  if (isServiceRoleConfigured()) {
    const supabase = createServiceRoleClient();
    const [msgRes, dhRes] = await Promise.all([
      supabase
        .from("messages")
        .select("*")
        .in("status", ["DRAWN", "READ", "APPROVED"])
        .is("deleted_at", null)
        .order("drawn_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("draw_history")
        .select("message_id, draw_number")
        .not("confirmed_at", "is", null)
        .is("cancelled_at", null),
    ]);

    const drawMap = new Map<string, number>();
    for (const row of dhRes.data ?? []) {
      if (row.draw_number) drawMap.set(row.message_id, row.draw_number);
    }

    exportables = (msgRes.data ?? []).map((m) => ({
      ...m,
      draw_number: drawMap.get(m.id) ?? null,
    })) as ExportableMessage[];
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
      />
    </AdminShell>
  );
}
