import { requireAdminPage } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { MessagesManager } from "@/components/admin/MessagesManager";
import type { MessageStatus } from "@/types/database";

export const dynamic = "force-dynamic";

const STATUSES: MessageStatus[] = [
  "FLAGGED",
  "APPROVED",
  "REJECTED",
  "DRAWN",
  "READ",
];

export default async function AllMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; curated?: string }>;
}) {
  const [admin, settings, params] = await Promise.all([
    requireAdminPage("view_messages"),
    getSiteSettings(),
    searchParams,
  ]);

  const requested = params.status?.toUpperCase() ?? "ALL";
  const status: MessageStatus | "ALL" = STATUSES.includes(
    requested as MessageStatus
  )
    ? (requested as MessageStatus)
    : "ALL";

  return (
    <AdminShell
      admin={admin}
      title="Messages"
      subtitle="Semua pesan Menfess. Pilih maksimal 5, lalu export JPG 2400 × 720 untuk videotron."
    >
      <MessagesManager
        role={admin.role}
        defaultStatus={status}
        defaultCurated={params.curated === "1"}
        eventName={settings.event_name}
        exportPrefix={settings.export_prefix}
      />
    </AdminShell>
  );
}
