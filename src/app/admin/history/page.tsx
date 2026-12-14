import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { DrawHistoryTable } from "@/components/admin/DrawHistoryTable";

export const dynamic = "force-dynamic";

export default async function DrawHistoryPage() {
  const [admin, settings] = await Promise.all([
    requireAdminPage("view_draw_history"),
    getSiteSettings(),
  ]);

  return (
    <AdminShell
      admin={admin}
      title="Draw History"
      subtitle="Riwayat permanen seluruh pesan yang telah diundi dan dibacakan MC"
    >
      <DrawHistoryTable anonymousLabel={settings.anonymous_label} />
    </AdminShell>
  );
}
