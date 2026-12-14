import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { RandomDrawConsole } from "@/components/admin/RandomDrawConsole";

export const dynamic = "force-dynamic";

export default async function AdminDrawPage() {
  const [admin, settings] = await Promise.all([
    requireAdminPage("run_draw"),
    getSiteSettings(),
  ]);

  return (
    <AdminShell
      admin={admin}
      title="Random Draw"
      subtitle="Pengundian manual satu pesan per undian secara atomik"
    >
      <RandomDrawConsole anonymousLabel={settings.anonymous_label} />
    </AdminShell>
  );
}
