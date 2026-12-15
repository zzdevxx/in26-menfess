import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { dbOne, dbQuery } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";
import { isSameVersion } from "@/lib/message-state";
import type { MessageRecord } from "@/types/database";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("moderate_messages");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const action = String(body?.action || "");
  const reason =
    typeof body?.reason === "string" ? body.reason.trim().slice(0, 300) : null;
  const expectedUpdatedAt =
    typeof body?.expectedUpdatedAt === "string" ? body.expectedUpdatedAt : null;

  const existing = await dbOne<MessageRecord>(
    `SELECT * FROM public.messages WHERE id = $1`,
    [id]
  );

  if (!existing) {
    return NextResponse.json(
      { error: "Pesan tidak ditemukan." },
      { status: 404 }
    );
  }

  if (expectedUpdatedAt && !isSameVersion(expectedUpdatedAt, existing.updated_at)) {
    return NextResponse.json(
      {
        error: "Pesan sudah diubah admin lain. Data terbaru ditampilkan.",
        message: existing,
      },
      { status: 409 }
    );
  }

  if (action === "restore") {
    if (!hasPermission(auth.admin.role, "restore_messages")) {
      return NextResponse.json(
        { error: "Hanya Super Admin yang dapat memulihkan pesan." },
        { status: 403 }
      );
    }

    const updated = await dbOne<MessageRecord>(
      `UPDATE public.messages SET deleted_at = NULL WHERE id = $1 RETURNING *`,
      [id]
    );

    await logAdminActivity({
      adminId: auth.admin.id,
      action: "MESSAGE_RESTORED",
      targetId: id,
      description: `Memulihkan pesan untuk ${existing.recipient_name}`,
    });

    return NextResponse.json({ message: updated });
  }

  if (existing.deleted_at) {
    return NextResponse.json(
      { error: "Pesan sudah dihapus. Pulihkan terlebih dahulu." },
      { status: 400 }
    );
  }

  if (existing.status === "DRAWN" || existing.status === "READ") {
    return NextResponse.json(
      {
        error:
          "Pesan yang sudah diundi atau dibacakan tidak dapat diubah status moderasinya.",
      },
      { status: 400 }
    );
  }

  if (action === "curate" || action === "uncurate") {
    const curate = action === "curate";
    const updated = await dbOne<MessageRecord>(
      `UPDATE public.messages
          SET curated_at = $1::timestamptz,
              curated_by = $2::uuid
        WHERE id = $3 AND status = 'APPROVED' AND deleted_at IS NULL
        RETURNING *`,
      [curate ? new Date().toISOString() : null, curate ? auth.admin.id : null, id]
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Hanya pesan APPROVED yang dapat ditandai tayang." },
        { status: 400 }
      );
    }

    await logAdminActivity({
      adminId: auth.admin.id,
      action: curate ? "MESSAGE_CURATED" : "MESSAGE_UNCURATED",
      targetId: id,
      description: `${
        curate ? "Menandai" : "Membatalkan"
      } pesan untuk ${existing.recipient_name} sebagai Pilihan Tayang`,
    });

    return NextResponse.json({ message: updated });
  }

  if (action === "approve" || action === "reject") {
    const nextStatus = action === "approve" ? "APPROVED" : "REJECTED";
    const updated = await dbOne<MessageRecord>(
      `UPDATE public.messages
       SET status = $1,
           moderation_reason = CASE WHEN $2::text IS NOT NULL THEN $2::text ELSE moderation_reason END
       WHERE id = $3
       RETURNING *`,
      [nextStatus, action === "reject" ? reason : null, id]
    );

    await logAdminActivity({
      adminId: auth.admin.id,
      action: action === "approve" ? "MESSAGE_APPROVED" : "MESSAGE_REJECTED",
      targetId: id,
      description: `${
        action === "approve" ? "Menyetujui" : "Menolak"
      } pesan untuk ${existing.recipient_name}`,
      metadata: reason ? { reason } : {},
    });

    return NextResponse.json({ message: updated });
  }

  return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("soft_delete_messages");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const permanent = req.nextUrl.searchParams.get("permanent") === "true";

  const existing = await dbOne<MessageRecord>(
    `SELECT * FROM public.messages WHERE id = $1`,
    [id]
  );

  if (!existing) {
    return NextResponse.json(
      { error: "Pesan tidak ditemukan." },
      { status: 404 }
    );
  }

  if (
    (existing.status === "READ" || existing.status === "DRAWN") &&
    auth.admin.role !== "super_admin"
  ) {
    return NextResponse.json(
      {
        error:
          "Pesan yang sudah diundi atau dibacakan hanya dapat dihapus oleh Super Admin.",
      },
      { status: 403 }
    );
  }

  if (permanent) {
    if (!hasPermission(auth.admin.role, "permanent_delete_messages")) {
      return NextResponse.json(
        { error: "Hanya Super Admin yang dapat menghapus permanen." },
        { status: 403 }
      );
    }

    if (existing.status === "READ" || existing.status === "DRAWN") {
      return NextResponse.json(
        {
          error:
            "Pesan yang memiliki riwayat Draw/Read tidak dapat dihapus permanen demi menjaga integritas riwayat pengundian.",
        },
        { status: 400 }
      );
    }

    await dbQuery(`DELETE FROM public.messages WHERE id = $1`, [id]);

    await logAdminActivity({
      adminId: auth.admin.id,
      action: "MESSAGE_PERMANENT_DELETED",
      targetId: id,
      description: `Menghapus permanen pesan untuk ${existing.recipient_name}`,
    });

    return NextResponse.json({ deleted: true, permanent: true });
  }

  await dbQuery(
    `UPDATE public.messages SET deleted_at = now() WHERE id = $1`,
    [id]
  );

  await logAdminActivity({
    adminId: auth.admin.id,
    action: "MESSAGE_SOFT_DELETED",
    targetId: id,
    description: `Menghapus sementara (soft delete) pesan untuk ${existing.recipient_name}`,
  });

  return NextResponse.json({ deleted: true, permanent: false });
}
