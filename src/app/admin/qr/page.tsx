import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { QrCodeStudio } from "@/components/admin/QrCodeStudio";

export const dynamic = "force-dynamic";

export default async function AdminQrPage() {
  const [admin, settings] = await Promise.all([
    requireAdminPage("view_qr"),
    getSiteSettings(),
  ]);

  return (
    <AdminShell
      admin={admin}
      title="QR Code Studio"
      subtitle="Generator QR Code beresolusi tinggi untuk jemaat dan poster cetak"
    >
      <QrCodeStudio
        configuredSiteUrl={settings.site_url}
        eventName={settings.event_name}
      />
    </AdminShell>
  );
}
