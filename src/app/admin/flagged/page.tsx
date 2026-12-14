import { requireAdminPage } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { MessagesManager } from "@/components/admin/MessagesManager";

export const dynamic = "force-dynamic";

export default async function FlaggedMessagesPage() {
  const admin = await requireAdminPage("view_messages");
  return (
    <AdminShell
      admin={admin}
      title="Flagged Messages"
      subtitle="Pesan yang ditandai filter otomatis untuk ditinjau moderator"
    >
      <MessagesManager
        role={admin.role}
        defaultStatus="FLAGGED"
        lockStatusFilter
      />
    </AdminShell>
  );
}
