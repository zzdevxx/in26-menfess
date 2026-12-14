import { requireAdminPage } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { MessagesManager } from "@/components/admin/MessagesManager";

export const dynamic = "force-dynamic";

export default async function RejectedMessagesPage() {
  const admin = await requireAdminPage("view_messages");
  return (
    <AdminShell
      admin={admin}
      title="Rejected Messages"
      subtitle="Pesan yang ditolak dan tidak akan diundi"
    >
      <MessagesManager
        role={admin.role}
        defaultStatus="REJECTED"
        lockStatusFilter
      />
    </AdminShell>
  );
}
