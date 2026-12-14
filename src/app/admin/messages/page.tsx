import { requireAdminPage } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { MessagesManager } from "@/components/admin/MessagesManager";

export const dynamic = "force-dynamic";

export default async function AllMessagesPage() {
  const admin = await requireAdminPage("view_messages");
  return (
    <AdminShell
      admin={admin}
      title="All Messages"
      subtitle="Kelola seluruh pesan Menfess yang masuk"
    >
      <MessagesManager role={admin.role} defaultStatus="ALL" />
    </AdminShell>
  );
}
