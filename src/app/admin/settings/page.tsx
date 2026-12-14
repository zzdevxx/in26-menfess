import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { dbQuery, isDbConfigured } from "@/lib/db";
import { AdminShell } from "@/components/admin/AdminShell";
import { SettingsWorkspace } from "@/components/admin/SettingsWorkspace";
import type { AdminUserRecord } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [admin, settings] = await Promise.all([
    requireAdminPage("manage_settings"),
    getSiteSettings(),
  ]);

  let users: AdminUserRecord[] = [];
  if (isDbConfigured()) {
    users = await dbQuery<AdminUserRecord>(
      `SELECT id, email, full_name, role, is_active, created_at
       FROM public.admin_users
       ORDER BY created_at ASC`
    ).catch(() => []);
  }

  return (
    <AdminShell
      admin={admin}
      title="Settings & Admin Access"
      subtitle="Konfigurasi sistem Menfess dan manajemen akun Tim Multimedia"
    >
      <SettingsWorkspace
        initialSettings={settings}
        initialUsers={users}
        currentAdminId={admin.id}
      />
    </AdminShell>
  );
}
