import { redirect } from "next/navigation";

export default function ApprovedMessagesPage() {
  redirect("/admin/messages?status=APPROVED");
}
