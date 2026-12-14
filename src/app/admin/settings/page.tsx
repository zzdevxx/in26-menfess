import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/admin";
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
  if (isServiceRoleConfigured()) {
    const supabase = createServiceRoleClient();
    const { data } = await supabase
      .from("admin_users")
      .select("id, auth_user_id, email, full_name, role, is_active, created_at")
      .order("created_at", { ascending: true });
    users = (data ?? []) as AdminUserRecord[];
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
