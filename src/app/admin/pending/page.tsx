import { requireAdminPage } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { MessagesManager } from "@/components/admin/MessagesManager";

export const dynamic = "force-dynamic";

export default async function PendingMessagesPage() {
  const admin = await requireAdminPage("view_messages");
  return (
    <AdminShell
      admin={admin}
      title="Pending Messages"
      subtitle="Pesan baru menunggu pemeriksaan moderator"
    >
      <MessagesManager
        role={admin.role}
        defaultStatus="PENDING"
        lockStatusFilter
      />
    </AdminShell>
  );
}
