import { NextRequest, NextResponse } from "next/server";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";
import type { MessageReplyRecord } from "@/types/database";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdminApi("view_messages");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const sp = req.nextUrl.searchParams;
  const messageId = sp.get("messageId") || "";
  if (!isUuid(messageId)) {
    return NextResponse.json({ error: "ID pesan tidak valid." }, { status: 400 });
  }

  const status = sp.get("status") || "ALL";
  const page = Math.max(1, Number(sp.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(5, Number(sp.get("pageSize") || "20")));
  const showDeleted =
    sp.get("deleted") === "true" && auth.admin.role === "super_admin";

  const conditions = [
    "message_id = $1",
    showDeleted ? "deleted_at IS NOT NULL" : "deleted_at IS NULL",
  ];
  const params: unknown[] = [messageId];

  if (status !== "ALL") {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  const where = `WHERE ${conditions.join(" AND ")}`;
  const offset = (page - 1) * pageSize;

  const [countRows, replies] = await Promise.all([
    dbQuery<{ count: number }>(
      `SELECT count(*)::int AS count FROM public.message_replies ${where}`,
      params
    ),
    dbQuery<MessageReplyRecord>(
      `SELECT * FROM public.message_replies ${where}
        ORDER BY created_at ASC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, pageSize, offset]
    ),
  ]);

  const total = countRows[0]?.count ?? 0;
  return NextResponse.json({
    replies,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminApi("moderate_messages");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  const ids = Array.isArray(body?.ids)
    ? (body.ids as unknown[])
        .filter((id): id is string => typeof id === "string" && isUuid(id))
        .slice(0, 100)
    : [];
  const action = String(body?.action || "");

  if (ids.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal satu reply." },
      { status: 400 }
    );
  }

  const placeholders = ids.map((_, i) => `$${i + 1}`).join(", ");
  let updated: { id: string }[] = [];

  if (action === "approve" || action === "reject") {
    updated = await dbQuery<{ id: string }>(
      `UPDATE public.message_replies
          SET status = $${ids.length + 1}
        WHERE id IN (${placeholders})
          AND deleted_at IS NULL
        RETURNING id`,
      [...ids, action === "approve" ? "APPROVED" : "REJECTED"]
    );
  } else if (action === "soft_delete") {
    if (!hasPermission(auth.admin.role, "soft_delete_messages")) {
      return NextResponse.json({ error: "Tidak memiliki izin hapus." }, { status: 403 });
    }
    updated = await dbQuery<{ id: string }>(
      `UPDATE public.message_replies
          SET deleted_at = now()
        WHERE id IN (${placeholders}) AND deleted_at IS NULL
        RETURNING id`,
      ids
    );
  } else if (action === "restore") {
    if (!hasPermission(auth.admin.role, "restore_messages")) {
      return NextResponse.json(
        { error: "Hanya Super Admin yang dapat memulihkan reply." },
        { status: 403 }
      );
    }
    updated = await dbQuery<{ id: string }>(
      `UPDATE public.message_replies
          SET deleted_at = NULL
        WHERE id IN (${placeholders}) AND deleted_at IS NOT NULL
        RETURNING id`,
      ids
    );
  } else {
    return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
  }

  await logAdminActivity({
    adminId: auth.admin.id,
    action: `REPLY_${action.toUpperCase()}`,
    description: `${action} pada ${updated.length} reply`,
    metadata: { ids: updated.map((r) => r.id) },
  });

  return NextResponse.json({ updatedCount: updated.length });
}
