import { redirect } from "next/navigation";

export default function RejectedMessagesPage() {
  redirect("/admin/messages?status=REJECTED");
}
