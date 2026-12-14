import { redirect } from "next/navigation";

export default function PendingMessagesPage() {
  redirect("/admin/messages?status=PENDING");
}
