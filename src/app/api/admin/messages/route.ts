import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";
import type { MessageRecord } from "@/types/database";

export const dynamic = "force-dynamic";

function idPlaceholders(ids: string[], startIndex: number): string {
  return ids.map((_, i) => `$${startIndex + i}`).join(", ");
}

export async function GET(req: NextRequest) {
  const auth = await requireAdminApi("view_messages");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(5, Number(sp.get("pageSize") || "15")));
  const status = sp.get("status") || "ALL";
  const search = (sp.get("search") || "").trim();
  const dateFrom = sp.get("dateFrom") || "";
  const dateTo = sp.get("dateTo") || "";
  const showDeleted =
    sp.get("deleted") === "true" && auth.admin.role === "super_admin";
  const curatedOnly = sp.get("curated") === "true";

  const conditions: string[] = [];
  const params: unknown[] = [];

  conditions.push(showDeleted ? "deleted_at IS NOT NULL" : "deleted_at IS NULL");

  if (status && status !== "ALL") {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }
  if (curatedOnly) {
    conditions.push("curated_at IS NOT NULL");
  }
  if (dateFrom) {
    params.push(`${dateFrom}T00:00:00.000Z`);
    conditions.push(`created_at >= $${params.length}`);
  }
  if (dateTo) {
    params.push(`${dateTo}T23:59:59.999Z`);
    conditions.push(`created_at <= $${params.length}`);
  }
  if (search) {
    const safeSearch = search.replace(/[,%()\\]/g, " ").trim();
    if (safeSearch) {
      params.push(`%${safeSearch}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(sender_name ILIKE ${p} OR recipient_name ILIKE ${p} OR message ILIKE ${p})`
      );
    }
  }

  const where = `WHERE ${conditions.join(" AND ")}`;
  const offset = (page - 1) * pageSize;

  const countRows = await dbQuery<{ count: number }>(
    `SELECT count(*)::int AS count FROM public.messages ${where}`,
    params
  );
  const total = countRows[0]?.count ?? 0;

  const data = await dbQuery<MessageRecord>(
    `SELECT * FROM public.messages ${where}
     ORDER BY created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, pageSize, offset]
  );

  return NextResponse.json({
    messages: data,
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
  if (!body || !Array.isArray(body.ids) || body.ids.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal satu pesan untuk aksi massal." },
      { status: 400 }
    );
  }

  const ids = body.ids
    .filter((id: unknown): id is string => typeof id === "string")
    .slice(0, 100);
  const action = String(body.action || "");
  const reason =
    typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : null;

  if (ids.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal satu pesan untuk aksi massal." },
      { status: 400 }
    );
  }

  if (action === "curate" || action === "uncurate") {
    const curate = action === "curate";
    const placeholders = idPlaceholders(ids, 3);
    const updated = await dbQuery<{ id: string }>(
      `UPDATE public.messages
          SET curated_at = $1::timestamptz,
              curated_by = $2::uuid
        WHERE id IN (${placeholders})
          AND status = 'APPROVED'
          AND deleted_at IS NULL
        RETURNING id`,
      [
        curate ? new Date().toISOString() : null,
        curate ? auth.admin.id : null,
        ...ids,
      ]
    );

    await logAdminActivity({
      adminId: auth.admin.id,
      action: curate ? "BULK_CURATE" : "BULK_UNCURATE",
      description: `${curate ? "Menandai" : "Membatalkan"} ${updated.length} pesan sebagai Pilihan Tayang`,
      metadata: { ids: updated.map((r) => r.id) },
    });

    return NextResponse.json({ updatedCount: updated.length });
  }

  if (action === "approve" || action === "reject") {
    const nextStatus = action === "approve" ? "APPROVED" : "REJECTED";
    const placeholders = idPlaceholders(ids, 3);
    const updated = await dbQuery<{ id: string }>(
      `UPDATE public.messages
       SET status = $1,
           moderation_reason = CASE WHEN $2::text IS NOT NULL THEN $2::text ELSE moderation_reason END
       WHERE id IN (${placeholders})
         AND status IN ('PENDING', 'FLAGGED', 'APPROVED', 'REJECTED')
         AND deleted_at IS NULL
       RETURNING id`,
      [nextStatus, action === "reject" ? reason : null, ...ids]
    );

    await logAdminActivity({
      adminId: auth.admin.id,
      action: action === "approve" ? "BULK_APPROVE" : "BULK_REJECT",
      description: `${action === "approve" ? "Menyetujui" : "Menolak"} ${updated.length} pesan secara massal`,
      metadata: { ids: updated.map((r) => r.id), reason },
    });

    return NextResponse.json({ updatedCount: updated.length });
  }

  if (action === "soft_delete") {
    if (!hasPermission(auth.admin.role, "soft_delete_messages")) {
      return NextResponse.json({ error: "Tidak memiliki izin hapus." }, { status: 403 });
    }

    const placeholders = idPlaceholders(ids, 1);
    const protectClause =
      auth.admin.role !== "super_admin"
        ? `AND status NOT IN ('READ', 'DRAWN')`
        : "";
    const deleted = await dbQuery<{ id: string }>(
      `UPDATE public.messages
       SET deleted_at = now()
       WHERE id IN (${placeholders})
         AND deleted_at IS NULL
         ${protectClause}
       RETURNING id`,
      ids
    );

    await logAdminActivity({
      adminId: auth.admin.id,
      action: "BULK_SOFT_DELETE",
      description: `Menghapus sementara (soft delete) ${deleted.length} pesan`,
      metadata: { ids: deleted.map((r) => r.id) },
    });

    return NextResponse.json({ updatedCount: deleted.length });
  }

  if (action === "restore") {
    if (!hasPermission(auth.admin.role, "restore_messages")) {
      return NextResponse.json(
        { error: "Hanya Super Admin yang dapat memulihkan pesan terhapus." },
        { status: 403 }
      );
    }

    const placeholders = idPlaceholders(ids, 1);
    const restored = await dbQuery<{ id: string }>(
      `UPDATE public.messages
       SET deleted_at = NULL
       WHERE id IN (${placeholders})
         AND deleted_at IS NOT NULL
       RETURNING id`,
      ids
    );

    await logAdminActivity({
      adminId: auth.admin.id,
      action: "BULK_RESTORE",
      description: `Memulihkan ${restored.length} pesan yang terhapus`,
      metadata: { ids: restored.map((r) => r.id) },
    });

    return NextResponse.json({ updatedCount: restored.length });
  }

  return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
}
