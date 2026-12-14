import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { PresentationController } from "@/components/admin/PresentationController";

export const dynamic = "force-dynamic";

export default async function AdminPresentationPage() {
  const [admin, settings] = await Promise.all([
    requireAdminPage("manage_presentation"),
    getSiteSettings(),
  ]);

  return (
    <AdminShell
      admin={admin}
      title="Presentation Control"
      subtitle="Kontrol tampilan Videotron 2400 × 720 (10:3) secara aman"
    >
      <PresentationController anonymousLabel={settings.anonymous_label} />
    </AdminShell>
  );
}
