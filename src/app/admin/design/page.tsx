import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { DesignStudio } from "@/components/admin/DesignStudio";

export const dynamic = "force-dynamic";

export default async function AdminDesignPage() {
  const [admin, settings] = await Promise.all([
    requireAdminPage("view_qr"),
    getSiteSettings(),
  ]);

  return (
    <AdminShell
      admin={admin}
      title="Design"
      subtitle="Pamflet QR, videotron, dan materi untuk tiga sesi Menfess"
    >
      <DesignStudio siteUrl={settings.site_url} />
    </AdminShell>
  );
}
