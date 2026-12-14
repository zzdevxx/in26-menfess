import { redirect } from "next/navigation";

export default function FlaggedMessagesPage() {
  redirect("/admin/messages?status=FLAGGED");
}
