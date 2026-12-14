import { requireAdminPage } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { MessagesManager } from "@/components/admin/MessagesManager";

export const dynamic = "force-dynamic";

export default async function ApprovedMessagesPage() {
  const admin = await requireAdminPage("view_messages");
  return (
    <AdminShell
      admin={admin}
      title="Approved Messages"
      subtitle="Pesan yang telah disetujui dan siap masuk Random Draw"
    >
      <MessagesManager
        role={admin.role}
        defaultStatus="APPROVED"
        lockStatusFilter
      />
    </AdminShell>
  );
}
